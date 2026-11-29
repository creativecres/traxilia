//! Local engine packages: sidecar binaries and model weights the user
//! installs explicitly. Nothing is downloaded silently; an engine only
//! reports usable once its files are on disk and verified.
//!
//! A package is a folder (or the `.zip` it ships as) holding the
//! engine executable, its runtime libraries and a `models/` folder
//! with `.param`/`.bin` pairs. [`install_from_pick`] takes whatever
//! folder the user chose, finds a `.zip` inside it or uses the folder
//! itself, copies only the files the engine needs and verifies the
//! result before reporting success.

use std::path::{Path, PathBuf};

/// What one engine needs on disk.
#[derive(Debug, Clone, Copy)]
pub struct PackageSpec {
    /// Executable file stem, without extension (e.g. `realesrgan-ncnn-vulkan`).
    pub exe_stem: &'static str,
    /// Folder name holding the model `.param`/`.bin` pairs.
    pub model_dir: &'static str,
}

/// The engines that can be installed as local packages, by descriptor id.
pub const PACKAGES: &[(&str, PackageSpec)] = &[(
    "realesrgan",
    PackageSpec {
        exe_stem: "realesrgan-ncnn-vulkan",
        model_dir: "models",
    },
)];

/// The spec for an engine id, when it is installable.
pub fn spec(engine_id: &str) -> Option<PackageSpec> {
    PACKAGES
        .iter()
        .find(|(id, _)| *id == engine_id)
        .map(|(_, s)| *s)
}

/// Where an engine's files live: `<config>/engines/<id>/`.
pub fn engine_dir(engine_id: &str) -> Option<PathBuf> {
    crate::settings::config_dir().map(|d| d.join("engines").join(engine_id))
}

/// The installed executable's path, searched recursively in the
/// engine's folder. `None` when the package is not installed.
pub fn exe_path(engine_id: &str) -> Option<PathBuf> {
    sys::exe_path(engine_id)
}

/// Whether the package's files are on disk and complete: the
/// executable plus at least one `.param`/`.bin` model pair.
pub fn installed(engine_id: &str) -> bool {
    sys::installed(engine_id)
}

/// Bytes the installed package takes, for display.
pub fn installed_size(engine_id: &str) -> u64 {
    sys::installed_size(engine_id)
}

/// Install from a folder the user picked: a `.zip` inside it wins,
/// otherwise the folder itself is the package (or holds it).
pub fn install_from_pick(engine_id: &str, dir: &Path) -> Result<String, String> {
    sys::install_from_pick(engine_id, dir)
}

/// Remove an installed package.
pub fn uninstall(engine_id: &str) -> Result<(), String> {
    sys::uninstall(engine_id)
}

#[cfg(not(any(target_arch = "wasm32", target_os = "android")))]
mod sys {
    use super::*;
    use std::fs;
    use std::io::Read;

    /// File names that belong to a package: the executable, runtime
    /// libraries, and the model files under the spec's model folder.
    pub(super) fn wanted(rel: &Path, spec: &PackageSpec) -> bool {
        let name = rel.file_name().and_then(|n| n.to_str()).unwrap_or("");
        let stem = Path::new(name)
            .file_stem()
            .and_then(|s| s.to_str())
            .unwrap_or("");
        if stem == spec.exe_stem || name.ends_with(".dll") {
            return true;
        }
        let in_models = rel
            .ancestors()
            .any(|a| a.file_name().and_then(|n| n.to_str()) == Some(spec.model_dir));
        in_models
            && matches!(
                Path::new(name).extension().and_then(|e| e.to_str()),
                Some("param" | "bin")
            )
    }

    /// The executable's file name inside `root`, searched recursively.
    pub(super) fn find_exe(root: &Path, spec: &PackageSpec) -> Option<PathBuf> {
        let mut stack = vec![root.to_path_buf()];
        while let Some(dir) = stack.pop() {
            let Ok(entries) = fs::read_dir(&dir) else {
                continue;
            };
            for e in entries.flatten() {
                let p = e.path();
                if p.is_dir() {
                    stack.push(p);
                    continue;
                }
                let fname = p.file_name().and_then(|n| n.to_str()).unwrap_or("");
                let stem = Path::new(fname)
                    .file_stem()
                    .and_then(|s| s.to_str())
                    .unwrap_or("");
                let is_exe = if cfg!(windows) {
                    fname.ends_with(".exe")
                } else {
                    fname == spec.exe_stem || fname.ends_with(".sh")
                };
                if stem == spec.exe_stem && is_exe {
                    return Some(p);
                }
            }
        }
        None
    }

