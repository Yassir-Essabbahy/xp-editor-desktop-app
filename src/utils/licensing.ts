/**
 * RetroCut Licensing & Monetization Manager
 *
 * Strategy for first Microsoft Store app with low initial marketing:
 * - FREE download on Microsoft Store (maximizes organic discovery & reviews)
 * - Generous Free tier: full editor, 720p & 1080p @ 30fps MP4/WebM/GIF export,
 *   all core retro elements, Byte mascot, 4 HD wallpapers, Classic Blue theme.
 * - One-time "RetroCut Pro" Lifetime Upgrade ($3 USD via Microsoft Store
 *   Durable Add-On):
 *   - 4K UHD & 60 FPS export
 *   - Clean export without subtle corner "Made with RetroCut" badge
 *   - Pro Retro FX: CRT / Scanline / Chromatic Aberration filter & Error Cascade
 *   - All 4 OS Color Themes (Olive, Silver, Classic 2000) + all 8 HD wallpapers
 *   - Unlimited custom timeline tracks
 */

export type LicenseTier = 'free' | 'pro';

export interface LicenseState {
  tier: LicenseTier;
  source: 'default' | 'microsoft-store' | 'local-preview';
  productId: string;
  priceDisplay: string;
}

export const RETROCUT_PRO_ADDON_ID = '9NRETROCUTPRO01'; // Replace with real Partner Center Durable Add-On Store ID
const STORAGE_KEY = 'retrocut_license_state_v1';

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

function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && ('__TAURI_INTERNALS__' in window || '__TAURI__' in window);
}

export async function loadLicenseState(): Promise<LicenseState> {
  // 1. Check Tauri / Microsoft Store runtime first
  if (isTauriRuntime()) {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const res = await invoke<{ is_pro: boolean; source: string; price_display?: string }>('check_store_license');
      if (res && res.is_pro) {
        return {
          tier: 'pro',
          source: res.source === 'microsoft-store' ? 'microsoft-store' : 'local-preview',
          productId: RETROCUT_PRO_ADDON_ID,
          priceDisplay: res.price_display || '$3',
        };
      }
    } catch {
      // Fallback to local stored state
    }
  }

  // 2. Local storage fallback (persists preview unlock or offline cached entitlement)
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.tier === 'pro') {
        return {
          tier: 'pro',
          source: parsed.source || 'local-preview',
          productId: RETROCUT_PRO_ADDON_ID,
          priceDisplay: '$3',
        };
      }
    }
  } catch {}

  return {
    tier: 'free',
    source: 'default',
    productId: RETROCUT_PRO_ADDON_ID,
    priceDisplay: '$3',
  };
}

export async function purchaseProUpgrade(): Promise<{ success: boolean; state: LicenseState; message: string }> {
  if (isTauriRuntime()) {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const res = await invoke<{ purchased: boolean; message: string }>('purchase_pro_license', {
        addonId: RETROCUT_PRO_ADDON_ID,
      });
      if (res?.purchased) {
        const next: LicenseState = {
          tier: 'pro',
          source: 'microsoft-store',
          productId: RETROCUT_PRO_ADDON_ID,
          priceDisplay: '$3',
        };
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
        return { success: true, state: next, message: res.message || 'RetroCut Pro unlocked!' };
      }
      return {
        success: false,
        state: await loadLicenseState(),
        message: res?.message || 'Purchase was not completed.',
      };
    } catch {
      // Fall through to local demo unlock in non-Store dev environment
    }
  }

  // Dev / web preview mode: allow activating Pro preview immediately
  const next: LicenseState = {
    tier: 'pro',
    source: 'local-preview',
    productId: RETROCUT_PRO_ADDON_ID,
    priceDisplay: '$3',
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {}
  return {
    success: true,
    state: next,
    message: 'RetroCut Pro unlocked (local preview).',
  };
}

export function resetLicenseToFree(): LicenseState {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
  return {
    tier: 'free',
    source: 'default',
    productId: RETROCUT_PRO_ADDON_ID,
    priceDisplay: '$3',
  };
}
