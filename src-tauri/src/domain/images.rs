use serde::{Deserialize, Serialize};
use std::{
	collections::HashSet,
	fs,
	path::{Path, PathBuf},
	process::Command,
};

use super::magick;

const ALLOWED_EXTENSIONS: [&str; 7] = ["png", "jpg", "jpeg", "gif", "webp", "bmp", "tiff"];
const OUTPUT_FORMATS: [&str; 6] = ["png", "jpg", "jpeg", "webp", "gif", "bmp"];

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ImageFile {
	pub id: String,
	pub path: String,
	pub name: String,
	pub extension: String,
	pub size: u64,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScanResult {
	pub accepted: Vec<ImageFile>,
	pub rejected: Vec<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ResizeBatchRequest {
	pub items: Vec<String>,
	pub settings: ResizeSettings,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ResizeSettings {
	pub width: u32,
	pub height: Option<u32>,
	pub suffix: String,
	pub output_mode: OutputMode,
	pub fit_mode: FitMode,
	pub processing_mode: ProcessingMode,
	pub output_format: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum OutputMode {
	Copy,
	Replace,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum FitMode {
	Width,
	Contain,
	Cover,
	Stretch,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum ProcessingMode {
	Resize,
	Convert,
	ResizeConvert,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BatchResult {
	pub processed: Vec<ProcessedFile>,
	pub failed: Vec<FailedFile>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProcessedFile {
	pub input: String,
	pub output: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FailedFile {
	pub input: String,
	pub error: String,
}

pub fn scan_input_paths(paths: Vec<String>) -> Result<ScanResult, String> {
	let mut accepted = Vec::new();
	let mut rejected = Vec::new();
	let mut seen = HashSet::new();

	for raw_path in paths {
		let path = PathBuf::from(&raw_path);

		if path.is_dir() {
			collect_directory(&path, &mut accepted, &mut rejected, &mut seen)?;
			continue;
		}

		if path.is_file() {
			push_file(&path, &mut accepted, &mut rejected, &mut seen)?;
			continue;
		}

		rejected.push(raw_path);
	}

	Ok(ScanResult { accepted, rejected })
}

pub fn resize_batch(request: ResizeBatchRequest) -> Result<BatchResult, String> {
	if request.items.is_empty() {
		return Err("Queue is empty".to_string());
	}

	let magick_path = magick::find_magick()
		.ok_or_else(|| "ImageMagick CLI was not found. Install it or add magick.exe to PATH.".to_string())?;

	let mut processed = Vec::new();
	let mut failed = Vec::new();

	for raw_path in request.items {
		let input_path = PathBuf::from(&raw_path);
		if !input_path.is_file() {
			failed.push(FailedFile {
				input: raw_path,
				error: "File was not found".to_string(),
			});
			continue;
		}

		let output_path = match build_output_path(&input_path, &request.settings) {
			Ok(path) => path,
			Err(error) => {
				failed.push(FailedFile {
					input: raw_path,
					error,
				});
				continue;
			}
		};

		match run_resize_command(&magick_path, &input_path, &output_path, &request.settings) {
			Ok(()) => processed.push(ProcessedFile {
				input: input_path.to_string_lossy().to_string(),
				output: output_path.to_string_lossy().to_string(),
			}),
			Err(error) => failed.push(FailedFile {
				input: input_path.to_string_lossy().to_string(),
				error,
			}),
		}
	}

	Ok(BatchResult { processed, failed })
}

fn collect_directory(
	directory: &Path,
	accepted: &mut Vec<ImageFile>,
	rejected: &mut Vec<String>,
	seen: &mut HashSet<String>,
) -> Result<(), String> {
	let entries = fs::read_dir(directory)
		.map_err(|error| format!("Failed to read {}: {error}", directory.display()))?;

	for entry in entries {
		let entry = entry.map_err(|error| error.to_string())?;
		let path = entry.path();

		if path.is_dir() {
			collect_directory(&path, accepted, rejected, seen)?;
		} else if path.is_file() {
			push_file(&path, accepted, rejected, seen)?;
		}
	}

	Ok(())
}

fn push_file(
	path: &Path,
	accepted: &mut Vec<ImageFile>,
	rejected: &mut Vec<String>,
	seen: &mut HashSet<String>,
) -> Result<(), String> {
	let extension = path
		.extension()
		.and_then(|value| value.to_str())
		.unwrap_or_default()
		.to_ascii_lowercase();

	if !ALLOWED_EXTENSIONS.contains(&extension.as_str()) {
		rejected.push(path.to_string_lossy().to_string());
		return Ok(());
	}

	let canonical = path
		.canonicalize()
		.unwrap_or_else(|_| path.to_path_buf())
		.to_string_lossy()
		.to_string();

	if !seen.insert(canonical.clone()) {
		return Ok(());
	}

	let metadata = fs::metadata(path)
		.map_err(|error| format!("Failed to read metadata for {}: {error}", path.display()))?;

	accepted.push(ImageFile {
		id: canonical.clone(),
		path: canonical,
		name: path
			.file_name()
			.and_then(|value| value.to_str())
			.unwrap_or("image")
			.to_string(),
		extension: extension.to_ascii_uppercase(),
		size: metadata.len(),
	});

	Ok(())
}

fn build_output_path(input_path: &Path, settings: &ResizeSettings) -> Result<PathBuf, String> {
	let source_extension = input_path
		.extension()
		.and_then(|value| value.to_str())
		.ok_or_else(|| "Failed to read file extension".to_string())?;
	let output_extension = resolve_output_extension(source_extension, settings)?;

	match settings.output_mode {
		OutputMode::Replace => {
			if output_extension.eq_ignore_ascii_case(source_extension) {
				Ok(input_path.to_path_buf())
			} else {
				let parent = input_path.parent().unwrap_or_else(|| Path::new("."));
				let stem = input_path
					.file_stem()
					.and_then(|value| value.to_str())
					.ok_or_else(|| "Failed to read file name".to_string())?;

				Ok(parent.join(format!("{stem}.{output_extension}")))
			}
		}
		OutputMode::Copy => {
			let parent = input_path.parent().unwrap_or_else(|| Path::new("."));
			let stem = input_path
				.file_stem()
				.and_then(|value| value.to_str())
				.ok_or_else(|| "Failed to read file name".to_string())?;
			let suffix = if settings.suffix.trim().is_empty() {
				"_512x"
			} else {
				settings.suffix.trim()
			};

			Ok(parent.join(format!("{stem}{suffix}.{output_extension}")))
		}
	}
}

fn resolve_output_extension(source_extension: &str, settings: &ResizeSettings) -> Result<String, String> {
	let requested = settings.output_format.trim().to_ascii_lowercase();
	if requested.is_empty() || requested == "original" {
		return Ok(source_extension.to_ascii_lowercase());
	}

	if OUTPUT_FORMATS.contains(&requested.as_str()) {
		return Ok(requested);
	}

	Err(format!("Unsupported output format: {}", settings.output_format))
}

fn run_resize_command(
	magick_path: &Path,
	input_path: &Path,
	output_path: &Path,
	settings: &ResizeSettings,
) -> Result<(), String> {
	let mut args = vec![
		"convert".to_string(),
		input_path.to_string_lossy().to_string(),
	];

	if matches!(
		settings.processing_mode,
		ProcessingMode::Resize | ProcessingMode::ResizeConvert
	) {
		match settings.fit_mode {
			FitMode::Width => {
				args.push("-resize".to_string());
				args.push(format!("{}x", settings.width));
			}
			FitMode::Contain => {
				args.push("-resize".to_string());
				args.push(format!(
					"{}x{}",
					settings.width,
					settings.height.unwrap_or(settings.width)
				));
			}
			FitMode::Cover => {
				let height = settings.height.unwrap_or(settings.width);
				args.extend([
					"-resize".to_string(),
					format!("{}x{}^", settings.width, height),
					"-gravity".to_string(),
					"center".to_string(),
					"-extent".to_string(),
					format!("{}x{}", settings.width, height),
				]);
			}
			FitMode::Stretch => {
				args.push("-resize".to_string());
				args.push(format!(
					"{}x{}!",
					settings.width,
					settings.height.unwrap_or(settings.width)
				));
			}
		}
	}

	args.push(output_path.to_string_lossy().to_string());

	let output = Command::new(magick_path)
		.args(args)
		.output()
		.map_err(|error| format!("Failed to start ImageMagick: {error}"))?;

	if output.status.success() {
		Ok(())
	} else {
		let stderr = String::from_utf8_lossy(&output.stderr).trim().to_string();
		Err(if stderr.is_empty() {
			format!("ImageMagick exited with {}", output.status)
		} else {
			stderr
		})
	}
}
