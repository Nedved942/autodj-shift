#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

#[cfg(windows)]
mod spotify;
#[cfg(windows)]
mod updates;

// Pulse the Windows system idle timer only while a session is armed.
#[cfg(windows)]
#[tauri::command]
fn keep_awake() -> bool {
    #[link(name = "kernel32")]
    extern "system" {
        fn SetThreadExecutionState(flags: u32) -> u32;
    }
    // ES_SYSTEM_REQUIRED without ES_CONTINUOUS leaves no persistent request.
    unsafe { SetThreadExecutionState(1) != 0 }
}

fn main() {
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_persisted_scope::init());
    #[cfg(windows)]
    let builder = builder.invoke_handler(tauri::generate_handler![spotify::spotify, keep_awake, updates::check_update, updates::download_update, updates::install_update, updates::set_party]);
    builder
        .run(tauri::generate_context!())
        .expect("Nie udało się uruchomić AutoDJ Shift");
}
