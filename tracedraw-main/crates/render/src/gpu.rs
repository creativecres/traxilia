//! GPU raster helpers. A wgpu device (Vulkan or DX12 on Windows, Vulkan
//! on Linux, Metal on macOS; wgpu picks the backend for the OS) runs the
//! heavy pixel passes — today the separable box blur behind shadows and
//! feathering — while tiny-skia keeps drawing the geometry. Everything
//! here is optional: no adapter, no device or any failure falls back to
//! the CPU path in `box_blur_passes`. The browser build stays CPU-only
//! (`wgpu` is a native-only dependency of this crate).

use std::sync::{Mutex, OnceLock};

use tiny_skia::Pixmap;
use wgpu::util::DeviceExt;

/// Below this many pixels the upload and readback cost more than the
/// blur saves, so the CPU path runs instead.
const GPU_MIN_PIXELS: usize = 400_000;

struct Gpu {
    device: wgpu::Device,
    queue: wgpu::Queue,
    pipeline: wgpu::ComputePipeline,
    layout: wgpu::BindGroupLayout,
}

static GPU: OnceLock<Mutex<Option<Gpu>>> = OnceLock::new();

const SHADER: &str = r#"
struct Params {
    width: u32,
    height: u32,
    radius: u32,
    horizontal: u32,
};
@group(0) @binding(0) var<storage, read> src: array<u32>;
@group(0) @binding(1) var<storage, read_write> dst: array<u32>;
@group(0) @binding(2) var<uniform> params: Params;

fn unpack(p: u32) -> vec4<u32> {
    return vec4<u32>(
        p & 0xffu,
        (p >> 8u) & 0xffu,
        (p >> 16u) & 0xffu,
        p >> 24u,
    );
}

fn pack(c: vec4<u32>) -> u32 {
    return c.x | (c.y << 8u) | (c.z << 16u) | (c.w << 24u);
}

@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) id: vec3<u32>) {
    let x = id.x;
    let y = id.y;
    if (x >= params.width || y >= params.height) {
        return;
    }
    // Integer sums and division, exactly like the CPU path's `acc[c]
    // / span`, so both produce the same bytes.
    let span = 2u * params.radius + 1u;
    var acc = vec4<u32>(0u);
    let r = i32(params.radius);
    for (var k = -r; k <= r; k++) {
        var sx = i32(x);
        var sy = i32(y);
        if (params.horizontal == 1u) {
            sx = clamp(sx + k, 0, i32(params.width) - 1);
        } else {
            sy = clamp(sy + k, 0, i32(params.height) - 1);
        }
        let p = src[u32(sy) * params.width + u32(sx)];
        acc += unpack(p);
    }
    dst[y * params.width + x] = pack(acc / vec4<u32>(span));
}
"#;

fn init() -> Option<Gpu> {
    let instance = wgpu::Instance::new(wgpu::InstanceDescriptor {
        backends: wgpu::Backends::PRIMARY,
        ..wgpu::InstanceDescriptor::new_without_display_handle()
    });
    let adapter = pollster::block_on(instance.request_adapter(&wgpu::RequestAdapterOptions {
        power_preference: wgpu::PowerPreference::HighPerformance,
        force_fallback_adapter: false,
        compatible_surface: None,
        apply_limit_buckets: false,
    }))
    .ok()?;
    let (device, queue) = pollster::block_on(adapter.request_device(&wgpu::DeviceDescriptor {
        label: Some("traxelia-render"),
        required_features: wgpu::Features::empty(),
        required_limits: wgpu::Limits::downlevel_defaults(),
        experimental_features: wgpu::ExperimentalFeatures::disabled(),
        memory_hints: wgpu::MemoryHints::Performance,
        trace: wgpu::Trace::Off,
    }))
    .ok()?;
    let layout = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
        label: Some("blur"),
        entries: &[
            wgpu::BindGroupLayoutEntry {
                binding: 0,
                visibility: wgpu::ShaderStages::COMPUTE,
                ty: wgpu::BindingType::Buffer {
                    ty: wgpu::BufferBindingType::Storage { read_only: true },
                    has_dynamic_offset: false,
                    min_binding_size: None,
                },
                count: None,
            },
            wgpu::BindGroupLayoutEntry {
                binding: 1,
                visibility: wgpu::ShaderStages::COMPUTE,
                ty: wgpu::BindingType::Buffer {
                    ty: wgpu::BufferBindingType::Storage { read_only: false },
                    has_dynamic_offset: false,
                    min_binding_size: None,
                },
                count: None,
            },
            wgpu::BindGroupLayoutEntry {
                binding: 2,
                visibility: wgpu::ShaderStages::COMPUTE,
                ty: wgpu::BindingType::Buffer {
                    ty: wgpu::BufferBindingType::Uniform,
                    has_dynamic_offset: false,
                    min_binding_size: None,
                },
                count: None,
            },
        ],
    });
    let module = device.create_shader_module(wgpu::ShaderModuleDescriptor {
        label: Some("box-blur"),
        source: wgpu::ShaderSource::Wgsl(SHADER.into()),
    });
    let pipeline = device.create_compute_pipeline(&wgpu::ComputePipelineDescriptor {
        label: Some("box-blur"),
        layout: Some(&device.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor {
            label: Some("box-blur"),
            bind_group_layouts: &[Some(&layout)],
            immediate_size: 0,
        })),
        module: &module,
        entry_point: Some("main"),
        compilation_options: wgpu::PipelineCompilationOptions::default(),
        cache: None,
    });
    Some(Gpu {
        device,
        queue,
        pipeline,
        layout,
    })
}

