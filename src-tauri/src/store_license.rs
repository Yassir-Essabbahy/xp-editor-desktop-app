use serde::Serialize;

pub const PRO_PRODUCT_ID: &str = "RetroCut.Pro.Lifetime";
pub const PRO_STORE_ID: &str = "9MZ9GBKC21MK";

// Common HRESULT values returned by Windows Store / WinRT APIs.
pub const HRESULT_OK: i32 = 0;
pub const HRESULT_CANCELLED: i32 = 0x8007_04C7u32 as i32; // ERROR_CANCELLED
pub const HRESULT_NO_PACKAGE: i32 = 0x8007_3D54u32 as i32; // APPMODEL_ERROR_NO_PACKAGE
pub const HRESULT_NO_APPLICATION: i32 = 0x8007_3D57u32 as i32; // APPMODEL_ERROR_NO_APPLICATION
pub const HRESULT_PACKAGE_NOT_FOUND: i32 = 0x8007_3CF0u32 as i32; // ERROR_PACKAGE_NOT_FOUND
pub const HRESULT_CLASS_NOT_REGISTERED: i32 = 0x8004_0154u32 as i32; // REGDB_E_CLASSNOTREG
pub const HRESULT_STORE_NOT_LICENSED: i32 = 0x803F_6107u32 as i32; // Store catalog/license unavailable
pub const HRESULT_STORE_NO_IDENTITY: i32 = 0x803F_7000u32 as i32; // Store licensing unavailable
pub const HRESULT_NO_INTERNET: i32 = 0x8007_2EE7u32 as i32; // ERROR_INTERNET_NAME_NOT_RESOLVED
pub const HRESULT_CANNOT_CONNECT: i32 = 0x8007_2EFDu32 as i32; // ERROR_INTERNET_CANNOT_CONNECT
pub const HRESULT_TIMEOUT: i32 = 0x8007_2EE2u32 as i32; // ERROR_INTERNET_TIMEOUT
pub const HRESULT_CONN_ABORTED: i32 = 0x8007_2EFEu32 as i32; // ERROR_INTERNET_CONNECTION_ABORTED
pub const HRESULT_NETWORK_UNREACHABLE: i32 = 0x8007_04CFu32 as i32; // ERROR_NETWORK_UNREACHABLE
pub const HRESULT_INET_RESOURCE_NOT_FOUND: i32 = 0x800C_0005u32 as i32; // INET_E_RESOURCE_NOT_FOUND
pub const HRESULT_INET_DOWNLOAD_FAILURE: i32 = 0x800C_0008u32 as i32; // INET_E_DOWNLOAD_FAILURE
pub const HRESULT_INET_CONN_TIMEOUT: i32 = 0x800C_000Eu32 as i32; // INET_E_CONNECTION_TIMEOUT

