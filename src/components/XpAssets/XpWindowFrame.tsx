import React from 'react';
import { RetroTheme, XpWindowElement } from '../../types/editor';
import { XpTitlebarButtons } from './XpTitlebarButtons';
import { formatFriendlyTitle } from '../../utils/filePicker';
import { getThemePalette, XP_ICON_PATHS } from '../../utils/xpAssets';

interface XpWindowFrameProps {
  element: XpWindowElement;
  isSelected: boolean;
  currentTime?: number;
  theme?: RetroTheme;
  children?: React.ReactNode;
}

export const XpWindowFrame: React.FC<XpWindowFrameProps> = ({
  element,
  isSelected,
  currentTime = 0,
  theme = 'luna-blue',
  children,
}) => {
  const isErrorDialog = element.windowType === 'error' || element.windowType === 'message-box';
  const isActive = element.isActive !== false;
  const pal = getThemePalette(theme);

  const getAppIconSrc = () => {
    switch (element.windowType) {
      case 'notepad': return XP_ICON_PATHS['notepad'];
      case 'paint': return XP_ICON_PATHS['paint'];
      case 'cdplayer': return XP_ICON_PATHS['media-player'];
      case 'browser': return XP_ICON_PATHS['internet'];
      case 'error': return XP_ICON_PATHS['error'];
      default: return XP_ICON_PATHS['my-computer'];
    }
  };

  const defaultMenus =
    element.menuItems ||
    (element.windowType === 'notepad'
      ? ['File', 'Edit', 'Format', 'View', 'Help']
      : element.windowType === 'browser'
      ? ['File', 'Edit', 'View', 'Favorites', 'Tools', 'Help']
      : ['File', 'Edit', 'View', 'Image', 'Options', 'Help']);

  const displayTitle = formatFriendlyTitle(element.title || element.name);

  // Optional typewriter effect for live Notepad / text windows
  const relTime = Math.max(0, currentTime - element.startTime);
  const fullText = element.contentText || '';
  const speed = element.typewriterSpeed || 24;
  const displayedText =
    element.typewriterEffect && fullText
      ? fullText.slice(0, Math.max(0, Math.floor(relTime * speed)))
      : fullText;
  const showCaret = Boolean(element.typewriterEffect && Math.floor(relTime * 2) % 2 === 0);

  return (
    <div
      className="xp-window-chrome"
      style={{
        width: '100%',
        height: '100%',
        background: pal.windowBg,
        borderColor: pal.borderColor,
        boxShadow: isSelected
          ? '0 0 0 2px var(--accent), 0 8px 30px rgba(0,0,0,0.6)'
          : '2px 4px 16px rgba(0,0,0,0.5)',
      }}
    >
      {/* Retro OS Titlebar */}
      <div
        className={`xp-titlebar ${!isActive ? 'inactive' : ''}`}
        style={{
          background: isActive
            ? `linear-gradient(180deg, ${pal.titleActiveTop} 0%, ${pal.titleActiveMid} 18%, ${pal.titleActiveTop} 55%, ${pal.titleActiveBottom} 100%)`
            : `linear-gradient(180deg, ${pal.titleInactiveTop} 0%, ${pal.titleInactiveBottom} 100%)`,
          textShadow: `1px 1px 0 ${pal.titleTextShadow}`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflow: 'hidden' }}>
          <img
            src={getAppIconSrc()}
            alt=""
            style={{ width: '15px', height: '15px', flexShrink: 0, imageRendering: 'pixelated' }}
          />
          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {displayTitle}
          </span>
        </div>

        <XpTitlebarButtons showMinMax={!isErrorDialog} />
      </div>

      {/* Optional Menu Bar */}
      {element.hasMenuBar && !isErrorDialog && (
        <div
          className="xp-menubar"
          style={{ background: pal.windowBg, borderBottomColor: pal.menuDivider }}
        >
          {defaultMenus.map((item) => (
            <div key={item} className="xp-menu-item">
              {item}
            </div>
          ))}
        </div>
      )}

      {/* Retro Browser Address Bar */}
      {element.windowType === 'browser' && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '3px 6px',
            background: pal.windowBg,
            borderBottom: `1px solid ${pal.menuDivider}`,
            fontFamily: 'Tahoma, sans-serif',
            fontSize: '11px',
            color: '#222',
          }}
        >
          <span style={{ color: '#555', fontWeight: 500 }}>Address</span>
          <div
            style={{
              flex: 1,
              background: '#fff',
              border: '1px solid #7f9db9',
              padding: '2px 6px',
              fontSize: '11px',
              color: '#000',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {element.urlBarText || 'http://www.retrocut-studio.net/welcome.html'}
          </div>
          <span
            style={{
              background: 'linear-gradient(180deg, #52b852, #2b8a2b)',
              color: '#fff',
              padding: '2px 7px',
              borderRadius: '2px',
              fontSize: '10px',
              fontWeight: 700,
            }}
          >
            Go
          </span>
        </div>
      )}

      {/* Window Body / Client Area */}
      <div className="xp-window-content">
        {children ? (
          children
        ) : element.contentImageSrc ? (
          <img
            src={element.contentImageSrc}
            alt={element.title}
            style={{
              width: '100%',
              height: '100%',
              objectFit: element.fitMode || 'contain',
              display: 'block',
              pointerEvents: 'none',
            }}
          />
        ) : (
          <div
            style={{
              width: '100%',
              height: '100%',
              padding: '10px 12px',
              background: '#ffffff',
              color: '#111111',
              fontFamily:
                element.windowType === 'notepad'
                  ? '"Lucida Console", "Courier New", monospace'
                  : 'Tahoma, sans-serif',
              fontSize: '12px',
              lineHeight: 1.45,
              whiteSpace: 'pre-wrap',
              overflow: 'hidden',
              textAlign: 'left',
            }}
          >
            {displayedText || element.title}
            {showCaret && (
              <span
                style={{
                  display: 'inline-block',
                  width: '1.5px',
                  height: '1em',
                  background: '#000',
                  verticalAlign: 'text-bottom',
                  marginLeft: '1px',
                }}
              />
            )}
          </div>
        )}
      </div>

      {/* Optional Status Bar */}
      {element.hasStatusBar && !isErrorDialog && (
        <div
          className="xp-statusbar"
          style={{ background: pal.windowBg, borderTopColor: pal.menuDivider, color: pal.statusText }}
        >
          <div className="xp-statusbar-panel" style={{ flex: 1 }}>
            {element.statusText || 'Ready'}
          </div>
          <div className="xp-resize-grip" />
        </div>
      )}
    </div>
  );
};
