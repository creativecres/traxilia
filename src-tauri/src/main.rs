// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::Serialize;
use std::path::PathBuf;
use std::process::Command;
use std::time::{SystemTime, UNIX_EPOCH};
use tauri_plugin_updater::UpdaterExt;

#[derive(Serialize)]
struct UpdateCheckInfo {
    available: bool,
    current_version: String,
    version: Option<String>,
    body: Option<String>,
}

#[derive(Serialize)]
struct EsrganStatus {
    installed: bool,
    exe_path: Option<String>,
    models: Vec<String>,
}

#[derive(Serialize)]
struct EsrganResult {
    ok: bool,
    png_base64: String,
    model: String,
}

fn locate_realesrgan_exe() -> Option<PathBuf> {
    let mut candidates: Vec<PathBuf> = Vec::new();
    if let Ok(local_app) = std::env::var("LOCALAPPDATA") {
        let base = PathBuf::from(&local_app).join("TRAXELIA").join("engines").join("realesrgan");
        candidates.push(base.join("realesrgan-ncnn-vulkan.exe"));
        candidates.push(
            PathBuf::from(&local_app)
                .join("Programs")
                .join("TRAXELIA")
                .join("engines")
                .join("realesrgan")
                .join("realesrgan-ncnn-vulkan.exe"),
        );
    }
    if let Ok(exe) = std::env::current_exe() {
        if let Some(dir) = exe.parent() {
            candidates.push(dir.join("engines").join("realesrgan").join("realesrgan-ncnn-vulkan.exe"));
        }
    }
    candidates.into_iter().find(|p| p.is_file())
}

fn decode_base64(input: &str) -> Result<Vec<u8>, String> {
    const TABLE: [i8; 128] = [
        -1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,
        -1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,
        -1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,62,-1,-1,-1,63,
        52,53,54,55,56,57,58,59,60,61,-1,-1,-1,-1,-1,-1,
        -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9,10,11,12,13,14,
        15,16,17,18,19,20,21,22,23,24,25,-1,-1,-1,-1,-1,
        -1,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,
        41,42,43,44,45,46,47,48,49,50,51,-1,-1,-1,-1,-1,
    ];
    let mut out = Vec::with_capacity(input.len() * 3 / 4);
    let mut buf: u32 = 0;
    let mut bits: u8 = 0;
    for b in input.bytes() {
        if b == b'=' || b.is_ascii_whitespace() {
            continue;
        }
        if b >= 128 || TABLE[b as usize] < 0 {
            return Err("invalid base64 character".to_string());
        }
        buf = (buf << 6) | (TABLE[b as usize] as u32);
        bits += 6;
        if bits >= 8 {
            bits -= 8;
            out.push((buf >> bits) as u8);
        }
    }
    Ok(out)
}

fn encode_base64(bytes: &[u8]) -> String {
    const CHARS: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity(bytes.len().div_ceil(3) * 4);
    for chunk in bytes.chunks(3) {
        let b0 = chunk[0] as u32;
        let b1 = if chunk.len() > 1 { chunk[1] as u32 } else { 0 };
        let b2 = if chunk.len() > 2 { chunk[2] as u32 } else { 0 };
        let n = (b0 << 16) | (b1 << 8) | b2;
        out.push(CHARS[((n >> 18) & 63) as usize] as char);
        out.push(CHARS[((n >> 12) & 63) as usize] as char);
        out.push(if chunk.len() > 1 { CHARS[((n >> 6) & 63) as usize] as char } else { '=' });
        out.push(if chunk.len() > 2 { CHARS[(n & 63) as usize] as char } else { '=' });
    }
    out
}

#[tauri::command]
fn check_realesrgan_status() -> EsrganStatus {
    match locate_realesrgan_exe() {
        Some(exe) => EsrganStatus {
            installed: true,
            exe_path: Some(exe.to_string_lossy().to_string()),
            models: vec![
                "realesrgan-x4plus".to_string(),
                "realesrgan-x4plus-anime".to_string(),
                "realesr-animevideov3".to_string(),
            ],
        },
        None => EsrganStatus {
            installed: false,
            exe_path: None,
            models: vec![],
        },
    }
}

