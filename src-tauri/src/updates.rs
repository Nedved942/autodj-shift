// The webview never supplies a URL, a filename, an executable or a command.
use reqwest::{blocking::Client, redirect::Policy};
use semver::Version;
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::{io::Read, sync::Mutex, time::Duration};
use tauri::Manager;

const REPO: &str = "Nedved942/autodj-shift";
const MAX_SIZE: u64 = 64 * 1024 * 1024;
const NETWORK: &str = "Nie można połączyć się z GitHubem. Sprawdź internet i spróbuj ponownie.";
const BUSY: &str = "Zatrzymaj automat przed aktualizacją.";
const INVALID: &str = "Nie udało się potwierdzić pliku wydania. Sprawdź aktualizacje ponownie.";

#[derive(PartialEq, Debug)]
struct Release {
    version: Version,
    preview: bool,
    digest: String,
    size: u64,
    url: String,
}

fn select(entries: &[Value], allow_preview: bool, installed: &Version) -> Option<Release> {
    entries
        .iter()
        .filter_map(|r| {
            let preview = r["prerelease"].as_bool()?;
            if r["draft"] != false || (preview && !allow_preview) {
                return None;
            }
            let tag = r["tag_name"].as_str()?;
            let version = Version::parse(tag.strip_prefix('v')?).ok()?;
            if !version.pre.is_empty() || !version.build.is_empty() || &version <= installed {
                return None;
            }
            let name = format!("AutoDJ-Shift-{version}-Windows-x64-setup.exe");
            let url = format!("https://github.com/{REPO}/releases/download/{tag}/{name}");
            let a = r["assets"].as_array()?.iter().find(|a| {
                a["name"] == name.as_str()
                    && a["state"] == "uploaded"
                    && a["browser_download_url"] == url.as_str()
                    && a["uploader"]["login"] == "github-actions[bot]"
            })?;
            let size = a["size"].as_u64()?;
            let hash = a["digest"].as_str()?.strip_prefix("sha256:")?;
            if !(1..=MAX_SIZE).contains(&size)
                || hash.len() != 64
                || !hash.bytes().all(|b| b.is_ascii_hexdigit())
            {
                return None;
            }
            Some(Release {
                version,
                preview,
                digest: hash.to_ascii_lowercase(),
                size,
                url,
            })
        })
        .max_by(|a, b| a.version.cmp(&b.version))
}

fn client() -> Result<Client, String> {
    Client::builder()
        .https_only(true)
        .user_agent(concat!("AutoDJ-Shift/", env!("CARGO_PKG_VERSION")))
        .connect_timeout(Duration::from_secs(8))
        .timeout(Duration::from_secs(75))
        .redirect(Policy::custom(|attempt| {
            let url = attempt.url();
            if attempt.previous().len() < 4
                && url.scheme() == "https"
                && url.port().is_none()
                && matches!(
                    url.host_str(),
                    Some(
                        "release-assets.githubusercontent.com"
                            | "objects.githubusercontent.com"
                            | "github.com"
                    )
                )
            {
                attempt.follow()
            } else {
                attempt.stop()
            }
        }))
        .build()
        .map_err(|_| NETWORK.into())
}

fn latest(client: &Client, preview: bool) -> Result<Option<Release>, String> {
    let path = if preview {
        "releases?per_page=50"
    } else {
        "releases/latest"
    };
    let response = client
        .get(format!("https://api.github.com/repos/{REPO}/{path}"))
        .timeout(Duration::from_secs(15))
        .send()
        .map_err(|_| NETWORK)?;
    if !preview && response.status().as_u16() == 404 {
        return Ok(None);
    }
    if !response.status().is_success() {
        return Err(NETWORK.into());
    }
    let mut bytes = Vec::new();
    response
        .take(4 * 1024 * 1024)
        .read_to_end(&mut bytes)
        .map_err(|_| NETWORK)?;
    let v: Value = serde_json::from_slice(&bytes).map_err(|_| INVALID)?;
    let entries = if preview {
        v.as_array().ok_or(INVALID)?.as_slice()
    } else {
        std::slice::from_ref(&v)
    };
    let installed = Version::parse(env!("CARGO_PKG_VERSION")).map_err(|_| INVALID)?;
    Ok(select(entries, preview, &installed))
}

