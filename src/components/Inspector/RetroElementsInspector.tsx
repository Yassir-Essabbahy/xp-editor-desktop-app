import React from 'react';
import {
  CanvasElement,
  BsodElement,
  ProgressDialogElement,
  TerminalElement,
  MessengerElement,
  ErrorCascadeElement,
  TaskbarElement,
  XpWindowElement,
  VideoElement,
  CursorElement,
} from '../../types/editor';
import { Plus, Trash2, MousePointerClick } from 'lucide-react';

interface RetroElementsInspectorProps {
  selectedElement: CanvasElement;
  currentTime: number;
  onUpdateElement: (id: string, updates: Partial<CanvasElement>) => void;
  onInteractionStart?: () => void;
}

export const RetroElementsInspector: React.FC<RetroElementsInspectorProps> = ({
  selectedElement,
  currentTime,
  onUpdateElement,
  onInteractionStart,
}) => {
  const relTime = Math.max(0, Number((currentTime - selectedElement.startTime).toFixed(2)));

  // 1. Taskbar Inspector (Start Menu, Clock, User, Window Tabs)
  if (selectedElement.type === 'taskbar') {
    const tb = selectedElement as TaskbarElement;
    return (
      <div className="inspector-section">
        <div className="inspector-section-title">Retro Taskbar & Start Menu</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#fff', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={Boolean(tb.startMenuOpen)}
              onChange={(e) => {
                onInteractionStart?.();
                onUpdateElement(tb.id, { startMenuOpen: e.target.checked } as any);
              }}
            />
            <span>Open Start Menu Popup</span>
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
            <div>
              <label style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block', marginBottom: '3px' }}>Clock Time</label>
              <input
                type="text"
                className="editor-input"
                value={tb.timeString || '11:45 PM'}
                onChange={(e) => onUpdateElement(tb.id, { timeString: e.target.value } as any)}
              />
            </div>
            <div>
              <label style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block', marginBottom: '3px' }}>Start User Name</label>
              <input
                type="text"
                className="editor-input"
                value={tb.userName || 'Creator'}
                onChange={(e) => onUpdateElement(tb.id, { userName: e.target.value } as any)}
              />
            </div>
          </div>
          <div>
            <label style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block', marginBottom: '3px' }}>Taskbar Window Tabs (comma-separated)</label>
            <input
              type="text"
              className="editor-input"
              value={(tb.activeWindowTitles || ['RetroCut Project', 'Untitled - Notepad']).join(', ')}
              onChange={(e) =>
                onUpdateElement(tb.id, {
                  activeWindowTitles: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                } as any)
              }
            />
          </div>
        </div>
      </div>
    );
  }

  // 2. Extra Retro Window Controls (Live Typewriter Text & Retro Browser URL)
  if (selectedElement.type === 'xp-window') {
    const win = selectedElement as XpWindowElement;
    return (
      <div className="inspector-section">
        <div className="inspector-section-title">Live Window Content & Typewriter</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {win.windowType === 'browser' && (
            <div>
              <label style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block', marginBottom: '3px' }}>Browser Address URL</label>
              <input
                type="text"
                className="editor-input"
                value={win.urlBarText || ''}
                onChange={(e) => onUpdateElement(win.id, { urlBarText: e.target.value } as any)}
                placeholder="http://www.retrocut-studio.net"
              />
            </div>
          )}
          <div>
            <label style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block', marginBottom: '3px' }}>
              Window Text (shown when no content image)
            </label>
            <textarea
              className="editor-input"
              rows={3}
              value={win.contentText || ''}
              onChange={(e) => onUpdateElement(win.id, { contentText: e.target.value, contentImageSrc: e.target.value ? undefined : win.contentImageSrc } as any)}
              placeholder="Type live Notepad text..."
            />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#fff', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={Boolean(win.typewriterEffect)}
              onChange={(e) => onUpdateElement(win.id, { typewriterEffect: e.target.checked } as any)}
            />
            <span>Typewriter Typing Animation</span>
          </label>
          {win.typewriterEffect && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'var(--text-muted)' }}>
                <span>Typing Speed</span>
                <span>{win.typewriterSpeed || 24} chars/sec</span>
              </div>
              <input
                type="range"
                min="6"
                max="70"
                value={win.typewriterSpeed || 24}
                onChange={(e) => onUpdateElement(win.id, { typewriterSpeed: Number(e.target.value) } as any)}
                style={{ width: '100%', accentColor: 'var(--accent)' }}
              />
            </div>
          )}
        </div>
      </div>
    );
  }

  // 3. Video Frame Wrapper Option
  if (selectedElement.type === 'video') {
    const vid = selectedElement as VideoElement;
    return (
      <div className="inspector-section">
        <div className="inspector-section-title">Retro Media Player Frame</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#fff', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={Boolean(vid.windowFramed)}
              onChange={(e) => onUpdateElement(vid.id, { windowFramed: e.target.checked } as any)}
            />
            <span>Wrap Video in Retro Window Frame</span>
          </label>
          {vid.windowFramed && (
            <input
              type="text"
              className="editor-input"
              value={vid.windowTitle || vid.name}
              onChange={(e) => onUpdateElement(vid.id, { windowTitle: e.target.value } as any)}
              placeholder="Media Player Title"
            />
          )}
        </div>
      </div>
    );
  }

  // 4. Cursor Click Ripple Timestamps
  if (selectedElement.type === 'cursor') {
    const cur = selectedElement as CursorElement;
    const clicks = cur.clickTimestamps || [];
    return (
      <div className="inspector-section">
        <div className="inspector-section-title">Cursor Click Ripples</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <button
            type="button"
            className="editor-btn primary"
            style={{ justifyContent: 'center', fontSize: '11px', padding: '5px 8px' }}
            onClick={() => {
              onInteractionStart?.();
              const next = Array.from(new Set([...clicks, relTime])).sort((a, b) => a - b);
              onUpdateElement(cur.id, { clickTimestamps: next, clickEffect: 'ripple' } as any);
            }}
          >
            <MousePointerClick size={13} />
            <span>Add Click Ripple at {relTime.toFixed(2)}s</span>
          </button>
          {clicks.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
              {clicks.map((ct) => (
                <span key={ct} style={{ fontSize: '10px', background: 'var(--bg-input)', border: '1px solid var(--border-color)', borderRadius: '4px', padding: '2px 6px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  {ct.toFixed(2)}s
                  <button
                    type="button"
                    style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: 0 }}
                    onClick={() => onUpdateElement(cur.id, { clickTimestamps: clicks.filter((t) => t !== ct) } as any)}
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 5. Blue Screen of Death (BSOD)
  if (selectedElement.type === 'bsod') {
    const bsod = selectedElement as BsodElement;
    return (
      <div className="inspector-section">
        <div className="inspector-section-title">Blue Screen (BSOD) Properties</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div>
            <label style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block', marginBottom: '3px' }}>Stop Error Code</label>
            <input type="text" className="editor-input" value={bsod.errorCode} onChange={(e) => onUpdateElement(bsod.id, { errorCode: e.target.value } as any)} />
          </div>
          <div>
            <label style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block', marginBottom: '3px' }}>Faulting Driver / Module</label>
            <input type="text" className="editor-input" value={bsod.moduleName} onChange={(e) => onUpdateElement(bsod.id, { moduleName: e.target.value } as any)} />
          </div>
          <div>
            <label style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block', marginBottom: '3px' }}>Header Message</label>
            <textarea className="editor-input" rows={2} value={bsod.headerText} onChange={(e) => onUpdateElement(bsod.id, { headerText: e.target.value } as any)} />
          </div>
          <div>
            <label style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block', marginBottom: '3px' }}>Details</label>
            <textarea className="editor-input" rows={2} value={bsod.detailsText} onChange={(e) => onUpdateElement(bsod.id, { detailsText: e.target.value } as any)} />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#fff', cursor: 'pointer' }}>
            <input type="checkbox" checked={bsod.animateDump !== false} onChange={(e) => onUpdateElement(bsod.id, { animateDump: e.target.checked } as any)} />
            <span>Animate Physical Memory Dump (0% → 100%)</span>
          </label>
        </div>
      </div>
    );
  }

  // 6. File Copy / Progress Dialog
  if (selectedElement.type === 'progress-dialog') {
    const prog = selectedElement as ProgressDialogElement;
    return (
      <div className="inspector-section">
        <div className="inspector-section-title">Progress Dialog Properties</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <input type="text" className="editor-input" value={prog.dialogTitle} onChange={(e) => onUpdateElement(prog.id, { dialogTitle: e.target.value } as any)} placeholder="Dialog Title" />
          <input type="text" className="editor-input" value={prog.actionText} onChange={(e) => onUpdateElement(prog.id, { actionText: e.target.value } as any)} placeholder="Action Text" />
          <input type="text" className="editor-input" value={prog.fromToText} onChange={(e) => onUpdateElement(prog.id, { fromToText: e.target.value } as any)} placeholder="From / To Path" />
          <input type="text" className="editor-input" value={prog.speedText} onChange={(e) => onUpdateElement(prog.id, { speedText: e.target.value } as any)} placeholder="Transfer Speed" />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
            <div>
              <label style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Start % ({prog.progressStart})</label>
              <input type="range" min="0" max="100" value={prog.progressStart} onChange={(e) => onUpdateElement(prog.id, { progressStart: Number(e.target.value) } as any)} style={{ width: '100%' }} />
            </div>
            <div>
              <label style={{ fontSize: '10px', color: 'var(--text-muted)' }}>End % ({prog.progressEnd})</label>
              <input type="range" min="0" max="100" value={prog.progressEnd} onChange={(e) => onUpdateElement(prog.id, { progressEnd: Number(e.target.value) } as any)} style={{ width: '100%' }} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 7. Command Prompt Terminal
  if (selectedElement.type === 'terminal') {
    const term = selectedElement as TerminalElement;
    return (
      <div className="inspector-section">
        <div className="inspector-section-title">Command Prompt Properties</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <input type="text" className="editor-input" value={term.windowTitle} onChange={(e) => onUpdateElement(term.id, { windowTitle: e.target.value } as any)} placeholder="Window Title" />
          <input type="text" className="editor-input" value={term.promptPrefix} onChange={(e) => onUpdateElement(term.id, { promptPrefix: e.target.value } as any)} placeholder="C:\> " />
          <textarea className="editor-input" rows={4} value={term.commandText} onChange={(e) => onUpdateElement(term.id, { commandText: e.target.value } as any)} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
            <div>
              <label style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Text Color</label>
              <input type="color" className="editor-input" style={{ height: '28px', padding: '2px' }} value={term.textColor || '#4ade80'} onChange={(e) => onUpdateElement(term.id, { textColor: e.target.value } as any)} />
            </div>
            <div>
              <label style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Speed ({term.typewriterSpeed || 28} c/s)</label>
              <input type="range" min="8" max="70" value={term.typewriterSpeed || 28} onChange={(e) => onUpdateElement(term.id, { typewriterSpeed: Number(e.target.value) } as any)} style={{ width: '100%' }} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 8. Instant Messenger Chat
  if (selectedElement.type === 'messenger') {
    const msgEl = selectedElement as MessengerElement;
    const msgs = msgEl.messages || [];
    return (
      <div className="inspector-section">
        <div className="inspector-section-title">Instant Messenger Conversation</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
            <input type="text" className="editor-input" value={msgEl.contactName} onChange={(e) => onUpdateElement(msgEl.id, { contactName: e.target.value } as any)} placeholder="Contact Name" />
            <input type="text" className="editor-input" value={msgEl.statusText} onChange={(e) => onUpdateElement(msgEl.id, { statusText: e.target.value } as any)} placeholder="Status" />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {msgs.map((m, idx) => (
              <div key={m.id} style={{ background: 'var(--bg-panel)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '6px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <input
                    type="text"
                    className="editor-input"
                    style={{ flex: 1, fontSize: '10px', padding: '3px 5px' }}
                    value={m.sender}
                    onChange={(e) => {
                      const next = msgs.map((x, i) => (i === idx ? { ...x, sender: e.target.value } : x));
                      onUpdateElement(msgEl.id, { messages: next } as any);
                    }}
                  />
                  <input
                    type="number"
                    step="0.2"
                    min="0"
                    className="editor-input"
                    style={{ width: '54px', fontSize: '10px', padding: '3px 4px' }}
                    value={m.timeOffset}
                    title="Appear time (seconds)"
                    onChange={(e) => {
                      const next = msgs.map((x, i) => (i === idx ? { ...x, timeOffset: Number(e.target.value) || 0 } : x));
                      onUpdateElement(msgEl.id, { messages: next } as any);
                    }}
                  />
                  <button
                    type="button"
                    className="editor-btn"
                    style={{ padding: '2px 4px', color: '#ef4444' }}
                    onClick={() => onUpdateElement(msgEl.id, { messages: msgs.filter((_, i) => i !== idx) } as any)}
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
                <input
                  type="text"
                  className="editor-input"
                  style={{ fontSize: '11px', padding: '4px 6px' }}
                  value={m.text}
                  onChange={(e) => {
                    const next = msgs.map((x, i) => (i === idx ? { ...x, text: e.target.value } : x));
                    onUpdateElement(msgEl.id, { messages: next } as any);
                  }}
                />
              </div>
            ))}
            <button
              type="button"
              className="editor-btn"
              style={{ justifyContent: 'center', fontSize: '11px' }}
              onClick={() => {
                const lastTime = msgs.length > 0 ? msgs[msgs.length - 1].timeOffset + 1.5 : 0.3;
                const isMe = msgs.length % 2 === 1;
                const next = [
                  ...msgs,
                  {
                    id: `m-${Date.now()}`,
                    sender: isMe ? 'Me' : msgEl.contactName || 'Friend',
                    text: 'New message...',
                    timeOffset: Number(lastTime.toFixed(1)),
                    isMe,
                  },
                ];
                onUpdateElement(msgEl.id, { messages: next } as any);
              }}
            >
              <Plus size={12} /> Add Chat Message
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 9. Error Cascade Generator
  if (selectedElement.type === 'error-cascade') {
    const ec = selectedElement as ErrorCascadeElement;
    return (
      <div className="inspector-section">
        <div className="inspector-section-title">Error Cascade Generator</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <input type="text" className="editor-input" value={ec.dialogTitle} onChange={(e) => onUpdateElement(ec.id, { dialogTitle: e.target.value } as any)} placeholder="Error Title" />
          <textarea className="editor-input" rows={2} value={ec.message} onChange={(e) => onUpdateElement(ec.id, { message: e.target.value } as any)} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
            <div>
              <label style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Popups ({ec.count})</label>
              <input type="range" min="2" max="24" value={ec.count} onChange={(e) => onUpdateElement(ec.id, { count: Number(e.target.value) } as any)} style={{ width: '100%' }} />
            </div>
            <div>
              <label style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Cadence ({ec.intervalSec}s)</label>
              <input type="range" min="0.05" max="0.5" step="0.01" value={ec.intervalSec} onChange={(e) => onUpdateElement(ec.id, { intervalSec: Number(e.target.value) } as any)} style={{ width: '100%' }} />
            </div>
            <div>
              <label style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Step X ({ec.stepX}px)</label>
              <input type="range" min="-30" max="35" value={ec.stepX} onChange={(e) => onUpdateElement(ec.id, { stepX: Number(e.target.value) } as any)} style={{ width: '100%' }} />
            </div>
            <div>
              <label style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Step Y ({ec.stepY}px)</label>
              <input type="range" min="-30" max="35" value={ec.stepY} onChange={(e) => onUpdateElement(ec.id, { stepY: Number(e.target.value) } as any)} style={{ width: '100%' }} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
