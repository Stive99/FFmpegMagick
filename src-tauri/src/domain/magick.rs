use serde::Serialize;
use std::{
	env, fs,
	path::{Path, PathBuf},
	process::Command,
};

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MagickStatus {
	pub available: bool,
	pub path: Option<String>,
	pub version: Option<String>,
}

pub fn status() -> MagickStatus {
	if let Some(path) = find_magick() {
		return MagickStatus {
			version: read_magick_version(&path),
			path: Some(path.to_string_lossy().to_string()),
			available: true,
		};
	}

	MagickStatus {
		available: false,
		path: None,
		version: None,
	}
}

pub fn find_magick() -> Option<PathBuf> {
	if command_works(Path::new("magick")) {
		return Some(PathBuf::from("magick"));
	}

	for root in candidate_roots() {
		if let Some(path) = find_magick_in_directory(&root) {
			if command_works(&path) {
				return Some(path);
			}
		}
	}

	None
}

fn read_magick_version(path: &Path) -> Option<String> {
	let output = Command::new(path).arg("-version").output().ok()?;
	if !output.status.success() {
		return None;
	}

	let stdout = String::from_utf8_lossy(&output.stdout);
	stdout
		.lines()
		.find(|line| line.contains("ImageMagick"))
		.map(|line| line.trim().to_string())
}

fn command_works(path: &Path) -> bool {
	Command::new(path)
		.arg("-version")
		.output()
		.map(|output| output.status.success())
		.unwrap_or(false)
}

fn candidate_roots() -> Vec<PathBuf> {
	let mut roots = Vec::new();

	if let Ok(current_dir) = env::current_dir() {
		roots.push(current_dir.join("tools"));
		roots.push(current_dir);
	}

	if let Ok(current_exe) = env::current_exe() {
		if let Some(directory) = current_exe.parent() {
			roots.push(directory.join("tools"));
			roots.push(directory.to_path_buf());
		}
	}

	roots
}

fn find_magick_in_directory(directory: &Path) -> Option<PathBuf> {
	if !directory.exists() {
		return None;
	}

	let entries = fs::read_dir(directory).ok()?;

	for entry in entries.flatten() {
		let path = entry.path();
		if path.is_file()
			&& path
				.file_name()
				.and_then(|value| value.to_str())
				.map(|name| name.eq_ignore_ascii_case("magick.exe"))
				.unwrap_or(false)
		{
			return Some(path);
		}

		if path.is_dir() {
			if let Some(found) = find_magick_in_directory(&path) {
				return Some(found);
			}
		}
	}

	None
}