fn verify(r: &Release, bytes: &[u8]) -> Result<(), String> {
    let hash = Sha256::digest(bytes)
        .iter()
        .map(|b| format!("{b:02x}"))
        .collect::<String>();
    if bytes.len() as u64 != r.size || !bytes.starts_with(b"MZ") || hash != r.digest {
        return Err(INVALID.into());
    }
    Ok(())
}

#[derive(Default)]
struct State {
    party: bool,
    downloading: bool,
    installing: bool,
    generation: u64,
    staged: Option<(Release, Vec<u8>)>,
}
static STATE: Mutex<State> = Mutex::new(State {
    party: false,
    downloading: false,
    installing: false,
    generation: 0,
    staged: None,
});
fn state() -> Result<std::sync::MutexGuard<'static, State>, String> {
    STATE
        .lock()
        .map_err(|_| "Uruchom aplikację ponownie.".to_string())
}

pub fn party_active() -> bool {
    state().map(|s| s.party).unwrap_or(false)
}

#[tauri::command]
pub fn set_party(active: bool) -> Result<(), String> {
    let mut s = state()?;
    if active && s.installing {
        return Err("Trwa uruchamianie instalatora.".into());
    }
    s.party = active;
    if active {
        s.generation += 1;
        s.staged = None
    }
    Ok(())
}

#[tauri::command]
pub async fn check_update(preview: bool) -> Result<Value, String> {
    if state()?.party {
        return Err(BUSY.into());
    }
    tauri::async_runtime::spawn_blocking(move || -> Result<Value,String> {
        let r=latest(&client()?,preview)?;
        Ok(r.map(|r|json!({"version":r.version.to_string(),"preview":r.preview,"size":r.size,"digest":r.digest})).unwrap_or(Value::Null))
    }).await.map_err(|_|NETWORK)?
}

fn fetch(preview: bool, version: String, digest: String, generation: u64) -> Result<(Release, Vec<u8>), String> {
    let client = client()?;
    let r = latest(&client, preview)?.ok_or(INVALID)?;
    if r.version.to_string() != version || r.digest != digest {
        return Err(INVALID.into());
    }
    if state()?.generation != generation { return Err(BUSY.into()); }
    let mut response = client.get(&r.url).send().map_err(|_| NETWORK)?;
    if !response.status().is_success() {
        return Err(NETWORK.into());
    }
    let mut bytes = Vec::with_capacity(r.size as usize);
    let mut chunk = [0u8; 32 * 1024];
    loop {
        if state()?.generation != generation { return Err(BUSY.into()); }
        let n = response.read(&mut chunk).map_err(|_| NETWORK)?;
        if n == 0 { break; }
        if bytes.len() + n > r.size as usize { return Err(INVALID.into()); }
        bytes.extend_from_slice(&chunk[..n]);
    }
    verify(&r, &bytes)?;
    Ok((r, bytes))
}

#[tauri::command]
pub async fn download_update(preview: bool, version: String, digest: String) -> Result<(), String> {
    let generation = {
        let mut s = state()?;
        if s.party || s.downloading || s.installing {
            return Err(BUSY.into());
        }
        s.downloading = true;
        s.staged = None;
        s.generation
    };
    let result =
        tauri::async_runtime::spawn_blocking(move || fetch(preview, version, digest, generation)).await;
    let mut s = state()?;
    s.downloading = false;
    if s.party || s.generation != generation { return Err(BUSY.into()); }
    s.staged = Some(result.map_err(|_| NETWORK)??);
    Ok(())
}