/// Maximum time to wait for the Store purchase dialog callback before returning a recoverable error.
#[cfg(target_os = "windows")]
const PURCHASE_WAIT_TIMEOUT_SECS: u64 = 180;

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct StoreLicenseResponse {
  pub is_pro: bool,
  /// One of: "active", "not_owned", "unavailable", "offline", "error"
  pub status: &'static str,
  /// One of: "microsoft-store", "unavailable"
  pub source: &'static str,
  pub product_id: &'static str,
  pub store_id: &'static str,
  /// Formatted price supplied directly by the Microsoft Store (None if unavailable).
  pub price_display: Option<String>,
  pub message: Option<String>,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct PurchaseResponse {
  pub purchased: bool,
  /// One of: "succeeded", "already_purchased", "cancelled", "network_error", "server_error", "unavailable", "error"
  pub status: &'static str,
  /// One of: "microsoft-store", "unavailable"
  pub source: &'static str,
  pub product_id: &'static str,
  pub store_id: &'static str,
  pub price_display: Option<String>,
  pub message: String,
}

impl StoreLicenseResponse {
  pub fn unavailable(message: impl Into<String>) -> Self {
    Self {
      is_pro: false,
      status: "unavailable",
      source: "unavailable",
      product_id: PRO_PRODUCT_ID,
      store_id: PRO_STORE_ID,
      price_display: None,
      message: Some(message.into()),
    }
  }
}

impl PurchaseResponse {
  pub fn unavailable(message: impl Into<String>) -> Self {
    Self {
      purchased: false,
      status: "unavailable",
      source: "unavailable",
      product_id: PRO_PRODUCT_ID,
      store_id: PRO_STORE_ID,
      price_display: None,
      message: message.into(),
    }
  }
}

/// Pure helper: checks whether a Store license map entry corresponds to RetroCut Pro.
/// Handles exact Store IDs, Store IDs with SKU suffixes (e.g. `9MZ9GBKC21MK/0010`),
/// and Partner Center offer tokens (`RetroCut.Pro.Lifetime`).
pub fn matches_pro_addon(map_key: &str, sku_store_id: &str, offer_token: &str) -> bool {
  let store_id_lc = PRO_STORE_ID.to_ascii_lowercase();
  let product_id_lc = PRO_PRODUCT_ID.to_ascii_lowercase();

  let matches_store = |val: &str| {
    let v = val.trim().to_ascii_lowercase();
    v == store_id_lc || v.starts_with(&format!("{store_id_lc}/"))
  };
  let matches_product = |val: &str| val.trim().eq_ignore_ascii_case(&product_id_lc);

  matches_store(map_key)
    || matches_store(sku_store_id)
    || matches_product(map_key)
    || matches_product(offer_token)
}

/// Pure helper: validates that a purchase request targets our configured Pro durable add-on.
pub fn is_valid_pro_addon_request(addon_id: &str) -> bool {
  let trimmed = addon_id.trim();
  trimmed.is_empty()
    || trimmed.eq_ignore_ascii_case(PRO_STORE_ID)
    || trimmed.eq_ignore_ascii_case(PRO_PRODUCT_ID)
}

/// Pure helper: maps Store / WinRT HRESULT codes into license status categories.
pub fn classify_license_hresult(code: i32) -> &'static str {
  match code {
    HRESULT_NO_PACKAGE
    | HRESULT_NO_APPLICATION
    | HRESULT_PACKAGE_NOT_FOUND
    | HRESULT_CLASS_NOT_REGISTERED
    | HRESULT_STORE_NOT_LICENSED
    | HRESULT_STORE_NO_IDENTITY => "unavailable",
    HRESULT_NO_INTERNET
    | HRESULT_CANNOT_CONNECT
    | HRESULT_TIMEOUT
    | HRESULT_CONN_ABORTED
    | HRESULT_NETWORK_UNREACHABLE
    | HRESULT_INET_RESOURCE_NOT_FOUND
    | HRESULT_INET_DOWNLOAD_FAILURE
    | HRESULT_INET_CONN_TIMEOUT => "offline",
    _ => "error",
  }
}

/// Pure helper: builds an honest user-facing warning when pricing lookup fails for an unowned add-on.
pub fn missing_price_message(is_pro: bool, price_display: &Option<String>) -> Option<String> {
  if !is_pro && price_display.is_none() {
    Some(
      "Pricing is currently unavailable from Microsoft Store. The add-on may be unpublished or your device may be offline."
        .to_string(),
    )
  } else {
    None
  }
}

/// Pure helper: maps raw `StorePurchaseStatus` discriminant + `ExtendedError` HRESULT
/// into `(purchased, status, user_message)`.
/// Discriminants match `Windows.Services.Store.StorePurchaseStatus`:
/// 0 = Succeeded, 1 = AlreadyPurchased, 2 = NotPurchased, 3 = NetworkError, 4 = ServerError.
pub fn map_purchase_status(raw_status: i32, extended_error: i32) -> (bool, &'static str, String) {
  match raw_status {
    0 => (true, "succeeded", "RetroCut Pro unlocked.".to_string()),
    1 => (
      true,
      "already_purchased",
      "RetroCut Pro is already owned on this Microsoft account.".to_string(),
    ),
    2 => {
      if extended_error == HRESULT_OK || extended_error == HRESULT_CANCELLED {
        (false, "cancelled", "Purchase was cancelled.".to_string())
      } else if classify_license_hresult(extended_error) == "unavailable" {
        (
          false,
          "unavailable",
          "Microsoft Store purchases require the packaged Store app with a valid product catalog entry.".to_string(),
        )
      } else if classify_license_hresult(extended_error) == "offline" {
        (
          false,
          "network_error",
          "Unable to reach Microsoft Store. Check your internet connection and try again."
            .to_string(),
        )
      } else {
        (
          false,
          "error",
          format!("Purchase was not completed (0x{:08X}).", extended_error as u32),
        )
      }
    }
    3 => (
      false,
      "network_error",
      "Unable to reach Microsoft Store. Check your internet connection and try again.".to_string(),
    ),
    4 => (
      false,
      "server_error",
      "Microsoft Store returned a server error. Please try again later.".to_string(),
    ),
    _ => (
      false,
      "error",
      format!("Unexpected Store purchase status ({raw_status})."),
    ),
  }
}

