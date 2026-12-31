/**
 * RetroCut Licensing & Monetization Manager
 *
 * Model: Free base app + optional one-time lifetime "RetroCut Pro" Durable Add-On
 * via Microsoft Store (NOT a subscription).
 *
 * Partner Center durable add-on:
 * - Product ID (In-App Offer Token): RetroCut.Pro.Lifetime
 * - Store ID: 9MZ9GBKC21MK
 *
 * Pricing is always supplied dynamically by the Microsoft Store (no hardcoded price).
 * Entitlements are never faked or granted on cancellation, offline, unavailable, or errors.
 */

export type LicenseTier = 'free' | 'pro';

export type LicenseStatus =
  | 'checking'
  | 'active'
  | 'not_owned'
  | 'unavailable'
  | 'offline'
  | 'error';

export type PurchaseStatus =
  | 'succeeded'
  | 'already_purchased'
  | 'cancelled'
  | 'network_error'
  | 'server_error'
  | 'unavailable'
  | 'error';

export interface LicenseState {
  tier: LicenseTier;
  status: LicenseStatus;
  source: 'default' | 'microsoft-store' | 'unavailable';
  productId: string;
  storeId: string;
  /** Formatted price supplied directly by Microsoft Store, or null if unavailable. */
  priceDisplay: string | null;
  message?: string | null;
}

export interface PurchaseOutcome {
  success: boolean;
  status: PurchaseStatus;
  state: LicenseState;
  message: string;
}

export interface StoreLicenseResponse {
  is_pro: boolean;
  status: string;
  source: string;
  product_id?: string;
  store_id?: string;
  price_display?: string | null;
  message?: string | null;
}

export interface StorePurchaseResponse {
  purchased: boolean;
  status: string;
  source: string;
  product_id?: string;
  store_id?: string;
  price_display?: string | null;
  message: string;
}

export interface LicenseBridge {
  isTauri: boolean;
  checkStoreLicense: () => Promise<StoreLicenseResponse>;
  purchaseProLicense: (addonId: string) => Promise<StorePurchaseResponse>;
}

export const RETROCUT_PRO_PRODUCT_ID = 'RetroCut.Pro.Lifetime';
export const RETROCUT_PRO_STORE_ID = '9MZ9GBKC21MK';
export const RETROCUT_PRO_ADDON_ID = RETROCUT_PRO_STORE_ID;

export const PRO_FEATURES = [
  {
    id: 'export-4k-60',
    title: '4K & 60 FPS Export',
    description: '2160p and 60 FPS MP4.',
  },
  {
    id: 'no-badge',
    title: 'No Watermark',
    description: 'Clean exports.',
  },
  {
    id: 'crt-fx',
    title: 'CRT & VHS Post-FX',
    description: 'Scanlines, vignette, chroma fringe.',
  },
  {
    id: 'all-themes',
    title: 'All 4 Themes & 8 Wallpapers',
    description: 'Unlock every retro theme and backdrop.',
  },
  {
    id: 'unlimited-tracks',
    title: 'Unlimited Tracks',
    description: 'Add as many tracks as needed.',
  },
];

const VALID_LICENSE_STATUSES = new Set<LicenseStatus>([
  'checking',
  'active',
  'not_owned',
  'unavailable',
  'offline',
  'error',
]);

const VALID_PURCHASE_STATUSES = new Set<PurchaseStatus>([
  'succeeded',
  'already_purchased',
  'cancelled',
  'network_error',
  'server_error',
  'unavailable',
  'error',
]);

function normalizePrice(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeLicenseStatus(raw: string | undefined, isPro: boolean): LicenseStatus {
  if (raw && VALID_LICENSE_STATUSES.has(raw as LicenseStatus)) {
    return raw as LicenseStatus;
  }
  return isPro ? 'active' : 'error';
}

function normalizePurchaseStatus(raw: string | undefined, purchased: boolean): PurchaseStatus {
  if (raw && VALID_PURCHASE_STATUSES.has(raw as PurchaseStatus)) {
    return raw as PurchaseStatus;
  }
  return purchased ? 'succeeded' : 'error';
}

export function createFreeLicenseState(
  status: LicenseStatus = 'checking',
  source: LicenseState['source'] = 'default',
  priceDisplay: string | null = null,
  message: string | null = null
): LicenseState {
  return {
    tier: 'free',
    status,
    source,
    productId: RETROCUT_PRO_PRODUCT_ID,
    storeId: RETROCUT_PRO_STORE_ID,
    priceDisplay,
    message,
  };
}

function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && ('__TAURI_INTERNALS__' in window || '__TAURI__' in window);
}

function getDefaultBridge(): LicenseBridge {
  return {
    isTauri: isTauriRuntime(),
    checkStoreLicense: async () => {
      const { invoke } = await import('@tauri-apps/api/core');
      return await invoke<StoreLicenseResponse>('check_store_license');
    },
    purchaseProLicense: async (addonId: string) => {
      const { invoke } = await import('@tauri-apps/api/core');
      return await invoke<StorePurchaseResponse>('purchase_pro_license', { addonId });
    },
  };
}

