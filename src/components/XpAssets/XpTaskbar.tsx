import React from 'react';
import { RetroTheme, TaskbarElement } from '../../types/editor';
import { getThemePalette, SAMPLE_ART, XP_ICON_PATHS } from '../../utils/xpAssets';

interface XpTaskbarProps {
  element: TaskbarElement;
  theme?: RetroTheme;
}

export const XpTaskbar: React.FC<XpTaskbarProps> = ({ element, theme = 'luna-blue' }) => {
  const pal = getThemePalette(theme);
  const tabs = element.activeWindowTitles && element.activeWindowTitles.length > 0
    ? element.activeWindowTitles
    : ['RetroCut Project', 'Untitled - Notepad'];

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      {/* Optional Pop-up Start Menu */}
      {element.startMenuOpen && (
        <div
          style={{
            position: 'absolute',
            left: '0',
            bottom: '100%',
            width: '240px',
            background: '#ffffff',
            border: `2px solid ${pal.borderColor}`,
            borderRadius: '8px 8px 0 0',
            boxShadow: '4px -4px 18px rgba(0,0,0,0.45)',
            overflow: 'hidden',
            fontFamily: 'Tahoma, sans-serif',
            zIndex: 5,
            pointerEvents: 'none',
          }}
        >
          {/* User Header */}
          <div
            style={{
              background: `linear-gradient(180deg, ${pal.titleActiveTop}, ${pal.titleActiveBottom})`,
              padding: '8px 10px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              color: '#fff',
              fontWeight: 700,
              fontSize: '12px',
            }}
          >
            <img
              src={SAMPLE_ART.logo}
              alt=""
              style={{
                width: '30px',
                height: '30px',
                borderRadius: '4px',
                border: '2px solid rgba(255,255,255,0.85)',
              }}
            />
            <span>{element.userName || 'Creator'}</span>
          </div>

          {/* Two-column menu body */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', fontSize: '11px' }}>
            <div style={{ padding: '6px', display: 'flex', flexDirection: 'column', gap: '5px', background: '#ffffff', color: '#111' }}>
              {[
                { icon: XP_ICON_PATHS['internet'], label: 'Retro Browser' },
                { icon: XP_ICON_PATHS['chat'], label: 'Messenger' },
                { icon: XP_ICON_PATHS['notepad'], label: 'Notepad' },
                { icon: XP_ICON_PATHS['paint'], label: 'Retro Paint' },
                { icon: XP_ICON_PATHS['terminal'], label: 'Command Prompt' },
              ].map((item) => (
                <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '2px 4px' }}>
                  <img src={item.icon} alt="" style={{ width: '18px', height: '18px' }} />
                  <span style={{ fontWeight: 500 }}>{item.label}</span>
                </div>
              ))}
            </div>
            <div
              style={{
                padding: '6px',
                display: 'flex',
                flexDirection: 'column',
                gap: '5px',
                background: '#d3e5fa',
                borderLeft: '1px solid #95bdee',
                color: '#0b2b5e',
                fontWeight: 600,
              }}
            >
              <div>My Documents</div>
              <div>My Pictures</div>
              <div>My Computer</div>
              <div style={{ borderTop: '1px solid #95bdee', margin: '2px 0' }} />
              <div style={{ fontWeight: 400 }}>Control Panel</div>
              <div style={{ fontWeight: 400 }}>Search</div>
            </div>
          </div>

          {/* Footer bar */}
          <div
            style={{
              background: `linear-gradient(180deg, ${pal.titleActiveMid}, ${pal.titleActiveBottom})`,
              padding: '5px 10px',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '10px',
              color: '#fff',
              fontSize: '10px',
              fontWeight: 600,
            }}
          >
            <span>Log Off</span>
            <span>Turn Off</span>
          </div>
        </div>
      )}

      {/* Main Taskbar Strip */}
      <div
        className="xp-taskbar-asset"
        style={{
          background: `linear-gradient(180deg, ${pal.taskbarTop} 0%, ${pal.taskbarMid} 50%, ${pal.taskbarBottom} 100%)`,
        }}
      >
        {/* Start Button */}
        <div
          className="xp-start-button"
          style={{
            background: `linear-gradient(180deg, ${pal.startTop} 0%, ${pal.startBottom} 100%)`,
          }}
        >
          <img
            src={SAMPLE_ART.logo}
            alt=""
            style={{ width: '16px', height: '16px', borderRadius: '3px' }}
          />
          <span>{element.startLabel || 'start'}</span>
        </div>

        {/* Open Window Tabs */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            padding: '0 8px',
            overflow: 'hidden',
          }}
        >
          {tabs.map((title, idx) => (
            <div
              key={`${title}-${idx}`}
              style={{
                background: idx === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.18)',
                border: '1px solid rgba(255,255,255,0.25)',
                borderRadius: '3px',
                padding: '3px 10px',
                fontSize: '11px',
                fontFamily: 'Tahoma, sans-serif',
                color: '#ffffff',
                maxWidth: '150px',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {title}
            </div>
          ))}
        </div>

        {/* Notification Tray */}
        <div
          className="xp-tray"
          style={{
            background: `linear-gradient(180deg, ${pal.trayTop} 0%, ${pal.trayBottom} 100%)`,
          }}
        >
          <img src={XP_ICON_PATHS['info']} alt="" style={{ width: '13px', height: '13px' }} />
          <span>{element.timeString || '11:45 PM'}</span>
        </div>
      </div>
    </div>
  );
};
