//! Temporary instrumentation for the theme-change freeze investigation.
//! A thread-local flag armed by the host-theme poll; `take` reports and
//! clears it so stage markers log only around a real theme switch.

#[cfg(target_arch = "wasm32")]
thread_local! {
    static ARMED: std::cell::Cell<bool> = const { std::cell::Cell::new(false) };
}

#[cfg(target_arch = "wasm32")]
pub fn arm() {
    ARMED.with(|a| a.set(true));
}

#[cfg(target_arch = "wasm32")]
pub fn armed() -> bool {
    ARMED.with(|a| a.get())
}

#[cfg(target_arch = "wasm32")]
pub fn take() -> bool {
    ARMED.with(|a| a.replace(false))
}

/// Logs a stage marker while a theme change is in flight. Does not
/// consume the flag: `take` at the end of the frame clears it.
#[cfg(target_arch = "wasm32")]
pub fn mark(name: &str) {
    if armed() {
        web_sys::console::log_1(&format!("TD mark:{}", name).into());
    }
}

#[cfg(not(target_arch = "wasm32"))]
pub fn mark(_name: &str) {}
