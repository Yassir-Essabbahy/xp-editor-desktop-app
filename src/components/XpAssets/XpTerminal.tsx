import React from 'react';
import { RetroTheme, TerminalElement } from '../../types/editor';
import { XpTitlebarButtons } from './XpTitlebarButtons';
import { getThemePalette, XP_ICON_PATHS } from '../../utils/xpAssets';

interface XpTerminalProps {
  element: TerminalElement;
  isSelected: boolean;
  currentTime: number;
  theme?: RetroTheme;
}

export const XpTerminal: React.FC<XpTerminalProps> = ({
  element,
  isSelected,
  currentTime,
  theme = 'luna-blue',
}) => {
  const pal = getThemePalette(theme);
  const relTime = Math.max(0, currentTime - element.startTime);
  const fullText = element.commandText || 'dir /s\nLoading RetroCut Engine v1.0...\nOK. Ready for render!';
  const speed = element.typewriterSpeed || 28;
  const shownText =
    element.typewriterEffect !== false
      ? fullText.slice(0, Math.max(0, Math.floor(relTime * speed)))
      : fullText;
  const blinkOn = Math.floor(relTime * 2.5) % 2 === 0;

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
          <img src={XP_ICON_PATHS['terminal']} alt="" style={{ width: '14px', height: '14px' }} />
          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {element.windowTitle || 'C:\\SYSTEM\\cmd.exe'}
          </span>
        </div>
        <XpTitlebarButtons showMinMax />
      </div>

      <div
        style={{
          flex: 1,
          background: element.bgColor || '#0c0c0c',
          color: element.textColor || '#d4d4d4',
          fontFamily: '"Lucida Console", "JetBrains Mono", "Courier New", monospace',
          fontSize: '12px',
          lineHeight: 1.45,
          padding: '10px 12px',
          whiteSpace: 'pre-wrap',
          overflow: 'hidden',
          userSelect: 'none',
        }}
      >
        <div style={{ opacity: 0.75, marginBottom: '6px' }}>
          RetroOS Command Shell [Version 5.1.2600]
        </div>
        <div>
          <span>{element.promptPrefix || 'C:\\Users\\Creator> '}</span>
          <span>{shownText}</span>
          {blinkOn && <span style={{ display: 'inline-block', width: '7px', background: element.textColor || '#d4d4d4', marginLeft: '2px' }}>&nbsp;</span>}
        </div>
      </div>
    </div>
  );
};