#[tauri::command]
pub fn install_update(
    app: tauri::AppHandle,
    version: String,
    digest: String,
) -> Result<(), String> {
    use std::{
        fs::{self, OpenOptions},
        io::Write,
        os::windows::{ffi::OsStrExt, fs::OpenOptionsExt},
    };
    #[link(name = "shell32")]
    extern "system" {
        fn ShellExecuteW(
            hwnd: isize,
            verb: *const u16,
            file: *const u16,
            params: *const u16,
            dir: *const u16,
            show: i32,
        ) -> isize;
    }
    let mut s = state()?;
    if s.party || s.downloading {
        return Err(BUSY.into());
    }
    let (release, bytes) = s.staged.as_ref().ok_or(INVALID)?;
    if release.version.to_string() != version || release.digest != digest {
        return Err(INVALID.into());
    }
    let io = "Nie można zapisać instalatora. Sprawdź wolne miejsce i dostęp do folderu aplikacji.";
    let dir = app.path().app_cache_dir().map_err(|_| io)?.join("updates");
    fs::create_dir_all(&dir).map_err(|_| io)?;
    let path = dir.join(format!(
        "AutoDJ-Shift-{}-{}-setup.exe",
        version,
        std::process::id()
    ));
    let mut file = OpenOptions::new()
        .create_new(true)
        .write(true)
        .read(true)
        .share_mode(1)
        .open(&path)
        .map_err(|_| io)?;
    file.write_all(bytes).map_err(|_| io)?;
    file.sync_all().map_err(|_| io)?;
    drop(file);
    // Preserve the Internet zone so Windows can apply its usual download checks.
    let mut zone = path.clone().into_os_string();
    zone.push(":Zone.Identifier");
    fs::write(zone, b"[ZoneTransfer]\r\nZoneId=3\r\n").map_err(|_| io)?;
    let lock = OpenOptions::new()
        .read(true)
        .share_mode(1)
        .open(&path)
        .map_err(|_| io)?;
    let mut saved = Vec::new();
    (&lock)
        .take(release.size + 1)
        .read_to_end(&mut saved)
        .map_err(|_| io)?;
    verify(release, &saved)?;
    let wide: Vec<u16> = path.as_os_str().encode_wide().chain([0]).collect();
    let open: Vec<u16> = "open".encode_utf16().chain([0]).collect();
    let null = std::ptr::null();
    let code = unsafe { ShellExecuteW(0, open.as_ptr(), wide.as_ptr(), null, null, 1) };
    drop(lock);
    if code <= 32 {
        let _ = fs::remove_file(path);
        return Err("Instalator nie został uruchomiony. Możesz spróbować ponownie.".into());
    }
    s.staged = None;
    s.installing = true;
    drop(s);
    app.exit(0);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    fn entry(v: &str, preview: bool) -> Value {
        let name = format!("AutoDJ-Shift-{v}-Windows-x64-setup.exe");
        let hash = Sha256::digest(b"MZsample")
            .iter()
            .map(|b| format!("{b:02x}"))
            .collect::<String>();
        json!({"tag_name":format!("v{v}"),"prerelease":preview,"draft":false,"assets":[{
            "name":name,"browser_download_url":format!("https://github.com/{REPO}/releases/download/v{v}/{name}"),
            "size":8,"digest":format!("sha256:{hash}"),"state":"uploaded","uploader":{"login":"github-actions[bot]"}
        }]})
    }
    #[test]
    fn channels_versions_and_integrity() {
        let local = Version::new(0, 8, 0);
        let mut draft = entry("1.0.0", false);
        draft["draft"] = json!(true);
        let entries = [
            entry("0.9.0", false),
            draft,
            entry("0.10.0", true),
            entry("0.8.0", false),
        ];
        let r = select(&entries, true, &local).unwrap();
        assert_eq!(r.version, Version::new(0, 10, 0));
        assert_eq!(
            select(&entries, false, &local).unwrap().version,
            Version::new(0, 9, 0)
        );
        assert!(select(&entries, true, &Version::new(0, 10, 0)).is_none());
        assert!(verify(&r, b"MZsample").is_ok());
        assert!(verify(&r, b"MZtamper").is_err());
        assert!(verify(&r, b"MZ").is_err());
    }
    #[test]
    fn rejects_other_origins_and_missing_digests() {
        for (k, v) in [
            (
                "browser_download_url",
                json!("https://example.net/fake.exe"),
            ),
            ("digest", Value::Null),
            ("size", json!(0)),
            ("uploader", json!({"login":"x"})),
        ] {
            let mut r = entry("0.9.0", true);
            r["assets"][0][k] = v;
            assert!(select(&[r], true, &Version::new(0, 8, 0)).is_none());
        }
    }
    #[test]
    fn session_interlock() {
        set_party(true).unwrap();
        assert!(state().unwrap().party);
        set_party(false).unwrap();
        state().unwrap().downloading = true;
        let old = state().unwrap().generation;
        set_party(true).unwrap();
        assert_ne!(old, state().unwrap().generation);
        set_party(false).unwrap();
        state().unwrap().downloading = false;
        state().unwrap().installing = true;
        assert!(set_party(true).is_err());
        state().unwrap().installing = false;
    }
}
