use discord_rich_presence::{activity, DiscordIpc, DiscordIpcClient};
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{Manager, WindowEvent};
use tauri_plugin_updater::UpdaterExt;

const DISCORD_APP_ID: &str = "1586616675028172822";

struct DiscordState {
    client: Mutex<Option<DiscordIpcClient>>,
    start_ts: i64,
}

fn unix_now_secs() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0)
}

fn push_activity(ds: &DiscordState, details: &str, status: &str, image_key: &str) {
    let Ok(mut guard) = ds.client.lock() else {
        return;
    };
    if guard.is_none() {
        if let Ok(mut c) = DiscordIpcClient::new(DISCORD_APP_ID) {
            if c.connect().is_ok() {
                *guard = Some(c);
            }
        }
    }
    let Some(client) = guard.as_mut() else {
        return;
    };
    let key = if image_key.is_empty() { "logo" } else { image_key };
    let act = activity::Activity::new()
        .details(details)
        .state(status)
        .assets(
            activity::Assets::new()
                .large_image(key)
                .large_text("Stick Strike"),
        )
        .timestamps(activity::Timestamps::new().start(ds.start_ts));
    if client.set_activity(act).is_err() {
        let _ = client.close();
        *guard = None;
    }
}

#[tauri::command]
fn set_cursor_confined(window: tauri::Window, confined: bool) -> Result<(), String> {
    window.set_cursor_grab(confined).map_err(|e| e.to_string())
}

#[tauri::command]
fn set_fullscreen(window: tauri::Window, fullscreen: bool) -> Result<(), String> {
    window.set_fullscreen(fullscreen).map_err(|e| e.to_string())
}

#[tauri::command]
fn is_fullscreen(window: tauri::Window) -> Result<bool, String> {
    window.is_fullscreen().map_err(|e| e.to_string())
}

#[tauri::command]
fn set_discord_presence(
    state: tauri::State<'_, DiscordState>,
    details: String,
    status: String,
    image_key: Option<String>,
) {
    push_activity(&state, &details, &status, image_key.as_deref().unwrap_or("logo"));
}

#[tauri::command]
async fn check_for_update(app: tauri::AppHandle) -> Result<Option<String>, String> {
    let updater = app.updater().map_err(|e| e.to_string())?;
    let update = updater.check().await.map_err(|e| e.to_string())?;
    Ok(update.map(|u| u.version))
}

#[tauri::command]
async fn install_update(app: tauri::AppHandle) -> Result<(), String> {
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

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let ds = DiscordState {
        client: Mutex::new(None),
        start_ts: unix_now_secs(),
    };
    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(ds)
        .setup(|app| {
            if let Some(win) = app.get_webview_window("main") {
                let _ = win.set_fullscreen(true);
                let _ = win.set_cursor_grab(true);
            }
            let handle = app.handle().clone();
            std::thread::spawn(move || {
                let ds = handle.state::<DiscordState>();
                push_activity(&ds, "In Main Menu", "Stick Strike", "logo");
            });
            Ok(())
        })
        .on_window_event(|window, event| match event {
            WindowEvent::Focused(true) => {
                let _ = window.set_cursor_grab(true);
            }
            WindowEvent::Focused(false) => {
                let _ = window.set_cursor_grab(false);
            }
            _ => {}
        })
        .invoke_handler(tauri::generate_handler![
            set_cursor_confined,
            set_fullscreen,
            is_fullscreen,
            set_discord_presence,
            check_for_update,
            install_update
        ])
        .run(tauri::generate_context!())
        .expect("error while running Stick Strike");
}