/// Cleans a Store-supplied formatted price string (never returns empty/whitespace).
pub fn normalize_store_price(raw: Option<&str>) -> Option<String> {
  let trimmed = raw?.trim();
  if trimmed.is_empty() {
    None
  } else {
    Some(trimmed.to_string())
  }
}

#[cfg(target_os = "windows")]
mod win_store {
  use super::*;
  use std::ffi::c_void;
  use std::sync::{mpsc, Arc, Mutex};
  use tauri::Manager;
  use windows::core::{Interface, HSTRING};
  use windows::Services::Store::StoreContext;
  use windows::Win32::Foundation::HWND;
  use windows::Win32::UI::Shell::IInitializeWithWindow;
  use windows_collections::IIterable;
  use windows_future::{AsyncOperationCompletedHandler, AsyncStatus};

  fn fetch_formatted_price(context: &StoreContext) -> Option<String> {
    let product_kinds = IIterable::from(vec![HSTRING::from("Durable")]);
    let store_ids = IIterable::from(vec![HSTRING::from(PRO_STORE_ID)]);
    let op = context.GetStoreProductsAsync(&product_kinds, &store_ids).ok()?;
    let result = op.join().ok()?;
    if result.ExtendedError().ok()?.0 != HRESULT_OK {
      return None;
    }
    let products = result.Products().ok()?;
    let key = HSTRING::from(PRO_STORE_ID);
    if !products.HasKey(&key).ok()? {
      return None;
    }
    let product = products.Lookup(&key).ok()?;
    let price = product.Price().ok()?.FormattedPrice().ok()?;
    normalize_store_price(Some(&price.to_string_lossy()))
  }

  fn init_context_with_hwnd(context: &StoreContext, hwnd_addr: usize) -> windows::core::Result<()> {
    let init = context.cast::<IInitializeWithWindow>()?;
    unsafe { init.Initialize(HWND(hwnd_addr as *mut c_void)) }
  }

  fn check_entitlement_blocking(hwnd_addr: Option<usize>) -> StoreLicenseResponse {
    let context = match StoreContext::GetDefault() {
      Ok(ctx) => ctx,
      Err(err) => {
        let code = err.code().0;
        let status = classify_license_hresult(code);
        let msg = if status == "unavailable" {
          "Microsoft Store is unavailable outside the packaged Store app.".to_string()
        } else if status == "offline" {
          "Offline: could not reach Microsoft Store to verify your license.".to_string()
        } else {
          format!("Could not initialize Microsoft Store context (0x{:08X}).", code as u32)
        };
        return StoreLicenseResponse {
          is_pro: false,
          status,
          source: if status == "unavailable" { "unavailable" } else { "microsoft-store" },
          product_id: PRO_PRODUCT_ID,
          store_id: PRO_STORE_ID,
          price_display: None,
          message: Some(msg),
        };
      }
    };

    if let Some(addr) = hwnd_addr {
      if let Err(err) = init_context_with_hwnd(&context, addr) {
        return StoreLicenseResponse {
          is_pro: false,
          status: "error",
          source: "microsoft-store",
          product_id: PRO_PRODUCT_ID,
          store_id: PRO_STORE_ID,
          price_display: None,
          message: Some(format!(
            "Failed to attach Microsoft Store context to window (0x{:08X}).",
            err.code().0 as u32
          )),
        };
      }
    }

    let license = match context.GetAppLicenseAsync().and_then(|op| op.join()) {
      Ok(lic) => lic,
      Err(err) => {
        let code = err.code().0;
        let status = classify_license_hresult(code);
        let msg = if status == "unavailable" {
          "Microsoft Store license check requires a packaged Store app identity.".to_string()
        } else if status == "offline" {
          "Offline: could not verify Microsoft Store license.".to_string()
        } else {
          format!("Microsoft Store license check failed (0x{:08X}).", code as u32)
        };
        return StoreLicenseResponse {
          is_pro: false,
          status,
          source: if status == "unavailable" { "unavailable" } else { "microsoft-store" },
          product_id: PRO_PRODUCT_ID,
          store_id: PRO_STORE_ID,
          price_display: None,
          message: Some(msg),
        };
      }
    };

    let mut is_pro = false;
    if let Ok(addons) = license.AddOnLicenses() {
      for entry in addons {
        let key = entry.Key().map(|s| s.to_string_lossy()).unwrap_or_default();
        if let Ok(val) = entry.Value() {
          let active = val.IsActive().unwrap_or(false);
          let sku_id = val.SkuStoreId().map(|s| s.to_string_lossy()).unwrap_or_default();
          let token = val.InAppOfferToken().map(|s| s.to_string_lossy()).unwrap_or_default();
          if active && matches_pro_addon(&key, &sku_id, &token) {
            is_pro = true;
            break;
          }
        }
      }
    }

    let price_display = fetch_formatted_price(&context);
    let message = missing_price_message(is_pro, &price_display);

    StoreLicenseResponse {
      is_pro,
      status: if is_pro { "active" } else { "not_owned" },
      source: "microsoft-store",
      product_id: PRO_PRODUCT_ID,
      store_id: PRO_STORE_ID,
      price_display,
      message,
    }
  }