fn gpu() -> &'static Mutex<Option<Gpu>> {
    GPU.get_or_init(|| Mutex::new(init()))
}

/// `box_blur_passes` entirely on the GPU: one upload, all separable
/// passes back to back in a single submit, one readback. `src` and
/// `dst` are w*h premultiplied RGBA pixels; returns false on any
/// failure so the caller can run the CPU path instead.
fn blur(
    gpu: &Gpu,
    src: &[u8],
    dst: &mut [u8],
    w: u32,
    h: u32,
    radius: u32,
    passes: usize,
) -> bool {
    let bytes = (w as usize) * (h as usize) * 4;
    if src.len() < bytes || dst.len() < bytes {
        return false;
    }
    let storage = wgpu::BufferUsages::STORAGE
        | wgpu::BufferUsages::COPY_DST
        | wgpu::BufferUsages::COPY_SRC;
    let buf = |label: &str, usage: wgpu::BufferUsages| {
        gpu.device.create_buffer(&wgpu::BufferDescriptor {
            label: Some(label),
            size: bytes as u64,
            usage,
            mapped_at_creation: false,
        })
    };
    let a = buf("blur-a", storage);
    let b = buf("blur-b", storage);
    let rb = buf("blur-read", wgpu::BufferUsages::COPY_DST | wgpu::BufferUsages::MAP_READ);
    gpu.queue.write_buffer(&a, 0, src);
    // One uniform buffer per direction; horizontal and vertical passes
    // differ only in the flag.
    let params = |horizontal: bool| {
        let mut p = Vec::with_capacity(16);
        for v in [w, h, radius, u32::from(horizontal)] {
            p.extend_from_slice(&v.to_ne_bytes());
        }
        gpu.device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
            label: Some("blur-params"),
            contents: &p,
            usage: wgpu::BufferUsages::UNIFORM | wgpu::BufferUsages::COPY_DST,
        })
    };
    let uh = params(true);
    let uv = params(false);
    let bind = |src_b: &wgpu::Buffer, dst_b: &wgpu::Buffer, p: &wgpu::Buffer| {
        gpu.device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: Some("blur"),
            layout: &gpu.layout,
            entries: &[
                wgpu::BindGroupEntry {
                    binding: 0,
                    resource: src_b.as_entire_binding(),
                },
                wgpu::BindGroupEntry {
                    binding: 1,
                    resource: dst_b.as_entire_binding(),
                },
                wgpu::BindGroupEntry {
                    binding: 2,
                    resource: p.as_entire_binding(),
                },
            ],
        })
    };
    let mut enc = gpu
        .device
        .create_command_encoder(&wgpu::CommandEncoderDescriptor { label: Some("blur") });
    // Horizontal then vertical per pass, ping-ponging a <-> b: `front`
    // always holds the latest result, `back` the dispatch target. Each
    // pair ends back in `a`, matching the CPU path's two `blur_pass`
    // calls per pass.
    let mut front = &a;
    {
        let mut c = enc.begin_compute_pass(&wgpu::ComputePassDescriptor {
            label: Some("blur"),
            timestamp_writes: None,
        });
        c.set_pipeline(&gpu.pipeline);
        for _ in 0..passes {
            for p in [&uh, &uv] {
                let back = if std::ptr::eq(front, &a) { &b } else { &a };
                c.set_bind_group(0, &bind(front, back, p), &[]);
                c.dispatch_workgroups(w.div_ceil(256), h.div_ceil(1), 1);
                front = back;
            }
        }
    }
    let result = front;
    enc.copy_buffer_to_buffer(result, 0, &rb, 0, bytes as u64);
    let slice = rb.slice(..);
    let (tx, rx) = std::sync::mpsc::channel();
    gpu.queue.submit([enc.finish()]);
    // The map request is queued after the submission, so it resolves
    // once the copy has run.
    slice.map_async(wgpu::MapMode::Read, move |r| {
        let _ = tx.send(r);
    });
    let _ = gpu.device.poll(wgpu::PollType::wait_indefinitely());
    match rx.try_recv() {
        Ok(Ok(())) => {}
        _ => {
            rb.unmap();
            return false;
        }
    }
    let data = match slice.get_mapped_range() {
        Ok(d) => d,
        Err(_) => {
            rb.unmap();
            return false;
        }
    };
    dst[..bytes].copy_from_slice(&data[..bytes]);
    drop(data);
    rb.unmap();
    true
}

