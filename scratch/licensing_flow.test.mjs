import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RETROCUT_PRO_PRODUCT_ID,
  RETROCUT_PRO_STORE_ID,
  createFreeLicenseState,
  isLatestLicenseRequest,
  loadLicenseState,
  purchaseProUpgrade,
} from '../src/utils/licensing.ts';

function mockBridge(overrides = {}) {
  return {
    isTauri: true,
    checkStoreLicense: async () => ({
      is_pro: false,
      status: 'not_owned',
      source: 'microsoft-store',
      product_id: RETROCUT_PRO_PRODUCT_ID,
      store_id: RETROCUT_PRO_STORE_ID,
      price_display: '$4.99',
      message: null,
    }),
    purchaseProLicense: async () => ({
      purchased: false,
      status: 'cancelled',
      source: 'microsoft-store',
      product_id: RETROCUT_PRO_PRODUCT_ID,
      store_id: RETROCUT_PRO_STORE_ID,
      price_display: null,
      message: 'Purchase was cancelled.',
    }),
    ...overrides,
  };
}

test('exposes exact Partner Center durable add-on identifiers', () => {
  assert.equal(RETROCUT_PRO_PRODUCT_ID, 'RetroCut.Pro.Lifetime');
  assert.equal(RETROCUT_PRO_STORE_ID, '9MZ9GBKC21MK');
});

test('non-Tauri runtime returns unavailable with no fake grant or hardcoded price', async () => {
  const bridge = mockBridge({ isTauri: false });
  const loaded = await loadLicenseState(bridge);
  assert.equal(loaded.tier, 'free');
  assert.equal(loaded.status, 'unavailable');
  assert.equal(loaded.source, 'unavailable');
  assert.equal(loaded.priceDisplay, null);

  const bought = await purchaseProUpgrade(loaded, bridge);
  assert.equal(bought.success, false);
  assert.equal(bought.status, 'unavailable');
  assert.equal(bought.state.tier, 'free');
  assert.equal(bought.state.priceDisplay, null);
});

test('loadLicenseState grants Pro only for verified active microsoft-store license', async () => {
  const active = await loadLicenseState(
    mockBridge({
      checkStoreLicense: async () => ({
        is_pro: true,
        status: 'active',
        source: 'microsoft-store',
        price_display: '€4,49',
      }),
    })
  );
  assert.equal(active.tier, 'pro');
  assert.equal(active.status, 'active');
  assert.equal(active.source, 'microsoft-store');
  assert.equal(active.priceDisplay, '€4,49');

  // Spoofed/non-Store source must never unlock Pro
  const spoofed = await loadLicenseState(
    mockBridge({
      checkStoreLicense: async () => ({
        is_pro: true,
        status: 'active',
        source: 'local-preview',
        price_display: '$1.00',
      }),
    })
  );
  assert.equal(spoofed.tier, 'free');
  assert.equal(spoofed.status, 'error');
});

test('loadLicenseState keeps free tier on not_owned, offline, unavailable, error, and thrown errors', async () => {
  for (const status of ['not_owned', 'offline', 'unavailable', 'error']) {
    const state = await loadLicenseState(
      mockBridge({
        checkStoreLicense: async () => ({
          is_pro: false,
          status,
          source: status === 'unavailable' ? 'unavailable' : 'microsoft-store',
          price_display: status === 'not_owned' ? '  $4.99  ' : '   ',
          message: `mock ${status}`,
        }),
      })
    );
    assert.equal(state.tier, 'free');
    assert.equal(state.status, status);
    assert.equal(state.priceDisplay, status === 'not_owned' ? '$4.99' : null);
  }

  const thrown = await loadLicenseState(
    mockBridge({
      checkStoreLicense: async () => {
        throw new Error('Store IPC failed');
      },
    })
  );
  assert.equal(thrown.tier, 'free');
  assert.equal(thrown.status, 'error');
  assert.equal(thrown.priceDisplay, null);
  assert.match(thrown.message ?? '', /Store IPC failed/);
});