  pub async fn check_store_license(app: tauri::AppHandle) -> StoreLicenseResponse {
    let hwnd_addr = app
      .get_webview_window("main")
      .and_then(|w| w.hwnd().ok())
      .map(|h| h.0 as usize);

    tauri::async_runtime::spawn_blocking(move || check_entitlement_blocking(hwnd_addr))
      .await
      .unwrap_or_else(|e| StoreLicenseResponse {
        is_pro: false,
        status: "error",
        source: "microsoft-store",
        product_id: PRO_PRODUCT_ID,
        store_id: PRO_STORE_ID,
        price_display: None,
        message: Some(format!("License check task failed: {e}")),
      })
  }

  pub async fn purchase_pro_license(app: tauri::AppHandle, addon_id: String) -> PurchaseResponse {
    if !is_valid_pro_addon_request(&addon_id) {
      return PurchaseResponse {
        purchased: false,
        status: "error",
        source: "microsoft-store",
        product_id: PRO_PRODUCT_ID,
        store_id: PRO_STORE_ID,
        price_display: None,
        message: "Unknown Store add-on identifier.".to_string(),
      };
    }

    let Some(window) = app.get_webview_window("main") else {
      return PurchaseResponse::unavailable("Main application window was not found.");
    };

    // Convert raw pointer to usize so it is Send across run_on_main_thread.
    let hwnd_addr = match window.hwnd() {
      Ok(h) => h.0 as usize,
      Err(err) => {
        return PurchaseResponse::unavailable(format!("Could not access window handle: {err}"));
      }
    };

    let (tx, rx) = mpsc::channel::<PurchaseResponse>();
    let tx_slot = Arc::new(Mutex::new(Some(tx)));

    fn send_once(slot: &Arc<Mutex<Option<mpsc::Sender<PurchaseResponse>>>>, resp: PurchaseResponse) {
      if let Ok(mut guard) = slot.lock() {
        if let Some(sender) = guard.take() {
          let _ = sender.send(resp);
        }
      }
    }

    // StoreContext::RequestPurchaseAsync MUST be called on the UI thread with an initialized HWND.
    // Use SetCompleted instead of blocking `.join()` so the UI message pump keeps running.
    let tx_main = Arc::clone(&tx_slot);
    let dispatch_res = app.run_on_main_thread(move || {
      let context = match StoreContext::GetDefault() {
        Ok(ctx) => ctx,
        Err(err) => {
          let code = err.code().0;
          let status = classify_license_hresult(code);
          send_once(
            &tx_main,
            PurchaseResponse {
              purchased: false,
              status: if status == "offline" { "network_error" } else { status },
              source: if status == "unavailable" { "unavailable" } else { "microsoft-store" },
              product_id: PRO_PRODUCT_ID,
              store_id: PRO_STORE_ID,
              price_display: None,
              message: if status == "unavailable" {
                "Microsoft Store purchases require the packaged Store app.".to_string()
              } else {
                format!("Could not initialize Microsoft Store context (0x{:08X}).", code as u32)
              },
            },
          );
          return;
        }
      };

      if let Err(err) = init_context_with_hwnd(&context, hwnd_addr) {
        send_once(
          &tx_main,
          PurchaseResponse {
            purchased: false,
            status: "error",
            source: "microsoft-store",
            product_id: PRO_PRODUCT_ID,
            store_id: PRO_STORE_ID,
            price_display: None,
            message: format!(
              "Failed to attach Microsoft Store dialog to window (0x{:08X}).",
              err.code().0 as u32
            ),
          },
        );
        return;
      }

      let op = match context.RequestPurchaseAsync(&HSTRING::from(PRO_STORE_ID)) {
        Ok(op) => op,
        Err(err) => {
          let code = err.code().0;
          let status = classify_license_hresult(code);
          send_once(
            &tx_main,
            PurchaseResponse {
              purchased: false,
              status: if status == "offline" { "network_error" } else { status },
              source: if status == "unavailable" { "unavailable" } else { "microsoft-store" },
              product_id: PRO_PRODUCT_ID,
              store_id: PRO_STORE_ID,
              price_display: None,
              message: if status == "unavailable" {
                "Microsoft Store purchases require the packaged Store app.".to_string()
              } else if status == "offline" {
                "Unable to reach Microsoft Store. Check your internet connection and try again."
                  .to_string()
              } else {
                format!("Could not start Microsoft Store purchase (0x{:08X}).", code as u32)
              },
            },
          );
          return;
        }
      };

      let tx_done = Arc::clone(&tx_main);
      let handler = AsyncOperationCompletedHandler::new(move |async_info, async_status| {
        if async_status != AsyncStatus::Completed {
          let (status, message) = if async_status == AsyncStatus::Canceled {
            ("cancelled", "Purchase was cancelled.".to_string())
          } else {
            ("error", "Microsoft Store purchase did not complete.".to_string())
          };
          send_once(
            &tx_done,
            PurchaseResponse {
              purchased: false,
              status,
              source: "microsoft-store",
              product_id: PRO_PRODUCT_ID,
              store_id: PRO_STORE_ID,
              price_display: None,
              message,
            },
          );
          return Ok(());
        }

        let response = match async_info.as_ref().and_then(|o| o.GetResults().ok()) {
          Some(res) => {
            let raw_status = res.Status().map(|s| s.0).unwrap_or(-1);
            let ext_err = res.ExtendedError().map(|h| h.0).unwrap_or(HRESULT_OK);
            let (purchased, status, message) = map_purchase_status(raw_status, ext_err);
            PurchaseResponse {
              purchased,
              status,
              source: "microsoft-store",
              product_id: PRO_PRODUCT_ID,
              store_id: PRO_STORE_ID,
              price_display: None,
              message,
            }
          }
          None => PurchaseResponse {
            purchased: false,
            status: "error",
            source: "microsoft-store",
            product_id: PRO_PRODUCT_ID,
            store_id: PRO_STORE_ID,
            price_display: None,
            message: "Could not read Microsoft Store purchase result.".to_string(),
          },
        };
        send_once(&tx_done, response);
        Ok(())
      });

      if let Err(err) = op.SetCompleted(&handler) {
        send_once(
          &tx_main,
          PurchaseResponse {
            purchased: false,
            status: "error",
            source: "microsoft-store",
            product_id: PRO_PRODUCT_ID,
            store_id: PRO_STORE_ID,
            price_display: None,
            message: format!(
              "Failed to observe Microsoft Store purchase result (0x{:08X}).",
              err.code().0 as u32
            ),
          },
        );
      }
    });

    if let Err(err) = dispatch_res {
      return PurchaseResponse {
        purchased: false,
        status: "error",
        source: "microsoft-store",
        product_id: PRO_PRODUCT_ID,
        store_id: PRO_STORE_ID,
        price_display: None,
        message: format!("Failed to dispatch purchase to UI thread: {err}"),
      };
    }

    tauri::async_runtime::spawn_blocking(move || {
      match rx.recv_timeout(std::time::Duration::from_secs(PURCHASE_WAIT_TIMEOUT_SECS)) {
        Ok(resp) => resp,
        Err(mpsc::RecvTimeoutError::Timeout) => PurchaseResponse {
          purchased: false,
          status: "error",
          source: "microsoft-store",
          product_id: PRO_PRODUCT_ID,
          store_id: PRO_STORE_ID,
          price_display: None,
          message: "Microsoft Store purchase timed out. Use Refresh to check your license."
            .to_string(),
        },
        Err(mpsc::RecvTimeoutError::Disconnected) => PurchaseResponse {
          purchased: false,
          status: "error",
          source: "microsoft-store",
          product_id: PRO_PRODUCT_ID,
          store_id: PRO_STORE_ID,
          price_display: None,
          message: "Microsoft Store purchase channel closed unexpectedly.".to_string(),
        },
      }
    })
    .await
    .unwrap_or_else(|e| PurchaseResponse {
      purchased: false,
      status: "error",
      source: "microsoft-store",
      product_id: PRO_PRODUCT_ID,
      store_id: PRO_STORE_ID,
      price_display: None,
      message: format!("Purchase task failed: {e}"),
    })
  }
}