    /// A `.param` file with a sibling `.bin` of the same stem: one real
    /// model pair is enough to call the package complete.
    pub(super) fn has_model_pair(root: &Path) -> bool {
        let mut stack = vec![root.to_path_buf()];
        while let Some(dir) = stack.pop() {
            let Ok(entries) = fs::read_dir(&dir) else {
                continue;
            };
            for e in entries.flatten() {
                let p = e.path();
                if p.is_dir() {
                    stack.push(p);
                    continue;
                }
                let Some(name) = p.file_name().and_then(|n| n.to_str()) else {
                    continue;
                };
                if !name.ends_with(".param") {
                    continue;
                }
                let bin = p.with_extension("bin");
                if bin.is_file() {
                    return true;
                }
            }
        }
        false
    }

    pub(super) fn exe_path(engine_id: &str) -> Option<PathBuf> {
        let spec = spec(engine_id)?;
        let dir = engine_dir(engine_id)?;
        find_exe(&dir, &spec)
    }

    pub fn installed(engine_id: &str) -> bool {
        let Some(spec) = spec(engine_id) else {
            return false;
        };
        let Some(dir) = engine_dir(engine_id) else {
            return false;
        };
        dir.is_dir()
            && find_exe(&dir, &spec).is_some()
            && has_model_pair(&dir)
    }

    pub fn installed_size(engine_id: &str) -> u64 {
        let Some(dir) = engine_dir(engine_id) else {
            return 0;
        };
        let mut total = 0u64;
        let mut stack = vec![dir];
        while let Some(d) = stack.pop() {
            let Ok(entries) = fs::read_dir(&d) else {
                continue;
            };
            for e in entries.flatten() {
                let p = e.path();
                if p.is_dir() {
                    stack.push(p);
                } else if let Ok(m) = p.metadata() {
                    total += m.len();
                }
            }
        }
        total
    }

    /// Copy the wanted files of `src` into `dst`, keeping relative
    /// paths. Returns the number of files copied.
    pub(super) fn copy_wanted(src: &Path, dst: &Path, spec: &PackageSpec) -> Result<usize, String> {
        let mut count = 0usize;
        let mut stack = vec![(src.to_path_buf(), PathBuf::new())];
        while let Some((dir, rel)) = stack.pop() {
            let entries = fs::read_dir(&dir).map_err(|e| format!("{dir:?}: {e}"))?;
            for e in entries {
                let e = e.map_err(|err| err.to_string())?;
                let p = e.path();
                let r = rel.join(e.file_name());
                if p.is_dir() {
                    stack.push((p, r));
                } else if wanted(&r, spec) {
                    let out = dst.join(&r);
                    if let Some(parent) = out.parent() {
                        fs::create_dir_all(parent).map_err(|err| err.to_string())?;
                    }
                    fs::copy(&p, &out).map_err(|err| format!("{p:?}: {err}"))?;
                    count += 1;
                }
            }
        }
        Ok(count)
    }

    /// Extract the wanted entries of a zip into `dst`. Entry names are
    /// sanitized: anything climbing out of `dst` is refused.
    pub(super) fn extract_zip(
        zip_path: &Path,
        dst: &Path,
        spec: &PackageSpec,
    ) -> Result<usize, String> {
        let file = fs::File::open(zip_path).map_err(|e| format!("{zip_path:?}: {e}"))?;
        let mut archive =
            zip::ZipArchive::new(file).map_err(|e| format!("not a zip package: {e}"))?;
        let mut count = 0usize;
        for i in 0..archive.len() {
            let mut entry = archive.by_index(i).map_err(|e| e.to_string())?;
            let Ok(name) = entry.name() else {
                continue;
            };
            let name = Path::new(name.as_ref());
            // Sanitize: refuse parent traversal and absolute paths,
            // skip macOS metadata entries.
            if name.is_absolute()
                || name
                    .components()
                    .any(|c| matches!(c, std::path::Component::ParentDir))
            {
                continue;
            }
            if name
                .components()
                .next()
                .is_some_and(|c| c.as_os_str().to_string_lossy() == "__MACOSX")
            {
                continue;
            }
            let rel = name.components().collect::<PathBuf>();
            if rel.as_os_str().is_empty() || !wanted(&rel, spec) {
                continue;
            }
            let out = dst.join(&rel);
            if let Some(parent) = out.parent() {
                fs::create_dir_all(parent).map_err(|e| e.to_string())?;
            }
            let mut buf = Vec::new();
            entry.read_to_end(&mut buf).map_err(|e| e.to_string())?;
            fs::write(&out, &buf).map_err(|e| e.to_string())?;
            count += 1;
        }
        Ok(count)
    }

