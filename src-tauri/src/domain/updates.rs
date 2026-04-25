use serde::{Deserialize, Serialize};

const RELEASE_URL: &str = "https://api.github.com/repos/Stive99/FFmpegMagick/releases/latest";

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateStatus {
	pub current_version: String,
	pub latest_version: Option<String>,
	pub update_available: bool,
	pub download_url: Option<String>,
}

#[derive(Debug, Deserialize)]
struct GithubRelease {
	tag_name: String,
	html_url: String,
}

pub async fn check_update(current_version: String) -> Result<UpdateStatus, String> {
	let client = reqwest::Client::new();
	let release = client
		.get(RELEASE_URL)
		.header("User-Agent", "FFmpegMagick")
		.send()
		.await
		.map_err(|error| format!("Failed to check updates: {error}"))?
		.error_for_status()
		.map_err(|error| format!("GitHub update check failed: {error}"))?
		.json::<GithubRelease>()
		.await
		.map_err(|error| format!("Failed to parse update response: {error}"))?;

	let latest = release.tag_name.trim_start_matches('v').to_string();
	let current = current_version.trim_start_matches('v').to_string();

	Ok(UpdateStatus {
		current_version,
		latest_version: Some(release.tag_name),
		update_available: latest != current,
		download_url: Some(release.html_url),
	})
}
