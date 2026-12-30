import React from 'react';
import { ProgressDialogElement, RetroTheme } from '../../types/editor';
import { XpTitlebarButtons } from './XpTitlebarButtons';
import { getThemePalette, XP_ICON_PATHS } from '../../utils/xpAssets';

interface XpProgressDialogProps {
  element: ProgressDialogElement;
  isSelected: boolean;
  currentTime: number;
  theme?: RetroTheme;
}

export const XpProgressDialog: React.FC<XpProgressDialogProps> = ({
  element,
  isSelected,
  currentTime,
  theme = 'luna-blue',
}) => {
  const pal = getThemePalette(theme);
  const relTime = Math.max(0, currentTime - element.startTime);
  const ratio = Math.max(0, Math.min(1, relTime / Math.max(0.1, element.duration)));
  const startPct = element.progressStart ?? 0;
  const endPct = element.progressEnd ?? 100;
  const currentPct = Math.max(0, Math.min(100, startPct + (endPct - startPct) * ratio));

  const totalBlocks = 24;
  const filledBlocks = Math.round((currentPct / 100) * totalBlocks);

  return (
    <div
      className="xp-window-chrome"
      style={{
        width: '100%',
        height: '100%',
        background: pal.windowBg,
        borderColor: pal.borderColor,
        boxShadow: isSelected
          ? '0 0 0 2px var(--accent), 0 8px 30px rgba(0,0,0,0.7)'
          : '3px 5px 20px rgba(0,0,0,0.6)',
      }}
    >
      <div
        className="xp-titlebar"
        style={{
          background: `linear-gradient(180deg, ${pal.titleActiveTop} 0%, ${pal.titleActiveMid} 18%, ${pal.titleActiveTop} 55%, ${pal.titleActiveBottom} 100%)`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflow: 'hidden' }}>
          <img src={XP_ICON_PATHS['folder']} alt="" style={{ width: '14px', height: '14px' }} />
          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {element.dialogTitle || 'Copying Files...'} ({Math.round(currentPct)}%)
          </span>
        </div>
        <XpTitlebarButtons showMinMax={false} />
      </div>

      <div
        style={{
          flex: 1,
          padding: '12px 16px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          fontFamily: 'Tahoma, sans-serif',
          fontSize: '11px',
          color: '#111',
        }}
      >
        {/* Flying folder header visual */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <img src={XP_ICON_PATHS['folder']} alt="" style={{ width: '28px', height: '28px' }} />
          <div style={{ flex: 1, height: '2px', borderTop: '2px dashed #3b82f6', opacity: 0.7 }} />
          <img src={XP_ICON_PATHS['my-computer']} alt="" style={{ width: '28px', height: '28px' }} />
        </div>

        <div>
          <div style={{ fontWeight: 600, marginBottom: '2px' }}>
            {element.actionText || 'Copying retro_video_final.mp4...'}
          </div>
          <div style={{ fontSize: '10px', color: '#444' }}>
            {element.fromToText || "From 'My Projects' to 'Desktop'"}
          </div>
        </div>

        {/* Classic Segmented Green Progress Bar */}
        <div
          style={{
            height: '18px',
            background: '#ffffff',
            border: '1px solid #686868',
            borderRadius: '3px',
            padding: '2px',
            display: 'flex',
            gap: '2px',
            boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.2)',
          }}
        >
          {Array.from({ length: totalBlocks }).map((_, idx) => (
            <div
              key={idx}
              style={{
                flex: 1,
                borderRadius: '1px',
                background:
                  idx < filledBlocks
                    ? 'linear-gradient(180deg, #52e552 0%, #24b824 55%, #1a941a 100%)'
                    : 'transparent',
              }}
            />
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '10px', color: '#444' }}>
            {element.speedText || `${Math.round(currentPct)}% complete • 4.2 MB/sec`}
          </span>
          <span
            style={{
              padding: '3px 14px',
              background: 'linear-gradient(180deg, #fff, #dedac5)',
              border: '1px solid #003c74',
              borderRadius: '3px',
              fontSize: '11px',
              color: '#000',
            }}
          >
            Cancel
          </span>
        </div>
      </div>
    </div>
  );
};
