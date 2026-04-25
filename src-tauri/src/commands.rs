use crate::domain::{images, setup, updates};

#[tauri::command]
pub fn scan_input_paths(paths: Vec<String>) -> Result<images::ScanResult, String> {
	images::scan_input_paths(paths)
}

#[tauri::command]
pub fn runtime_status() -> Result<setup::RuntimeStatus, String> {
	Ok(setup::runtime_status())
}

#[tauri::command]
pub fn resize_batch(request: images::ResizeBatchRequest) -> Result<images::BatchResult, String> {
	images::resize_batch(request)
}

#[tauri::command]
pub async fn install_imagemagick() -> Result<setup::InstallResult, String> {
	setup::install_imagemagick().await
}

#[tauri::command]
pub fn install_explorer_integration() -> Result<setup::IntegrationResult, String> {
	setup::install_explorer_integration()
}

#[tauri::command]
pub async fn check_update(current_version: String) -> Result<updates::UpdateStatus, String> {
	updates::check_update(current_version).await
}
