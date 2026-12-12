#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

#[cfg(windows)]
mod spotify;

fn main() {
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_persisted_scope::init());
    #[cfg(windows)]
    let builder = builder.invoke_handler(tauri::generate_handler![spotify::spotify]);
    builder
        .run(tauri::generate_context!())
        .expect("Nie udało się uruchomić AutoDJ Shift");
}
