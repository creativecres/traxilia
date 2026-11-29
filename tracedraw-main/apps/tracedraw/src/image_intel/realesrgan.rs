//! Real-ESRGAN restoration through the ncnn Vulkan sidecar the user
//! installs as a local engine package (see `local_engines`). Desktop
//! only: the browser and Android builds report it unsupported rather
//! than pretending a sidecar process exists.
//!
//! The sidecar is an external executable: the image goes in as a PNG
//! in a scratch folder, the upscaled PNG comes back, and the folder
//! is removed. Failures surface as plain strings for the job layer to
//! wrap in a structured `JobError`.

use image::RgbaImage;

/// The model names the sidecar accepts (`-n`), with the upscale each
/// one is built for.
pub const MODELS: &[(&str, u32)] = &[
    ("realesrgan-x4plus", 4),
    ("realesrgan-x4plus-anime", 4),
    ("realesr-animevideov3", 4),
    ("realesrnet-x4plus", 4),
];

/// The upscale ratio of a model name, when it is one of [`MODELS`].
pub fn scale_of(model: &str) -> Option<u32> {
    MODELS
        .iter()
        .find(|(name, _)| *name == model)
        .map(|(_, s)| *s)
}

#[cfg(not(any(target_arch = "wasm32", target_os = "android")))]
mod sys {
    use super::*;
    use std::path::PathBuf;
    use std::process::Command;
    use std::sync::atomic::{AtomicU64, Ordering};

    static NEXT: AtomicU64 = AtomicU64::new(0);

    /// Restore `img` with `model`, returning the sidecar's output at
    /// its native upscale (x4 for every shipped model). The caller
    /// resizes if it needs the source size back.
    pub fn restore(img: &RgbaImage, model: &str) -> Result<RgbaImage, String> {
        let Some(scale) = scale_of(model) else {
            return Err(format!("unknown Real-ESRGAN model: {model}"));
        };
        let exe = crate::image_intel::local_engines::exe_path("realesrgan")
            .ok_or("Real-ESRGAN is not installed")?;
        let dir = exe
            .parent()
            .map(PathBuf::from)
            .ok_or("the sidecar has no folder")?;
        let scratch = std::env::temp_dir().join(format!(
            "traxelia-esrgan-{}-{}",
            std::process::id(),
            NEXT.fetch_add(1, Ordering::Relaxed)
        ));
        std::fs::create_dir_all(&scratch).map_err(|e| e.to_string())?;
        let run = run(&exe, &dir, &scratch, img, model, scale);
        let _ = std::fs::remove_dir_all(&scratch);
        run
    }

    fn run(
        exe: &std::path::Path,
        dir: &std::path::Path,
        scratch: &std::path::Path,
        img: &RgbaImage,
        model: &str,
        scale: u32,
    ) -> Result<RgbaImage, String> {
        let input = scratch.join("in.png");
        let output = scratch.join("out.png");
        let png = crate::bitmap_fx::encode(img).ok_or("could not encode the image")?;
        std::fs::write(&input, png).map_err(|e| e.to_string())?;
        let models = dir.join("models");
        let out = Command::new(exe)
            .arg("-i")
            .arg(&input)
            .arg("-o")
            .arg(&output)
            .arg("-s")
            .arg(scale.to_string())
            .arg("-n")
            .arg(model)
            .arg("-f")
            .arg("png")
            .arg("-m")
            .arg(&models)
            .current_dir(dir)
            .output()
            .map_err(|e| format!("could not run the sidecar: {e}"))?;
        if !out.status.success() {
            let err = String::from_utf8_lossy(&out.stderr);
            let err = err.trim();
            return Err(if err.is_empty() {
                format!("the sidecar failed ({})", out.status)
            } else {
                format!("the sidecar failed: {err}")
            });
        }
        let png = std::fs::read(&output).map_err(|e| format!("no output image: {e}"))?;
        crate::bitmap_fx::decode(&png).ok_or_else(|| "the sidecar wrote an unreadable image".to_string())
    }
}

/// Browser and Android have no sidecar process: the call fails rather
/// than pretending.
#[cfg(any(target_arch = "wasm32", target_os = "android"))]
mod sys {
    use super::*;

    pub fn restore(_img: &RgbaImage, _model: &str) -> Result<RgbaImage, String> {
        Err("Real-ESRGAN needs the desktop app and an installed engine package".to_string())
    }
}

/// Upscale `img` with the installed Real-ESRGAN sidecar. See the
/// module docs for what comes back.
pub fn restore(img: &RgbaImage, model: &str) -> Result<RgbaImage, String> {
    sys::restore(img, model)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn model_names_and_scales() {
        assert_eq!(scale_of("realesrgan-x4plus"), Some(4));
        assert_eq!(scale_of("nope"), None);
        assert!(MODELS.iter().all(|(_, s)| *s == 4));
    }

    #[test]
    fn restore_needs_an_installed_package() {
        // With no package installed the call fails cleanly.
        if crate::image_intel::local_engines::installed("realesrgan") {
            return;
        }
        let img = RgbaImage::from_pixel(8, 8, image::Rgba([200, 30, 30, 255]));
        assert!(restore(&img, "realesrgan-x4plus").is_err());
    }

    /// The real end-to-end run: install the package named by
    /// `TRAXELIA_ESRGAN_PKG` (a folder or the .zip inside it), then
    /// restore a synthetic image and check the sidecar's output.
    /// Skipped silently where nothing is installed, so it is a no-op
    /// in CI; set the variable to make it a real gate.
    #[cfg(not(any(target_arch = "wasm32", target_os = "android")))]
    #[test]
    fn restore_runs_the_installed_sidecar() {
        if let Ok(pkg) = std::env::var("TRAXELIA_ESRGAN_PKG") {
            crate::image_intel::local_engines::install_from_pick(
                "realesrgan",
                std::path::Path::new(&pkg),
            )
            .expect("the package installs");
        }
        if !crate::image_intel::local_engines::installed("realesrgan") {
            return;
        }
        // A soft edge the model has something to work on.
        let img = RgbaImage::from_fn(32, 32, |x, _y| {
            if x < 16 {
                image::Rgba([230, 220, 200, 255])
            } else {
                image::Rgba([40, 60, 120, 255])
            }
        });
        let out = restore(&img, "realesrgan-x4plus").expect("the sidecar restores");
        assert_eq!(out.width(), 128);
        assert_eq!(out.height(), 128);
    }
}
