import React from 'react';
import { BsodElement } from '../../types/editor';

interface XpBsodProps {
  element: BsodElement;
  currentTime: number;
}

export const XpBsod: React.FC<XpBsodProps> = ({ element, currentTime }) => {
  const relTime = Math.max(0, currentTime - element.startTime);
  const pct = element.animateDump !== false
    ? Math.min(100, Math.floor((relTime / Math.max(0.5, element.duration)) * 100))
    : 100;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: element.bgColor || '#0000AA',
        color: '#FFFFFF',
        fontFamily: '"Lucida Console", "JetBrains Mono", "Courier New", monospace',
        padding: '5% 6%',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        fontSize: '12px',
        lineHeight: 1.45,
        overflow: 'hidden',
        userSelect: 'none',
      }}
    >
      <div style={{ fontWeight: 700, fontSize: '13px' }}>
        {element.headerText || 'A problem has been detected and the system has been halted to prevent damage to your computer.'}
      </div>
      <div style={{ fontWeight: 700, color: '#E0F2FE', letterSpacing: '0.5px' }}>
        {element.errorCode || 'DRIVER_IRQL_NOT_LESS_OR_EQUAL'}
      </div>
      <div style={{ opacity: 0.92, whiteSpace: 'pre-wrap' }}>
        {element.detailsText ||
          'If this is the first time you have seen this stop error screen, restart your computer. Check to make sure any new hardware or software is properly installed.'}
      </div>
      <div style={{ marginTop: '6px' }}>
        <div>Technical information:</div>
        <div style={{ marginTop: '4px' }}>
          *** STOP: 0x000000D1 (0x0000000C, 0x00000002, 0x00000000, 0xF86B5A89)
        </div>
        <div style={{ marginTop: '4px' }}>
          *** {element.moduleName || 'RETROCUT_FX.SYS'} — Address F86B5A89 base at F86B5000
        </div>
      </div>
      <div style={{ marginTop: 'auto', fontWeight: 700 }}>
        Beginning dump of physical memory... {pct}% complete
      </div>
    </div>
  );
};
