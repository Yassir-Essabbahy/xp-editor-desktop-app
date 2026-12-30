import React, { useState } from 'react';
import { CursorElement } from '../../types/editor';
import { XP_CURSOR_PATHS } from '../../utils/xpAssets';

interface XpCursorProps {
  element: CursorElement;
  isSelected?: boolean;
  currentTime?: number;
}

export const XpCursor: React.FC<XpCursorProps> = ({ element, currentTime = 0 }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const cursorSrc = XP_CURSOR_PATHS[element.cursorType] || XP_CURSOR_PATHS['default'];
  const relTime = Math.max(0, currentTime - element.startTime);

  // Deterministic click ripple evaluation (matches Canvas 2D export!)
  const clicks = element.clickTimestamps || [];
  let rippleProgress: number | null = null;
  for (const ct of clicks) {
    const dt = relTime - ct;
    if (dt >= 0 && dt <= 0.45) {
      rippleProgress = dt / 0.45;
      break;
    }
  }
  const continuousRipple = clicks.length === 0 && element.clickEffect === 'ripple';
  const activeRipple = rippleProgress !== null ? rippleProgress : continuousRipple ? (relTime % 1.0) : null;
  const pressScale =
    element.clickEffect === 'press' && rippleProgress !== null && rippleProgress < 0.35 ? 0.85 : 1;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        filter: 'drop-shadow(2px 3px 4px rgba(0, 0, 0, 0.6))',
        pointerEvents: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        transform: `scale(${pressScale})`,
      }}
    >
      {!imgFailed && cursorSrc ? (
        <img
          src={cursorSrc}
          alt={element.cursorType || 'cursor'}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            imageRendering: 'pixelated',
            display: 'block',
          }}
          onError={() => setImgFailed(true)}
        />
      ) : (
        <svg width="100%" height="100%" viewBox="0 0 24 24" fill="none">
          <path
            d="M4 2v18l5-5 4 8 3-1.5-4-8h6L4 2z"
            fill="#ffffff"
            stroke="#000000"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      )}

      {activeRipple !== null && (
        <span
          style={{
            position: 'absolute',
            top: '12%',
            left: '14%',
            width: `${10 + activeRipple * 34}px`,
            height: `${10 + activeRipple * 34}px`,
            borderRadius: '50%',
            border: '2px solid #38bdf8',
            opacity: Math.max(0, 1 - activeRipple),
            transform: 'translate(-50%, -50%)',
            pointerEvents: 'none',
          }}
        />
      )}
    </div>
  );
};