    /// Verify a staged directory holds a complete package, then swap it
    /// into place. The old install is kept aside until the new one
    /// verifies, so a bad package never leaves the engine half-installed.
    fn stage_and_swap(engine_id: &str, fill: impl FnOnce(&Path) -> Result<usize, String>) -> Result<String, String> {
        let spec = spec(engine_id).ok_or("unknown engine")?;
        let dir = engine_dir(engine_id).ok_or("no config directory")?;
        let stage = dir.with_file_name(format!(
            "{}.staging",
            dir.file_name().and_then(|n| n.to_str()).unwrap_or("engine")
        ));
        if stage.exists() {
            let _ = fs::remove_dir_all(&stage);
        }
        fs::create_dir_all(&stage).map_err(|e| e.to_string())?;
        let copied = fill(&stage)?;
        if copied == 0 {
            let _ = fs::remove_dir_all(&stage);
            return Err("the package held nothing this engine needs".to_string());
        }
        if find_exe(&stage, &spec).is_none() || !has_model_pair(&stage) {
            let _ = fs::remove_dir_all(&stage);
            return Err("incomplete package: needs the executable and a .param/.bin model pair"
                .to_string());
        }
        let backup = dir.with_file_name(format!(
            "{}.old",
            dir.file_name().and_then(|n| n.to_str()).unwrap_or("engine")
        ));
        if backup.exists() {
            let _ = fs::remove_dir_all(&backup);
        }
        if dir.exists() {
            fs::rename(&dir, &backup).map_err(|e| e.to_string())?;
        }
        if let Err(e) = fs::rename(&stage, &dir) {
            // Put the old install back rather than lose it.
            let _ = fs::rename(&backup, &dir);
            return Err(format!("could not move the package into place: {e}"));
        }
        let _ = fs::remove_dir_all(&backup);
        Ok(format!("{copied} files"))
    }

    pub fn install_from_pick(engine_id: &str, dir: &Path) -> Result<String, String> {
        let spec = spec(engine_id).ok_or("unknown engine")?;
        // A .zip inside the picked folder is the package; otherwise the
        // folder itself (or what it holds) is copied selectively.
        let zips: Vec<PathBuf> = fs::read_dir(dir)
            .map_err(|e| format!("{dir:?}: {e}"))?
            .flatten()
            .map(|e| e.path())
            .filter(|p| {
                p.extension()
                    .and_then(|e| e.to_str())
                    .is_some_and(|e| e.eq_ignore_ascii_case("zip"))
            })
            .collect();
        if let Some(zip) = zips.first() {
            let zip = zip.clone();
            return stage_and_swap(engine_id, |stage| {
                extract_zip(&zip, stage, &spec)
            });
        }
        let src = dir.to_path_buf();
        stage_and_swap(engine_id, move |stage| copy_wanted(&src, stage, &spec))
    }

    pub fn uninstall(engine_id: &str) -> Result<(), String> {
        if let Some(dir) = engine_dir(engine_id) {
            if dir.exists() {
                fs::remove_dir_all(&dir).map_err(|e| e.to_string())?;
            }
        }
        Ok(())
    }
}

/// Browser and Android builds have no sidecar processes: installs are
/// reported unsupported rather than pretending.
#[cfg(any(target_arch = "wasm32", target_os = "android"))]
mod sys {
    use super::*;

