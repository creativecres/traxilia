// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::Serialize;
use tauri_plugin_updater::UpdaterExt;

#[derive(Serialize)]
struct UpdateCheckInfo {
    available: bool,
    current_version: String,
    version: Option<String>,
    body: Option<String>,
}

#[tauri::command]
async fn check_desktop_update(app: tauri::AppHandle) -> Result<UpdateCheckInfo, String> {
    let current = app.package_info().version.to_string();
    let updater = app.updater().map_err(|e| e.to_string())?;
    match updater.check().await {
        Ok(Some(update)) => Ok(UpdateCheckInfo {
            available: true,
            current_version: current,
            version: Some(update.version.clone()),
            body: update.body.clone(),
        }),
        Ok(None) => Ok(UpdateCheckInfo {
            available: false,
            current_version: current,
            version: None,
            body: None,
        }),
        Err(err) => Err(err.to_string()),
    }
}

#[tauri::command]
async fn install_desktop_update(app: tauri::AppHandle) -> Result<(), String> {
    let updater = app.updater().map_err(|e| e.to_string())?;
    if let Some(update) = updater.check().await.map_err(|e| e.to_string())? {
        update
            .download_and_install(|_, _| {}, || {})
            .await
            .map_err(|e| e.to_string())?;
        app.restart();
    }
    Ok(())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .invoke_handler(tauri::generate_handler![
            check_desktop_update,
            install_desktop_update
        ])
        .run(tauri::generate_context!())
        .expect("error while running TRAXELIA native application");
}
