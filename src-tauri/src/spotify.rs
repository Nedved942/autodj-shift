// Windows media controls. Only address Spotify, never the default player.
use std::{thread, time::Duration};
use windows::Media::Control::{
    GlobalSystemMediaTransportControlsSession as Session,
    GlobalSystemMediaTransportControlsSessionManager as Manager,
    GlobalSystemMediaTransportControlsSessionPlaybackStatus as Status,
};

type Snapshot = (String, String, f64, f64);
fn find() -> windows::core::Result<Option<Session>> {
    let manager = Manager::RequestAsync()?.join()?;
    let sessions = manager.GetSessions()?;
    let mut paused = None;
    let mut idle = None;
    for i in 0..sessions.Size()? {
        let Ok(session) = sessions.GetAt(i) else { continue };
        let Ok(source) = session.SourceAppUserModelId() else { continue };
        let app = source.to_string().to_lowercase();
        if app == "spotify" || app == "spotify.exe" || app.ends_with("\\spotify.exe")
            || app.starts_with("spotifyab.spotifymusic_") {
            // Windows can retain an idle Spotify session after a restart.
            // Prefer a playing session, then a paused one, over a stale entry.
            let Ok(status) = state(&session) else { continue };
            if status == Status::Playing { return Ok(Some(session)); }
            if status == Status::Paused { paused = Some(session); }
            else { idle = Some(session); }
        }
    }
    Ok(paused.or(idle))
}

fn state(s: &Session) -> windows::core::Result<Status> {
    s.GetPlaybackInfo()?.PlaybackStatus()
}

fn run(action: &str) -> Result<Snapshot, String> {
    let s = find().map_err(|e| e.to_string())?.ok_or("Windows nie widzi Spotify. Włącz utwór w aplikacji Spotify na tym komputerze i wstrzymaj go.")?;
    let err = |e: windows::core::Error| e.to_string();
    let playing = || state(&s).map(|p| p == Status::Playing).map_err(err);
    let ok = match action {
        "read" => true,
        "play" => playing()? || s.TryPlayAsync().map_err(err)?.join().map_err(err)?,
        "pause" | "park" => {
            let mut idle = false;
            for k in 0..25 {
                let status = state(&s).map_err(err)?;
                if status == Status::Paused || status == Status::Stopped {
                    idle = true;
                    break;
                }
                if k == 0 && !s.TryPauseAsync().map_err(err)?.join().map_err(err)? { break; }
                thread::sleep(Duration::from_millis(60));
            }
            if idle && action == "park" {
                if let Ok(start) = s.GetTimelineProperties().and_then(|p| p.StartTime()) {
                    if let Ok(op) = s.TryChangePlaybackPositionAsync(start.Duration) {
                        let _ = op.join();
                    }
                }
            }
            if idle { return Ok(("paused".into(), String::new(), 0.0, 0.0)); }
            false
        }
        "previous" => s.TrySkipPreviousAsync().map_err(err)?.join().map_err(err)?,
        "next" => s.TrySkipNextAsync().map_err(err)?.join().map_err(err)?,
        _ => return Err("Nieznane polecenie.".into()),
    };
    if !ok { return Err("Spotify nie potwierdziło polecenia. Sprawdź odtwarzacz.".into()); }
    let status = state(&s).map_err(err)?;
    let label = if status == Status::Playing { "playing" }
        else if status == Status::Stopped { "stopped" }
        else if status == Status::Paused { "paused" } else { "waiting" };
    let props = s.TryGetMediaPropertiesAsync().map_err(err)?.join().map_err(err)?;
    let title = props.Title().map_err(err)?.to_string();
    let artist = props.Artist().unwrap_or_default().to_string();
    let text = if artist.is_empty() || title.is_empty() { title } else { format!("{artist} · {title}") };
    let (position, duration) = s.GetTimelineProperties().and_then(|p| {
        let from = p.StartTime()?.Duration;
        Ok(((p.Position()?.Duration - from) as f64 / 1e7, (p.EndTime()?.Duration - from) as f64 / 1e7))
    }).unwrap_or_default();
    Ok((label.into(), text, position.max(0.), duration.max(0.)))
}

#[tauri::command]
pub async fn spotify(action: String) -> Result<Snapshot, String> {
    tauri::async_runtime::spawn_blocking(move || run(&action))
        .await.map_err(|e| e.to_string())?
}