#[tauri::command]
async fn run_realesrgan_restore(png_base64: String, model: String) -> Result<EsrganResult, String> {
    let exe = locate_realesrgan_exe()
        .ok_or_else(|| "Real-ESRGAN sidecar no instalado en %LOCALAPPDATA%\\TRAXELIA\\engines\\realesrgan".to_string())?;
    let exe_dir = exe.parent().ok_or("invalid sidecar directory")?.to_path_buf();
    let models_dir = exe_dir.join("models");

    let safe_model = match model.as_str() {
        "realesrgan-x4plus" | "realesrgan-x4plus-anime" | "realesr-animevideov3" | "realesrnet-x4plus" => model,
        _ => "realesrgan-x4plus".to_string(),
    };

    let png_bytes = decode_base64(&png_base64)?;
    let ts = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);
    let scratch = std::env::temp_dir().join(format!("traxelia-esrgan-{ts}"));
    std::fs::create_dir_all(&scratch).map_err(|e| e.to_string())?;

    let in_path = scratch.join("in.png");
    let out_path = scratch.join("out.png");
    std::fs::write(&in_path, png_bytes).map_err(|e| e.to_string())?;

    let status = Command::new(&exe)
        .current_dir(&exe_dir)
        .args([
            "-i",
            &in_path.to_string_lossy(),
            "-o",
            &out_path.to_string_lossy(),
            "-n",
            &safe_model,
            "-m",
            &models_dir.to_string_lossy(),
            "-f",
            "png",
        ])
        .status()
        .map_err(|e| format!("failed to launch Real-ESRGAN: {e}"))?;

    if !status.success() || !out_path.is_file() {
        let _ = std::fs::remove_dir_all(&scratch);
        return Err(format!("Real-ESRGAN exited with status {status}"));
    }

    let out_bytes = std::fs::read(&out_path).map_err(|e| e.to_string())?;
    let _ = std::fs::remove_dir_all(&scratch);

    Ok(EsrganResult {
        ok: true,
        png_base64: encode_base64(&out_bytes),
        model: safe_model,
    })
}

/// On-demand downloader/installer for `realesrgan-ncnn-vulkan` (Windows x64)
/// into `%LOCALAPPDATA%\TRAXELIA\engines\realesrgan`, keeping the base
/// TRAXELIA installer lean.
#[tauri::command]
async fn install_realesrgan_pack(url: Option<String>) -> Result<EsrganStatus, String> {
    let local_app = std::env::var("LOCALAPPDATA")
        .map_err(|_| "LOCALAPPDATA no disponible en este equipo".to_string())?;
    let target_dir = PathBuf::from(local_app)
        .join("TRAXELIA")
        .join("engines")
        .join("realesrgan");
    std::fs::create_dir_all(&target_dir).map_err(|e| e.to_string())?;

    let zip_url = url.unwrap_or_else(|| {
        "https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/realesrgan-ncnn-vulkan-20220424-windows.zip".to_string()
    });
    let zip_path = target_dir.join("realesrgan-pack.zip");

    let ps = format!(
        "$ErrorActionPreference='Stop'; Invoke-WebRequest -Uri '{}' -OutFile '{}'; Expand-Archive -Path '{}' -DestinationPath '{}' -Force; Remove-Item -Force '{}'",
        zip_url.replace('\'', "''"),
        zip_path.to_string_lossy().replace('\'', "''"),
        zip_path.to_string_lossy().replace('\'', "''"),
        target_dir.to_string_lossy().replace('\'', "''"),
        zip_path.to_string_lossy().replace('\'', "''"),
    );

    let status = Command::new("powershell")
        .args(["-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", &ps])
        .status()
        .map_err(|e| format!("No se pudo descargar Real-ESRGAN: {e}"))?;

    if !status.success() {
        return Err(format!("Error al instalar el paquete Real-ESRGAN ({status})"));
    }

    Ok(check_realesrgan_status())
}

/// Writes a bitmap PNG to a scratch path and opens it in the user's external
/// image editor, returning the file path so TRAXELIA can reload changes.
#[tauri::command]
fn edit_bitmap_external(png_base64: String, name: Option<String>) -> Result<String, String> {
    let bytes = decode_base64(&png_base64)?;
    let safe_name: String = name
        .unwrap_or_else(|| "traxelia-bitmap".to_string())
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == '_')
        .collect();
    let dir = std::env::temp_dir().join("traxelia_edit_bitmap");
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let ts = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);
    let file_path = dir.join(format!("{}-{}.png", if safe_name.is_empty() { "bitmap" } else { &safe_name }, ts));
    std::fs::write(&file_path, bytes).map_err(|e| e.to_string())?;

    #[cfg(target_os = "windows")]
    {
        let _ = Command::new("cmd")
            .args(["/C", "start", "", &file_path.to_string_lossy()])
            .spawn()
            .map_err(|e| format!("No se pudo abrir el editor externo: {e}"))?;
    }

    Ok(file_path.to_string_lossy().to_string())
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
            install_desktop_update,
            check_realesrgan_status,
            run_realesrgan_restore,
            install_realesrgan_pack,
            edit_bitmap_external
        ])
        .run(tauri::generate_context!())
        .expect("error while running TRAXELIA native application");
}
