import React from 'react';
import { MessengerElement, RetroTheme } from '../../types/editor';
import { XpTitlebarButtons } from './XpTitlebarButtons';
import { getThemePalette, XP_ICON_PATHS } from '../../utils/xpAssets';

interface XpMessengerProps {
  element: MessengerElement;
  isSelected: boolean;
  currentTime: number;
  theme?: RetroTheme;
}

export const XpMessenger: React.FC<XpMessengerProps> = ({
  element,
  isSelected,
  currentTime,
  theme = 'luna-blue',
}) => {
  const pal = getThemePalette(theme);
  const relTime = Math.max(0, currentTime - element.startTime);
  const allMessages = element.messages || [];
  const visibleMessages = allMessages.filter((m) => relTime >= m.timeOffset);
  const nextMessage = allMessages.find((m) => relTime < m.timeOffset && m.timeOffset - relTime <= 1.2);

  return (
    <div
      className="xp-window-chrome"
      style={{
        width: '100%',
        height: '100%',
        background: '#eef4fb',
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
          <img src={XP_ICON_PATHS['chat']} alt="" style={{ width: '14px', height: '14px' }} />
          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {element.windowTitle || `${element.contactName || 'Alex_2004'} - Conversation`}
          </span>
        </div>
        <XpTitlebarButtons showMinMax />
      </div>

      {/* Classic Messenger Contact Banner */}
      <div
        style={{
          background: 'linear-gradient(180deg, #d7e7fb 0%, #bfd8f7 100%)',
          borderBottom: '1px solid #9dbce4',
          padding: '5px 10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontFamily: 'Tahoma, sans-serif',
          fontSize: '11px',
          color: '#0f2d5e',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#22c55e', display: 'inline-block', border: '1px solid #14532d' }} />
          <strong>{element.contactName || 'Alex_2004'}</strong>
        </div>
        <span style={{ fontSize: '10px', color: '#3b5998' }}>
          {element.statusText || 'Online — Listening to Lo-Fi 2003'}
        </span>
      </div>

      {/* Chat Log Area */}
      <div
        style={{
          flex: 1,
          background: '#ffffff',
          margin: '6px',
          border: '1px solid #9ab3d5',
          borderRadius: '3px',
          padding: '8px 10px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-end',
          gap: '6px',
          overflow: 'hidden',
          fontFamily: 'Tahoma, sans-serif',
          fontSize: '11px',
        }}
      >
        {visibleMessages.map((msg) => (
          <div key={msg.id} style={{ lineHeight: 1.35 }}>
            <div style={{ fontSize: '10px', fontWeight: 700, color: msg.isMe ? '#1d4ed8' : '#b45309' }}>
              {msg.sender} says:
            </div>
            <div style={{ paddingLeft: '8px', color: '#111111' }}>{msg.text}</div>
          </div>
        ))}
        {visibleMessages.length === 0 && (
          <div style={{ color: '#888', fontStyle: 'italic', fontSize: '10px' }}>
            Conversation started...
          </div>
        )}
      </div>

      {/* Bottom input bar + typing indicator */}
      <div
        style={{
          padding: '0 6px 6px',
          display: 'flex',
          flexDirection: 'column',
          gap: '3px',
          fontFamily: 'Tahoma, sans-serif',
        }}
      >
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #9ab3d5',
            borderRadius: '3px',
            height: '28px',
            padding: '4px 8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '10px',
            color: '#666',
          }}
        >
          <span>Type a message...</span>
          <span
            style={{
              background: 'linear-gradient(180deg, #ffffff, #d7e5f7)',
              border: '1px solid #5c85b8',
              borderRadius: '3px',
              padding: '2px 10px',
              color: '#0f2d5e',
              fontWeight: 700,
            }}
          >
            Send
          </span>
        </div>
        {(element.showTypingIndicator || nextMessage) && (
          <div style={{ fontSize: '9px', color: '#475569', paddingLeft: '2px' }}>
            {element.contactName || 'Alex_2004'} is typing a message...
          </div>
        )}
      </div>
    </div>
  );
};