test('purchaseProUpgrade passes exact Store ID and handles succeeded and already_purchased', async () => {
  let receivedAddonId = null;
  const succeeded = await purchaseProUpgrade(
    createFreeLicenseState('not_owned', 'microsoft-store', '£3.99'),
    mockBridge({
      purchaseProLicense: async (addonId) => {
        receivedAddonId = addonId;
        return {
          purchased: true,
          status: 'succeeded',
          source: 'microsoft-store',
          message: 'RetroCut Pro unlocked.',
        };
      },
      checkStoreLicense: async () => ({
        is_pro: true,
        status: 'active',
        source: 'microsoft-store',
        price_display: '£3.99',
      }),
    })
  );
  assert.equal(receivedAddonId, '9MZ9GBKC21MK');
  assert.equal(succeeded.success, true);
  assert.equal(succeeded.status, 'succeeded');
  assert.equal(succeeded.state.tier, 'pro');
  assert.equal(succeeded.state.priceDisplay, '£3.99');

  // Already purchased (even if checkStoreLicense lags briefly with not_owned)
  const already = await purchaseProUpgrade(
    createFreeLicenseState('not_owned', 'microsoft-store', '£3.99'),
    mockBridge({
      purchaseProLicense: async () => ({
        purchased: true,
        status: 'already_purchased',
        source: 'microsoft-store',
        message: 'Already owned.',
      }),
      checkStoreLicense: async () => ({
        is_pro: false,
        status: 'not_owned',
        source: 'microsoft-store',
        price_display: '£3.99',
      }),
    })
  );
  assert.equal(already.success, true);
  assert.equal(already.status, 'already_purchased');
  assert.equal(already.state.tier, 'pro');
  assert.equal(already.state.priceDisplay, '£3.99');
});

test('purchaseProUpgrade never grants Pro on cancellation, network_error, server_error, unavailable, error, spoof, or throw', async () => {
  const cases = [
    { raw: 'cancelled', expectedLicense: 'not_owned' },
    { raw: 'network_error', expectedLicense: 'offline' },
    { raw: 'server_error', expectedLicense: 'error' },
    { raw: 'unavailable', expectedLicense: 'unavailable' },
    { raw: 'error', expectedLicense: 'error' },
  ];

  for (const c of cases) {
    const out = await purchaseProUpgrade(
      createFreeLicenseState('not_owned', 'microsoft-store', '$4.99'),
      mockBridge({
        purchaseProLicense: async () => ({
          purchased: false,
          status: c.raw,
          source: c.raw === 'unavailable' ? 'unavailable' : 'microsoft-store',
          message: `mock ${c.raw}`,
        }),
      })
    );
    assert.equal(out.success, false, c.raw);
    assert.equal(out.status, c.raw, c.raw);
    assert.equal(out.state.tier, 'free', c.raw);
    assert.equal(out.state.status, c.expectedLicense, c.raw);
  }

  // Spoofed purchased: true from non-Store source must never unlock Pro
  const spoof = await purchaseProUpgrade(
    createFreeLicenseState('not_owned', 'microsoft-store', null),
    mockBridge({
      purchaseProLicense: async () => ({
        purchased: true,
        status: 'succeeded',
        source: 'fake',
        message: 'spoof',
      }),
    })
  );
  assert.equal(spoof.success, false);
  assert.equal(spoof.state.tier, 'free');

  // Exception during purchase must never unlock Pro
  const thrown = await purchaseProUpgrade(
    createFreeLicenseState('not_owned', 'microsoft-store', '$4.99'),
    mockBridge({
      purchaseProLicense: async () => {
        throw new Error('COM failure');
      },
    })
  );
  assert.equal(thrown.success, false);
  assert.equal(thrown.status, 'error');
  assert.equal(thrown.state.tier, 'free');
  assert.equal(thrown.state.priceDisplay, '$4.99');
  assert.match(thrown.message, /COM failure/);
});

test('missing Store price on not_owned surfaces a warning message', async () => {
  const state = await loadLicenseState(
    mockBridge({
      checkStoreLicense: async () => ({
        is_pro: false,
        status: 'not_owned',
        source: 'microsoft-store',
        price_display: null,
        message: null,
      }),
    })
  );
  assert.equal(state.tier, 'free');
  assert.equal(state.status, 'not_owned');
  assert.equal(state.priceDisplay, null);
  assert.match(state.message ?? '', /Pricing is currently unavailable/i);
});

test('verified purchase stays Pro even if immediate refresh returns unavailable', async () => {
  for (const purchaseStatus of ['succeeded', 'already_purchased']) {
    const out = await purchaseProUpgrade(
      createFreeLicenseState('not_owned', 'microsoft-store', '$4.99'),
      mockBridge({
        purchaseProLicense: async () => ({
          purchased: true,
          status: purchaseStatus,
          source: 'microsoft-store',
          message: 'RetroCut Pro unlocked.',
        }),
        checkStoreLicense: async () => ({
          is_pro: false,
          status: 'unavailable',
          source: 'unavailable',
          price_display: null,
          message: 'Temporarily unavailable',
        }),
      })
    );
    assert.equal(out.success, true, purchaseStatus);
    assert.equal(out.status, purchaseStatus, purchaseStatus);
    assert.equal(out.state.tier, 'pro', purchaseStatus);
    assert.equal(out.state.status, 'active', purchaseStatus);
    assert.equal(out.state.source, 'microsoft-store', purchaseStatus);
    assert.equal(out.state.priceDisplay, '$4.99', purchaseStatus);
  }
});

test('isLatestLicenseRequest rejects stale startup check results', () => {
  assert.equal(isLatestLicenseRequest(1, 1), true);
  assert.equal(isLatestLicenseRequest(1, 2), false);
});
