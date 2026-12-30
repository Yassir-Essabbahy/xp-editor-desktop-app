use serde::Serialize;
use std::process::Command;

#[derive(Serialize)]
struct AppInfo {
  name: &'static str,
  version: &'static str,
  platform: &'static str,
}

#[derive(Serialize)]
struct StoreLicenseResponse {
  is_pro: bool,
  source: &'static str,
  price_display: &'static str,
}

#[derive(Serialize)]
struct PurchaseResponse {
  purchased: bool,
  message: String,
}

#[tauri::command]
fn get_app_info() -> AppInfo {
  AppInfo {
    name: "RetroCut",
    version: env!("CARGO_PKG_VERSION"),
    platform: std::env::consts::OS,
  }
}

/// Checks whether the user owns the RetroCut Pro Microsoft Store Durable Add-On.
/// When packaged in MSIX and signed by Microsoft Partner Center, connect the
/// `windows` crate `Windows::Services::Store::StoreContext::GetDefault()` query here.
#[tauri::command]
fn check_store_license() -> StoreLicenseResponse {
  StoreLicenseResponse {
    is_pro: false,
    source: "default",
    price_display: "$7.99",
  }
}

/// Launches the Microsoft Store in-app purchase sheet for the RetroCut Pro Durable Add-On.
#[tauri::command]
fn purchase_pro_license(addon_id: String) -> PurchaseResponse {
  log::info!("Store purchase requested for add-on: {}", addon_id);
  PurchaseResponse {
    purchased: false,
    message: format!(
      "Store Add-On {} requires a Microsoft Store MSIX package identity.",
      addon_id
    ),
  }
}

/// Reveals a saved video or project file in the native OS file manager.
#[tauri::command]
fn reveal_in_explorer(path: String) -> Result<(), String> {
  #[cfg(target_os = "windows")]
  {
    Command::new("explorer")
      .args(["/select,", &path])
      .spawn()
      .map_err(|e| e.to_string())?;
  }
  #[cfg(target_os = "macos")]
  {
    Command::new("open")
      .args(["-R", &path])
      .spawn()
      .map_err(|e| e.to_string())?;
  }
  #[cfg(target_os = "linux")]
  {
    if let Some(parent) = std::path::Path::new(&path).parent() {
      let _ = Command::new("xdg-open").arg(parent).spawn();
    }
  }
  Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_dialog::init())
    .plugin(tauri_plugin_fs::init())
    .invoke_handler(tauri::generate_handler![
      get_app_info,
      check_store_license,
      purchase_pro_license,
      reveal_in_explorer
    ])
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while building RetroCut application");
}