#[cfg(not(target_os = "windows"))]
mod win_store {
  use super::*;

  pub async fn check_store_license(_app: tauri::AppHandle) -> StoreLicenseResponse {
    StoreLicenseResponse::unavailable("Microsoft Store licensing is only available on Windows.")
  }

  pub async fn purchase_pro_license(_app: tauri::AppHandle, _addon_id: String) -> PurchaseResponse {
    PurchaseResponse::unavailable("Microsoft Store purchases are only available on Windows.")
  }
}

pub use win_store::{check_store_license, purchase_pro_license};

#[cfg(test)]
mod tests {
  use super::*;

  #[test]
  fn matches_store_id_and_sku_suffix_and_offer_token() {
    assert!(matches_pro_addon("9MZ9GBKC21MK", "", ""));
    assert!(matches_pro_addon("9mz9gbkc21mk/0010", "", ""));
    assert!(matches_pro_addon("other", "9MZ9GBKC21MK/0010", ""));
    assert!(matches_pro_addon("other", "", "RetroCut.Pro.Lifetime"));
    assert!(matches_pro_addon("retrocut.pro.lifetime", "", ""));
    assert!(!matches_pro_addon("OTHER123", "9NOTHER", "RetroCut.Other"));
  }

  #[test]
  fn maps_purchase_outcomes_without_fake_grants() {
    let (ok, st, _) = map_purchase_status(0, HRESULT_OK);
    assert!(ok && st == "succeeded");

    let (ok, st, _) = map_purchase_status(1, HRESULT_OK);
    assert!(ok && st == "already_purchased");

    let (ok, st, _) = map_purchase_status(2, HRESULT_OK);
    assert!(!ok && st == "cancelled");

    let (ok, st, _) = map_purchase_status(2, HRESULT_CANCELLED);
    assert!(!ok && st == "cancelled");

    let (ok, st, _) = map_purchase_status(2, HRESULT_NO_PACKAGE);
    assert!(!ok && st == "unavailable");

    let (ok, st, _) = map_purchase_status(2, HRESULT_NO_INTERNET);
    assert!(!ok && st == "network_error");

    let (ok, st, _) = map_purchase_status(3, HRESULT_OK);
    assert!(!ok && st == "network_error");

    let (ok, st, _) = map_purchase_status(4, HRESULT_OK);
    assert!(!ok && st == "server_error");

    let (ok, st, _) = map_purchase_status(99, HRESULT_OK);
    assert!(!ok && st == "error");
  }

