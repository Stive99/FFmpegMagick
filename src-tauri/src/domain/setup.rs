use serde::Serialize;
use std::{
	env, fs,
	path::{Path, PathBuf},
	process::Command,
};

use super::magick;

const IMAGEMAGICK_URL: &str =
	"https://imagemagick.org/archive/binaries/ImageMagick-7.1.1-21-portable-Q16-x64.zip";

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RuntimeStatus {
	pub imagemagick: magick::MagickStatus,
	pub registry_file_available: bool,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InstallResult {
	pub message: String,
	pub path: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct IntegrationResult {
	pub message: String,
}

pub fn runtime_status() -> RuntimeStatus {
	RuntimeStatus {
		imagemagick: magick::status(),
		registry_file_available: find_registry_file().is_some(),
	}
}

pub async fn install_imagemagick() -> Result<InstallResult, String> {
	if !cfg!(windows) {
		return Err("Portable ImageMagick installer is currently wired for Windows.".to_string());
	}

	let tools_dir = workspace_root()?.join("tools");
	let archive_path = tools_dir.join("ImageMagick.zip");
	let extract_dir = tools_dir.join("ImageMagick");

	fs::create_dir_all(&extract_dir)
		.map_err(|error| format!("Failed to prepare tools directory: {error}"))?;

	let bytes = reqwest::get(IMAGEMAGICK_URL)
		.await
		.map_err(|error| format!("Failed to download ImageMagick: {error}"))?
		.bytes()
		.await
		.map_err(|error| format!("Failed to read ImageMagick download: {error}"))?;

	fs::write(&archive_path, bytes)
		.map_err(|error| format!("Failed to save ImageMagick archive: {error}"))?;

	let command = format!(
		"Expand-Archive -LiteralPath '{}' -DestinationPath '{}' -Force",
		archive_path.display(),
		extract_dir.display()
	);
	let status = Command::new("powershell")
		.args(["-NoProfile", "-Command", &command])
		.status()
		.map_err(|error| format!("Failed to start archive extraction: {error}"))?;

	if !status.success() {
		return Err(format!("ImageMagick archive extraction failed with {status}"));
	}

	let status = magick::status();
	Ok(InstallResult {
		message: "ImageMagick portable package is installed.".to_string(),
		path: status.path,
	})
}

pub fn install_explorer_integration() -> Result<IntegrationResult, String> {
	let registry_file = find_registry_file()
		.ok_or_else(|| "ffmpegmagick.reg was not found near the app or project root.".to_string())?;

	let status = Command::new("regedit")
		.arg("/s")
		.arg(registry_file)
		.status()
		.map_err(|error| format!("Failed to start regedit: {error}"))?;

	if !status.success() {
		return Err(format!("Registry import failed with {status}"));
	}

	Ok(IntegrationResult {
		message: "Explorer integration registry file was imported.".to_string(),
	})
}

fn find_registry_file() -> Option<PathBuf> {
	for root in candidate_roots() {
		let path = root.join("ffmpegmagick.reg");
		if path.is_file() {
			return Some(path);
		}
	}

	None
}

fn workspace_root() -> Result<PathBuf, String> {
	env::current_dir().map_err(|error| format!("Failed to read current directory: {error}"))
}

fn candidate_roots() -> Vec<PathBuf> {
	let mut roots = Vec::new();

	if let Ok(current_dir) = env::current_dir() {
		roots.push(current_dir.clone());
		push_ancestors(&mut roots, &current_dir);
	}

	if let Ok(current_exe) = env::current_exe() {
		if let Some(directory) = current_exe.parent() {
			roots.push(directory.to_path_buf());
			push_ancestors(&mut roots, directory);
		}
	}

	roots
}

fn push_ancestors(roots: &mut Vec<PathBuf>, path: &Path) {
	for ancestor in path.ancestors().take(5) {
		roots.push(ancestor.to_path_buf());
	}
}
