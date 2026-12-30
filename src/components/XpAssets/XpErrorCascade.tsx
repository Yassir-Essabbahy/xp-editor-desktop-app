import React from 'react';
import { ErrorCascadeElement, RetroTheme } from '../../types/editor';
import { XpTitlebarButtons } from './XpTitlebarButtons';
import { getThemePalette, XP_ICON_PATHS } from '../../utils/xpAssets';

interface XpErrorCascadeProps {
  element: ErrorCascadeElement;
  isSelected: boolean;
  currentTime: number;
  theme?: RetroTheme;
}

export const XpErrorCascade: React.FC<XpErrorCascadeProps> = ({
  element,
  isSelected,
  currentTime,
  theme = 'luna-blue',
}) => {
  const pal = getThemePalette(theme);
  const relTime = Math.max(0, currentTime - element.startTime);
  const interval = Math.max(0.04, element.intervalSec || 0.14);
  const maxCount = Math.max(1, Math.min(24, element.count || 10));
  const visibleCount = Math.max(1, Math.min(maxCount, Math.floor(relTime / interval) + 1));
  const iconSrc = XP_ICON_PATHS[element.iconType || 'error'] || XP_ICON_PATHS['error'];
  const stepX = element.stepX ?? 14; // pixels relative to card
  const stepY = element.stepY ?? 14;

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative', overflow: 'visible' }}>
      {Array.from({ length: visibleCount }).map((_, idx) => (
        <div
          key={idx}
          className="xp-window-chrome"
          style={{
            position: 'absolute',
            left: `${idx * stepX}px`,
            top: `${idx * stepY}px`,
            width: '100%',
            height: '100%',
            background: pal.windowBg,
            borderColor: pal.borderColor,
            boxShadow:
              isSelected && idx === visibleCount - 1
                ? '0 0 0 2px var(--accent), 3px 5px 16px rgba(0,0,0,0.55)'
                : '2px 4px 12px rgba(0,0,0,0.45)',
          }}
        >
          <div
            className="xp-titlebar"
            style={{
              background: `linear-gradient(180deg, ${pal.titleActiveTop} 0%, ${pal.titleActiveMid} 18%, ${pal.titleActiveTop} 55%, ${pal.titleActiveBottom} 100%)`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', overflow: 'hidden' }}>
              <img src={iconSrc} alt="" style={{ width: '13px', height: '13px' }} />
              <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {element.dialogTitle || 'Task Failed Successfully'}
              </span>
            </div>
            <XpTitlebarButtons showMinMax={false} />
          </div>
          <div
            style={{
              flex: 1,
              padding: '12px 14px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              fontFamily: 'Tahoma, sans-serif',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <img src={iconSrc} alt="" style={{ width: '28px', height: '28px', flexShrink: 0 }} />
              <span style={{ fontSize: '11px', color: '#000', lineHeight: 1.35 }}>
                {element.message || 'An unexpected error occurred while displaying the previous error.'}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '8px' }}>
              <span
                style={{
                  padding: '2px 20px',
                  background: 'linear-gradient(180deg, #fff, #dedac5)',
                  border: '1px solid #003c74',
                  borderRadius: '3px',
                  fontSize: '11px',
                  color: '#000',
                }}
              >
                OK
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
