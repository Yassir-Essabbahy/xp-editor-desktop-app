import React from 'react';
import { DialogElement, RetroTheme } from '../../types/editor';
import { XpTitlebarButtons } from './XpTitlebarButtons';
import { getThemePalette, XP_ICON_PATHS } from '../../utils/xpAssets';

interface XpDialogProps {
  element: DialogElement;
  isSelected: boolean;
  theme?: RetroTheme;
}

export const XpDialog: React.FC<XpDialogProps> = ({ element, isSelected, theme = 'luna-blue' }) => {
  const pal = getThemePalette(theme);
  const iconSrc = XP_ICON_PATHS[element.iconType] || XP_ICON_PATHS['error'];

  const renderButtons = () => {
    const layout = element.buttonLayout || 'ok';
    const buttonStyle: React.CSSProperties = {
      minWidth: '72px',
      height: '23px',
      background: 'linear-gradient(180deg, #FFFFFF 0%, #ECE9D8 25%, #DEDAC5 100%)',
      border: '1px solid #003c74',
      borderRadius: '3px',
      boxShadow: 'inset 0 1px 0 #fff, 0 1px 2px rgba(0,0,0,0.2)',
      fontFamily: 'Tahoma, sans-serif',
      fontSize: '11px',
      fontWeight: 500,
      color: '#000',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '0 12px',
      cursor: 'default',
      outline: '1px dotted #000',
      outlineOffset: '-4px',
    };

    const labels =
      layout === 'ok-cancel'
        ? ['OK', 'Cancel']
        : layout === 'yes-no'
        ? ['Yes', 'No']
        : layout === 'retry-cancel'
        ? ['Retry', 'Cancel']
        : ['OK'];

    return (
      <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
        {labels.map((label, idx) => (
          <button key={label} style={idx === 0 ? buttonStyle : { ...buttonStyle, outline: 'none' }}>
            {label}
          </button>
        ))}
      </div>
    );
  };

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
          textShadow: `1px 1px 0 ${pal.titleTextShadow}`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflow: 'hidden' }}>
          <img src={iconSrc} alt="" style={{ width: '14px', height: '14px', flexShrink: 0 }} />
          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {element.dialogTitle || 'System Alert'}
          </span>
        </div>
        <XpTitlebarButtons showMinMax={false} />
      </div>

      <div
        style={{
          flex: 1,
          background: pal.windowBg,
          padding: '16px 18px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: '12px',
          fontFamily: 'Tahoma, sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <img
            src={iconSrc}
            alt={element.iconType}
            style={{ width: '32px', height: '32px', flexShrink: 0, imageRendering: 'pixelated' }}
          />
          <div
            style={{
              fontSize: '11px',
              color: '#000000',
              lineHeight: 1.4,
              wordBreak: 'break-word',
              userSelect: 'none',
            }}
          >
            {element.message || 'An unexpected error has occurred.'}
          </div>
        </div>

        <div style={{ marginTop: 'auto', paddingTop: '8px' }}>{renderButtons()}</div>
      </div>
    </div>
  );
};
