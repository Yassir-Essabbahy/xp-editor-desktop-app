import React, { useState } from 'react';
import { X, Crown, Check, Sparkles, ShieldCheck } from 'lucide-react';
import {
  LicenseState,
  PRO_FEATURES,
  purchaseProUpgrade,
  resetLicenseToFree,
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
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!isOpen) return null;

  const isPro = license.tier === 'pro';

  const handleUpgrade = async () => {
    setBusy(true);
    setFeedback(null);
    const res = await purchaseProUpgrade();
    setBusy(false);
    setFeedback(res.message);
    onLicenseChanged(res.state);
  };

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
                  ONE-TIME UNLOCK
                </span>
              </div>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                Pay once, own forever — no subscriptions, billed securely via Microsoft Store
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
              <span style={{ fontSize: '26px', fontWeight: 800, color: '#fff' }}>{license.priceDisplay}</span>
              <span style={{ fontSize: '11px', color: '#10b981', fontWeight: 600 }}>One-time payment</span>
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

        {feedback && (
          <div style={{ padding: '8px 12px', borderRadius: '6px', background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.35)', fontSize: '11px', color: '#6ee7b7' }}>
            {feedback}
          </div>
        )}

        {/* Action Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
          {!isPro ? (
            <button
              type="button"
              className="editor-btn primary"
              style={{
                width: '100%',
                justifyContent: 'center',
                padding: '10px',
                fontSize: '13px',
                fontWeight: 700,
                background: 'linear-gradient(135deg, #f59e0b, #ea580c)',
                borderColor: '#f59e0b',
              }}
              disabled={busy}
              onClick={handleUpgrade}
            >
              <Crown size={15} />
              <span>{busy ? 'Contacting Microsoft Store...' : `Unlock RetroCut Pro — ${license.priceDisplay} Lifetime`}</span>
            </button>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#10b981', fontWeight: 600 }}>
                <Sparkles size={15} /> All RetroCut Pro features unlocked!
              </div>
              {license.source === 'local-preview' && (
                <button
                  type="button"
                  className="editor-btn"
                  style={{ fontSize: '11px' }}
                  onClick={() => {
                    onLicenseChanged(resetLicenseToFree());
                    setFeedback('Switched back to Free Edition for testing.');
                  }}
                >
                  Switch to Free (Test)
                </button>
              )}
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '10px', color: 'var(--text-dim)' }}>
            <ShieldCheck size={12} />
            <span>100% offline desktop app • Zero telemetry • Restorable across your Windows devices</span>
          </div>
        </div>
      </div>
    </div>
  );
};