    pub fn installed(_engine_id: &str) -> bool {
        false
    }
    pub fn exe_path(_engine_id: &str) -> Option<PathBuf> {
        None
    }
    pub fn installed_size(_engine_id: &str) -> u64 {
        0
    }
    pub fn install_from_pick(_engine_id: &str, _dir: &Path) -> Result<String, String> {
        Err("local engines need the desktop app".to_string())
    }
    pub fn uninstall(_engine_id: &str) -> Result<(), String> {
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn spec() -> PackageSpec {
        PackageSpec {
            exe_stem: "fake-engine",
            model_dir: "models",
        }
    }

    /// A minimal valid package tree under `root`.
    fn make_package(root: &Path) {
        let models = root.join("models");
        std::fs::create_dir_all(&models).unwrap();
        std::fs::write(root.join("fake-engine.exe"), b"MZ").unwrap();
        std::fs::write(root.join("vcomp140.dll"), b"dll").unwrap();
        std::fs::write(models.join("model.param"), b"param").unwrap();
        std::fs::write(models.join("model.bin"), b"bin").unwrap();
        std::fs::write(root.join("README.txt"), b"not needed").unwrap();
        std::fs::write(root.join("junk.mp4"), b"big").unwrap();
    }

    #[cfg(not(any(target_arch = "wasm32", target_os = "android")))]
    mod sys_tests {
        use super::super::sys::*;
        use super::*;

        #[test]
        fn wanted_keeps_engine_files_only() {
            let s = spec();
            assert!(wanted(Path::new("fake-engine.exe"), &s));
            assert!(wanted(Path::new("vcomp140.dll"), &s));
            assert!(wanted(Path::new("models/model.param"), &s));
            assert!(wanted(Path::new("bin/models/model.bin"), &s));
            assert!(!wanted(Path::new("README.txt"), &s));
            assert!(!wanted(Path::new("junk.mp4"), &s));
            assert!(!wanted(Path::new("models/model.onnx"), &s));
        }

        #[test]
        fn copy_wanted_skips_junk() {
            let tmp = std::env::temp_dir().join(format!("td-le-{}", std::process::id()));
            let src = tmp.join("src");
            let dst = tmp.join("dst");
            let _ = std::fs::remove_dir_all(&tmp);
            make_package(&src);
            std::fs::create_dir_all(&dst).unwrap();
            let n = copy_wanted(&src, &dst, &spec()).unwrap();
            assert_eq!(n, 4, "exe + dll + param + bin, no junk");
            assert!(dst.join("fake-engine.exe").is_file());
            assert!(dst.join("models/model.bin").is_file());
            assert!(!dst.join("junk.mp4").exists());
            assert!(!dst.join("README.txt").exists());
            let _ = std::fs::remove_dir_all(&tmp);
        }

        #[test]
        fn verification_needs_exe_and_model_pair() {
            let tmp = std::env::temp_dir().join(format!("td-le2-{}", std::process::id()));
            let _ = std::fs::remove_dir_all(&tmp);
            std::fs::create_dir_all(&tmp).unwrap();
            let s = spec();
            assert!(find_exe(&tmp, &s).is_none());
            assert!(!has_model_pair(&tmp));
            make_package(&tmp);
            assert!(find_exe(&tmp, &s).is_some());
            assert!(has_model_pair(&tmp));
            // A param without its bin is not a pair.
            let models = tmp.join("models");
            std::fs::remove_file(models.join("model.bin")).unwrap();
            assert!(!has_model_pair(&tmp));
            let _ = std::fs::remove_dir_all(&tmp);
        }

        #[test]
        fn zip_roundtrip_installs_only_wanted() {
            let tmp = std::env::temp_dir().join(format!("td-le3-{}", std::process::id()));
            let _ = std::fs::remove_dir_all(&tmp);
            std::fs::create_dir_all(&tmp).unwrap();
            let src = tmp.join("src");
            make_package(&src);
            // Pack the tree into a zip with the crate's own writer.
            let mut entries = Vec::new();
            let mut stack = vec![src.clone()];
            while let Some(d) = stack.pop() {
                for e in std::fs::read_dir(&d).unwrap().flatten() {
                    let p = e.path();
                    if p.is_dir() {
                        stack.push(p);
                    } else {
                        let rel = p.strip_prefix(&src).unwrap().to_string_lossy().replace('\\', "/");
                        entries.push((rel, std::fs::read(&p).unwrap()));
                    }
                }
            }
            let zip_path = tmp.join("pkg.zip");
            let data = crate::files::zip_entries(&entries).unwrap();
            std::fs::write(&zip_path, &data).unwrap();
            let dst = tmp.join("out");
            std::fs::create_dir_all(&dst).unwrap();
            let n = extract_zip(&zip_path, &dst, &spec()).unwrap();
            assert_eq!(n, 4);
            assert!(dst.join("fake-engine.exe").is_file());
            assert!(!dst.join("junk.mp4").exists());
            let _ = std::fs::remove_dir_all(&tmp);
        }
    }
}