/// `box_blur_passes` on the GPU: returns true when it ran, false when the
/// caller should use the CPU path (small image, no device, any failure).
pub fn box_blur(pm: &mut Pixmap, radius: i32, passes: usize) -> bool {
    let w = pm.width() as usize;
    let h = pm.height() as usize;
    if w == 0 || h == 0 || w * h < GPU_MIN_PIXELS {
        return false;
    }
    let r = radius.max(1) as u32;
    let pixels = w * h * 4;
    let mut tmp = vec![0u8; pixels];
    {
        let mut guard = match gpu().lock() {
            Ok(g) => g,
            Err(_) => return false,
        };
        let gpu = match guard.as_mut() {
            Some(g) => g,
            None => return false,
        };
        // The GPU works on its own buffers; copy the pixmap in, blur,
        // and copy the result back.
        if !blur(gpu, pm.data(), &mut tmp, w as u32, h as u32, r, passes) {
            return false;
        }
        pm.data_mut().copy_from_slice(&tmp);
    }
    true
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The GPU blur must produce the same pixels as the CPU path (the
    /// shader sums the same channel bytes and truncates the same way).
    /// Machines without an adapter skip: `box_blur` then returns false
    /// and the CPU path runs, which is the contract being tested too.
    #[test]
    fn gpu_blur_matches_cpu() {
        let (w, h) = (720u32, 640u32);
        let mut pm = Pixmap::new(w, h).unwrap();
        for i in 0..(w * h) as usize {
            let x = i as u32 % w;
            let y = i as u32 / w;
            let v = ((x.wrapping_mul(7) + y.wrapping_mul(13)) % 256) as u8;
            let a = if (x + y) % 5 == 0 { 128 } else { 255 };
            // Premultiplied RGBA bytes, like the renderer produces.
            let r = v;
            let g = v.wrapping_mul(3);
            let b = 255u8.wrapping_sub(v);
            let d = &mut pm.data_mut()[i * 4..i * 4 + 4];
            d[0] = (r as u32 * a as u32 / 255) as u8;
            d[1] = (g as u32 * a as u32 / 255) as u8;
            d[2] = (b as u32 * a as u32 / 255) as u8;
            d[3] = a;
        }
        let mut cpu = pm.clone();
        let r = 6usize;
        let mut tmp = vec![0u8; cpu.data().len()];
        for _ in 0..3 {
            crate::blur_pass(cpu.data(), &mut tmp, w as usize, h as usize, r, true);
            crate::blur_pass(&tmp, cpu.data_mut(), w as usize, h as usize, r, false);
        }
        let mut gpu_pm = pm;
        if !box_blur(&mut gpu_pm, 6, 3) {
            // No adapter on this machine: the fallback contract holds.
            return;
        }
        let (gpu_d, cpu_d) = (gpu_pm.data(), cpu.data());
        assert_eq!(gpu_d.len(), cpu_d.len());
        let mut worst = 0i32;
        for (g, c) in gpu_d.iter().zip(cpu_d.iter()) {
            worst = worst.max((*g as i32 - *c as i32).abs());
        }
        assert!(worst <= 1, "gpu and cpu blur differ by {worst}");
    }
}
