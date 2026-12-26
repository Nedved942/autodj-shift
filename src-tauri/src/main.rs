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

// Build WebView2 asynchronously so creating a second window never blocks
// the main webview's command handler on Windows.
#[cfg(windows)]
#[tauri::command]
async fn audience_window(app: tauri::AppHandle, action: String, id: String) -> Result<(), String> {
    use tauri::Manager;
    if id.len() != 36 || !id.bytes().all(|c| c.is_ascii_hexdigit() || c == b'-') {
        return Err("Niepoprawny identyfikator ekranu.".into());
    }
    let label = format!("audience-{id}");
    let existing = app.get_webview_window(&label);
    let err = |e: tauri::Error| e.to_string();
    match action.as_str() {
        "close" => {
            if let Some(w) = existing { w.destroy().map_err(err)?; }
        }
        "fullscreen" => {
            if let Some(w) = existing {
                w.set_fullscreen(!w.is_fullscreen().map_err(err)?).map_err(err)?;
            }
        }
        "open" if updates::party_active() => {
            if let Some(w) = existing {
                w.unminimize().map_err(err)?;
                w.show().map_err(err)?;
                w.set_focus().map_err(err)?;
            } else {
                let w = tauri::WebviewWindowBuilder::new(&app, label, tauri::WebviewUrl::App("index.html".into()))
                    .initialization_script(&format!("window.__AUDIENCE_ID__ = '{id}';"))
                    .additional_browser_args("--autoplay-policy=no-user-gesture-required --disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows")
                    .title("AutoDJ Shift · Ekran dla sali")
                    .inner_size(640., 240.)
                    .min_inner_size(300., 170.)
                    .resizable(true)
                    .build().map_err(err)?;
                if !updates::party_active() { w.destroy().map_err(err)?; }
            }
        }
        _ => return Err("Ekran jest dostępny podczas imprezy.".into()),
    }
    Ok(())
}

fn main() {
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_persisted_scope::init());
    #[cfg(windows)]
    let builder = builder.invoke_handler(tauri::generate_handler![audience_window, spotify::spotify, keep_awake, updates::check_update, updates::download_update, updates::install_update, updates::set_party]);
    #[cfg(windows)]
    let builder = builder.on_window_event(|window, event| {
        if window.label() != "main" { return; }
        match event {
            tauri::WindowEvent::CloseRequested { api, .. } if updates::party_active() => {
                api.prevent_close();
                let _ = window.minimize();
            }
            tauri::WindowEvent::Destroyed => {
                use tauri::Manager;
                for (label, w) in window.app_handle().webview_windows() {
                    if label.starts_with("audience-") { let _ = w.destroy(); }
                }
            }
            _ => {}
        }
    });
    builder
        .run(tauri::generate_context!())
        .expect("Nie udało się uruchomić AutoDJ Shift");
}