  #[test]
  fn normalizes_store_prices() {
    assert_eq!(normalize_store_price(None), None);
    assert_eq!(normalize_store_price(Some("   ")), None);
    assert_eq!(normalize_store_price(Some(" $4.99 ")), Some("$4.99".to_string()));
  }

  #[test]
  fn classifies_unpackaged_and_network_hresults_and_missing_price_warning() {
    assert_eq!(classify_license_hresult(HRESULT_NO_PACKAGE), "unavailable");
    assert_eq!(classify_license_hresult(HRESULT_NO_APPLICATION), "unavailable");
    assert_eq!(classify_license_hresult(HRESULT_STORE_NOT_LICENSED), "unavailable");
    assert_eq!(classify_license_hresult(HRESULT_STORE_NO_IDENTITY), "unavailable");
    assert_eq!(classify_license_hresult(HRESULT_CLASS_NOT_REGISTERED), "unavailable");
    assert_eq!(classify_license_hresult(HRESULT_CONN_ABORTED), "offline");
    assert_eq!(classify_license_hresult(HRESULT_INET_CONN_TIMEOUT), "offline");
    assert_eq!(classify_license_hresult(-1), "error");

    let (ok, st, _) = map_purchase_status(2, HRESULT_STORE_NOT_LICENSED);
    assert!(!ok && st == "unavailable");

    assert!(missing_price_message(false, &None).is_some());
    assert!(missing_price_message(false, &Some("$4.99".to_string())).is_none());
    assert!(missing_price_message(true, &None).is_none());
  }
}
