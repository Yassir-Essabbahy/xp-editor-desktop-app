import React, { useState } from 'react';
import { X, Crown, Check, Sparkles, ShieldCheck, RefreshCw } from 'lucide-react';
import {
  LicenseState,
  PRO_FEATURES,
  loadLicenseState,
  purchaseProUpgrade,
} from '../../utils/licensing';
import { SAMPLE_ART } from '../../utils/xpAssets';

interface ProUpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  license: LicenseState;
  onLicenseChanged: (next: LicenseState) => void;
}

export const ProUpgradeModal: React.FC<ProUpgradeModalProps> = ({
  isOpen,
  onClose,
  license,
  onLicenseChanged,
}) => {
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; tone: 'success' | 'info' | 'error' } | null>(null);

  if (!isOpen) return null;

  const isPro = license.tier === 'pro';
  const priceLabel = license.priceDisplay;
  const storeUnavailable = license.status === 'unavailable';
  const purchaseBlocked = storeUnavailable || !priceLabel;
  const missingPriceWarning =
    !isPro && !storeUnavailable && license.status !== 'checking' && !priceLabel
      ? license.message ||
        'Pricing is currently unavailable from Microsoft Store. The add-on may be unpublished or your device may be offline.'
      : null;

  const handleUpgrade = async () => {
    setBusy(true);
    setFeedback(null);
    const res = await purchaseProUpgrade(license);
    setBusy(false);
    setFeedback({
      text: res.message,
      tone: res.success ? 'success' : res.status === 'cancelled' ? 'info' : 'error',
    });
    onLicenseChanged(res.state);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    setFeedback(null);
    const next = await loadLicenseState();
    setRefreshing(false);
    onLicenseChanged(next);
    if (next.tier === 'pro') {
      setFeedback({ text: 'RetroCut Pro license active.', tone: 'success' });
    } else if (next.message) {
      setFeedback({
        text: next.message,
        tone: next.status === 'offline' || next.status === 'unavailable' ? 'info' : 'error',
      });
    } else {
      setFeedback({ text: 'No active Pro license found.', tone: 'info' });
    }
  };

  const feedbackStyles =
    feedback?.tone === 'success'
      ? { background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.35)', color: '#6ee7b7' }
      : feedback?.tone === 'error'
      ? { background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.35)', color: '#fca5a5' }
      : { background: 'rgba(96, 205, 255, 0.1)', border: '1px solid rgba(96, 205, 255, 0.3)', color: '#bae6fd' };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(6, 8, 12, 0.82)',
        backdropFilter: 'blur(8px)',
        zIndex: 120,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: 'var(--bg-surface)',
          border: '1px solid rgba(245, 158, 11, 0.4)',
          borderRadius: '14px',
          width: '100%',
          maxWidth: '520px',
          padding: '24px',
          boxShadow: '0 24px 64px rgba(0,0,0,0.85)',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <img src={SAMPLE_ART.logo} alt="" style={{ width: '38px', height: '38px', borderRadius: '8px' }} />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <h2 style={{ fontSize: '17px', fontWeight: 700, color: '#fff' }}>RetroCut Pro</h2>
                <span style={{ fontSize: '10px', fontWeight: 700, background: 'linear-gradient(135deg, #f59e0b, #ea580c)', color: '#fff', padding: '2px 7px', borderRadius: '999px' }}>
                  LIFETIME
                </span>
              </div>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                One-time payment via Microsoft Store
              </p>
            </div>
          </div>
          <button className="editor-btn" style={{ padding: '5px', border: 'none', background: 'transparent' }} onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {/* Pricing Pill */}
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(59,130,246,0.14), rgba(245,158,11,0.12))',
            border: '1px solid var(--border-color)',
            borderRadius: '10px',
            padding: '14px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Lifetime Creator License</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginTop: '2px' }}>
              <span style={{ fontSize: priceLabel ? '26px' : '16px', fontWeight: 800, color: '#fff' }}>
                {priceLabel ?? (license.status === 'checking' ? 'Loading...' : 'Price unavailable')}
              </span>
              {priceLabel && (
                <span style={{ fontSize: '11px', color: '#10b981', fontWeight: 600 }}>One-time payment</span>
              )}
            </div>
          </div>
          <div style={{ textAlign: 'right', fontSize: '11px', color: 'var(--text-muted)' }}>
            <div>Current Plan:</div>
            <strong style={{ color: isPro ? '#10b981' : '#fcd34d', fontSize: '13px' }}>
              {isPro ? 'RetroCut Pro Active' : 'Free Edition'}
            </strong>
          </div>
        </div>

        {/* Feature Checklist */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {PRO_FEATURES.map((feat) => (
            <div key={feat.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
              <div
                style={{
                  width: '20px',
                  height: '20px',
                  borderRadius: '50%',
                  background: 'rgba(16, 185, 129, 0.16)',
                  color: '#10b981',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  marginTop: '1px',
                }}
              >
                <Check size={12} />
              </div>
              <div>
                <div style={{ fontSize: '12px', fontWeight: 600, color: '#fff' }}>{feat.title}</div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{feat.description}</div>
              </div>
            </div>
          ))}
        </div>

        {(feedback || (!isPro && (missingPriceWarning || license.message))) && (
          <div style={{ padding: '8px 12px', borderRadius: '6px', fontSize: '11px', ...(feedback ? feedbackStyles : { background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.35)', color: '#fde68a' }) }}>
            {feedback ? feedback.text : missingPriceWarning || license.message}
          </div>
        )}

        {/* Action Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
          {!isPro ? (
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="editor-btn primary"
                style={{
                  flex: 1,
                  justifyContent: 'center',
                  padding: '10px',
                  fontSize: '13px',
                  fontWeight: 700,
                  background: 'linear-gradient(135deg, #f59e0b, #ea580c)',
                  borderColor: '#f59e0b',
                  opacity: busy || purchaseBlocked ? 0.65 : 1,
                }}
                disabled={busy || refreshing || purchaseBlocked}
                onClick={handleUpgrade}
              >
                <Crown size={15} />
                <span>
                  {busy
                    ? 'Contacting Microsoft Store...'
                    : priceLabel
                    ? `Unlock Pro · ${priceLabel}`
                    : storeUnavailable
                    ? 'Store Unavailable'
                    : 'Pricing Unavailable'}
                </span>
              </button>
              <button
                type="button"
                className="editor-btn"
                style={{ padding: '0 12px', fontSize: '11px' }}
                disabled={busy || refreshing}
                onClick={handleRefresh}
                title="Refresh Microsoft Store license"
              >
                <RefreshCw size={13} />
                <span>{refreshing ? '...' : 'Refresh'}</span>
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#10b981', fontWeight: 600 }}>
                <Sparkles size={15} /> All RetroCut Pro features unlocked!
              </div>
              <button
                type="button"
                className="editor-btn"
                style={{ fontSize: '11px' }}
                disabled={refreshing}
                onClick={handleRefresh}
              >
                <RefreshCw size={12} />
                <span>Refresh</span>
              </button>
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '10px', color: 'var(--text-dim)' }}>
            <ShieldCheck size={12} />
            <span>Offline editing · Restorable via Microsoft Store</span>
          </div>
        </div>
      </div>
    </div>
  );
};