export async function loadLicenseState(bridge?: LicenseBridge): Promise<LicenseState> {
  const activeBridge = bridge ?? getDefaultBridge();

  if (!activeBridge.isTauri) {
    return createFreeLicenseState(
      'unavailable',
      'unavailable',
      null,
      'Microsoft Store licensing requires the packaged Windows Store app.'
    );
  }

  try {
    const res = await activeBridge.checkStoreLicense();
    const priceDisplay = normalizePrice(res?.price_display);
    const verifiedPro =
      res?.is_pro === true &&
      res?.source === 'microsoft-store' &&
      res?.status === 'active';

    if (verifiedPro) {
      return {
        tier: 'pro',
        status: 'active',
        source: 'microsoft-store',
        productId: RETROCUT_PRO_PRODUCT_ID,
        storeId: RETROCUT_PRO_STORE_ID,
        priceDisplay,
        message: res?.message ?? null,
      };
    }

    const status = normalizeLicenseStatus(res?.status, false);
    return createFreeLicenseState(
      status === 'active' ? 'error' : status,
      res?.source === 'microsoft-store' ? 'microsoft-store' : 'unavailable',
      priceDisplay,
      res?.message ?? null
    );
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Unable to check Microsoft Store license.';
    return createFreeLicenseState('error', 'unavailable', null, detail);
  }
}

export async function purchaseProUpgrade(
  currentState?: LicenseState,
  bridge?: LicenseBridge
): Promise<PurchaseOutcome> {
  const activeBridge = bridge ?? getDefaultBridge();
  const basePrice = currentState?.priceDisplay ?? null;

  if (!activeBridge.isTauri) {
    const msg = 'Microsoft Store purchases require the packaged Windows Store app.';
    return {
      success: false,
      status: 'unavailable',
      state: createFreeLicenseState('unavailable', 'unavailable', null, msg),
      message: msg,
    };
  }

  try {
    const res = await activeBridge.purchaseProLicense(RETROCUT_PRO_STORE_ID);
    const status = normalizePurchaseStatus(res?.status, res?.purchased === true);
    const priceDisplay = normalizePrice(res?.price_display) ?? basePrice;
    const isVerifiedGrant =
      res?.purchased === true &&
      res?.source === 'microsoft-store' &&
      (status === 'succeeded' || status === 'already_purchased');

    if (isVerifiedGrant) {
      // Confirm live entitlement with the Store right after purchase.
      const refreshed = await loadLicenseState(activeBridge);
      if (refreshed.tier === 'pro') {
        return {
          success: true,
          status,
          state: { ...refreshed, priceDisplay: refreshed.priceDisplay ?? priceDisplay },
          message: res.message || 'RetroCut Pro unlocked.',
        };
      }

      // If Store returned Succeeded/AlreadyPurchased but license propagation is lagging,
      // grant Pro from the verified Store purchase response itself.
      if (refreshed.status === 'not_owned' || refreshed.status === 'offline' || refreshed.status === 'error') {
        return {
          success: true,
          status,
          state: {
            tier: 'pro',
            status: 'active',
            source: 'microsoft-store',
            productId: RETROCUT_PRO_PRODUCT_ID,
            storeId: RETROCUT_PRO_STORE_ID,
            priceDisplay: refreshed.priceDisplay ?? priceDisplay,
            message: res.message || 'RetroCut Pro unlocked.',
          },
          message: res.message || 'RetroCut Pro unlocked.',
        };
      }
    }

    // Never grant Pro on cancellation, network error, server error, unavailable, or error.
    const nextLicenseStatus: LicenseStatus =
      status === 'network_error'
        ? 'offline'
        : status === 'unavailable'
        ? 'unavailable'
        : status === 'cancelled'
        ? currentState?.status === 'active'
          ? 'active'
          : 'not_owned'
        : 'error';

    const message =
      res?.message ||
      (status === 'cancelled'
        ? 'Purchase was cancelled.'
        : status === 'network_error'
        ? 'Unable to reach Microsoft Store. Check your connection and try again.'
        : status === 'server_error'
        ? 'Microsoft Store returned a server error. Please try again later.'
        : status === 'unavailable'
        ? 'Microsoft Store purchases are unavailable in this build.'
        : 'Purchase could not be completed.');

    const state: LicenseState =
      currentState?.tier === 'pro' && currentState.source === 'microsoft-store'
        ? { ...currentState, message }
        : createFreeLicenseState(
            nextLicenseStatus,
            res?.source === 'microsoft-store' ? 'microsoft-store' : 'unavailable',
            priceDisplay,
            message
          );

    return {
      success: false,
      status,
      state,
      message,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Purchase could not be completed.';
    const state =
      currentState?.tier === 'pro' && currentState.source === 'microsoft-store'
        ? { ...currentState, message }
        : createFreeLicenseState('error', 'unavailable', basePrice, message);
    return {
      success: false,
      status: 'error',
      state,
      message,
    };
  }
}
