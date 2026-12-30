import React, { useRef, useState, useEffect } from 'react';
import {
  CanvasElement,
  CompositionSettings,
  XpWindowElement,
  WallpaperElement,
  ImageViewerElement,
  DialogElement,
  DesktopIconElement,
  TextElement,
  CursorElement,
  VideoElement,
  AssistantElement,
  TaskbarElement,
  BsodElement,
  ProgressDialogElement,
  TerminalElement,
  MessengerElement,
  ErrorCascadeElement,
  RetroTheme,
} from '../../types/editor';
import { XpWindowFrame } from '../XpAssets/XpWindowFrame';
import { XpImageViewer } from '../XpAssets/XpImageViewer';
import { XpWallpaper } from '../XpAssets/XpWallpaper';
import { XpDialog } from '../XpAssets/XpDialog';
import { XpDesktopIcon } from '../XpAssets/XpDesktopIcon';
import { XpTextOverlay } from '../XpAssets/XpTextOverlay';
import { XpCursor } from '../XpAssets/XpCursor';
import { XpAssistant } from '../XpAssets/XpAssistant';
import { XpTaskbar } from '../XpAssets/XpTaskbar';
import { XpBsod } from '../XpAssets/XpBsod';
import { XpProgressDialog } from '../XpAssets/XpProgressDialog';
import { XpTerminal } from '../XpAssets/XpTerminal';
import { XpMessenger } from '../XpAssets/XpMessenger';
import { XpErrorCascade } from '../XpAssets/XpErrorCascade';
import { XpTransformBox } from '../XpAssets/XpTransformBox';
import { XpTitlebarButtons } from '../XpAssets/XpTitlebarButtons';
import { ZoomIn, ZoomOut, Maximize2, Tv } from 'lucide-react';
import {
  getAnimatedElementProps,
  getTransitionedElementProps,
  addOrUpdateKeyframe,
  evaluateAudioVolume,
} from '../../utils/keyframeAnimation';
import { getThemePalette, RETRO_THEMES, XP_ICON_PATHS } from '../../utils/xpAssets';
import { LicenseTier } from '../../utils/licensing';

interface CanvasStageProps {
  elements: CanvasElement[];
  currentTime: number;
  settings: CompositionSettings;
  selectedElementId: string | null;
  previewZoom: number;
  isPlaying?: boolean;
  isMuted?: boolean;
  licenseTier?: LicenseTier;
  onUpdateSettings?: (newSettings: Partial<CompositionSettings>) => void;
  onOpenUpgrade?: () => void;
  onSelectElement: (id: string | null) => void;
  onUpdateElement: (id: string, updates: Partial<CanvasElement>) => void;
  onZoomChange: (zoom: number) => void;
  onInteractionStart?: () => void;
  onSeek?: (time: number) => void;
}

/**
 * Timeline-synced video preview supporting mediaOffset, preview audio volume,
 * and optional Retro Media Player window frame!
 */
const SyncedVideo: React.FC<{
  element: VideoElement;
  currentTime: number;
  isPlaying: boolean;
  isMuted: boolean;
  theme?: RetroTheme;
  onRelink: (src: string) => void;
}> = ({ element, currentTime, isPlaying, isMuted, theme = 'luna-blue', onRelink }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [failed, setFailed] = useState(false);
  const relTime = Math.max(0, currentTime - element.startTime) + (element.mediaOffset || 0);
  const pal = getThemePalette(theme);

  useEffect(() => {
    setFailed(false);
  }, [element.videoSrc, element.id]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || failed) return;
    try {
      const vol = isMuted ? 0 : evaluateAudioVolume(element, currentTime);
      v.muted = isMuted || vol <= 0.001;
      v.volume = Math.max(0, Math.min(1, vol));

      const srcDur = isFinite(v.duration) && v.duration > 0 ? v.duration : element.duration;
      const target = element.loop && srcDur > 0 ? relTime % srcDur : Math.min(relTime, Math.max(0, srcDur - 0.05));

      if (isPlaying) {
        if (v.readyState >= 1 && Math.abs(v.currentTime - target) > 0.35) {
          v.currentTime = target;
        }
        if (v.paused) {
          v.play().catch(() => {});
        }
      } else {
        if (!v.paused) v.pause();
        if (v.readyState >= 1 && Math.abs(v.currentTime - target) > 0.08) {
          v.currentTime = target;
        }
      }
    } catch {}
  }, [currentTime, isPlaying, isMuted, failed, relTime, element]);

  const isBlob = (element.videoSrc || '').startsWith('blob:');

  const innerVideo = (
    <div style={{ width: '100%', height: '100%', position: 'relative', background: '#000' }}>
      {!failed ? (
        <video
          key={`${element.id}:${element.videoSrc || 'none'}`}
          ref={videoRef}
          src={element.videoSrc}
          style={{
            width: '100%',
            height: '100%',
            objectFit: element.fitMode || 'contain',
            display: 'block',
            pointerEvents: 'none',
            background: '#000',
          }}
          playsInline
          preload="auto"
          loop={element.loop}
          onError={() => setFailed(true)}
        />
      ) : (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            background: '#1c2530',
            border: '1px dashed #3b82f6',
            color: '#9fb3c8',
            fontSize: '11px',
            textAlign: 'center',
            padding: '8px',
            pointerEvents: 'auto',
          }}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          <span>{isBlob ? 'Video file unlinked.' : 'Video could not be loaded.'}</span>
          <button
            type="button"
            className="editor-btn primary"
            style={{ fontSize: '11px', padding: '4px 10px' }}
            onClick={() => fileRef.current?.click()}
          >
            Relink Video File
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="video/mp4,video/webm"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onRelink(URL.createObjectURL(f));
              e.target.value = '';
            }}
          />
        </div>
      )}
    </div>
  );

  if (!element.windowFramed) return innerVideo;

  return (
    <div className="xp-window-chrome" style={{ width: '100%', height: '100%', borderColor: pal.borderColor, background: pal.windowBg }}>
      <div
        className="xp-titlebar"
        style={{
          background: `linear-gradient(180deg, ${pal.titleActiveTop} 0%, ${pal.titleActiveMid} 18%, ${pal.titleActiveTop} 55%, ${pal.titleActiveBottom} 100%)`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflow: 'hidden' }}>
          <img src={XP_ICON_PATHS['media-player']} alt="" style={{ width: '14px', height: '14px' }} />
          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {element.windowTitle || element.name || 'Retro Media Player'}
          </span>
        </div>
        <XpTitlebarButtons showMinMax />
      </div>
      <div style={{ flex: 1, minHeight: 0 }}>{innerVideo}</div>
    </div>
  );
};

export const CanvasStage: React.FC<CanvasStageProps> = ({
  elements,
  currentTime,
  settings,
  selectedElementId,
  previewZoom,
  isPlaying,
  isMuted,
  licenseTier = 'free',
  onUpdateSettings,
  onOpenUpgrade,
  onSelectElement,
  onUpdateElement,
  onZoomChange,
  onInteractionStart,
  onSeek,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number; elX: number; elY: number; elW: number; elH: number } | null>(null);
  const [snapGuides, setSnapGuides] = useState<{ v: number | null; h: number | null }>({ v: null, h: null });

  const [resizing, setResizing] = useState<{
    handle: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  let visibleElements = elements
    .filter((el) => {
      if (el.type === 'wallpaper' && el.startTime === 0) return el.visible && currentTime >= 0;
      if (el.type === 'taskbar' && el.startTime === 0) return el.visible && currentTime >= 0;
      const isTimeActive = currentTime >= el.startTime - 0.001 && currentTime <= el.startTime + el.duration + 0.001;
      return el.visible && isTimeActive;
    })
    .sort((a, b) => a.zIndex - b.zIndex);

  const activeCursors = visibleElements.filter((el) => el.type === 'cursor');
  if (activeCursors.length > 1) {
    const topCursor = activeCursors[activeCursors.length - 1];
    visibleElements = visibleElements.filter((el) => el.type !== 'cursor' || el.id === topCursor.id);
  }

  const selectedElement = elements.find((el) => el.id === selectedElementId);

  const handleMouseDown = (e: React.MouseEvent, element: CanvasElement) => {
    if (element.locked) return;
    e.stopPropagation();
    onInteractionStart?.();
    onSelectElement(element.id);

    const anim = getAnimatedElementProps(element, currentTime);
    setIsDragging(true);
    setDragStart({
      x: e.clientX,
      y: e.clientY,
      elX: anim.x,
      elY: anim.y,
      elW: anim.width,
      elH: anim.height,
    });
  };

  const handleResizeStart = (handle: string, e: React.MouseEvent, element: CanvasElement) => {
    if (element.locked) return;
    e.stopPropagation();
    onInteractionStart?.();
    onSelectElement(element.id);

    const anim = getAnimatedElementProps(element, currentTime);
    setResizing({
      handle,
      startX: e.clientX,
      startY: e.clientY,
      origX: anim.x,
      origY: anim.y,
      origW: anim.width,
      origH: anim.height,
    });
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current || !selectedElement) return;
      const rect = containerRef.current.getBoundingClientRect();

      if (isDragging && dragStart) {
        const deltaX = ((e.clientX - dragStart.x) / rect.width) * 100;
        const deltaY = ((e.clientY - dragStart.y) / rect.height) * 100;

        let newXVal = Math.max(-20, Math.min(100, dragStart.elX + deltaX));
        let newYVal = Math.max(-20, Math.min(100, dragStart.elY + deltaY));

        // Magnetic canvas center & edge alignment snapping (hold Alt to bypass)
        let vGuide: number | null = null;
        let hGuide: number | null = null;
        if (!e.altKey) {
          const cx = newXVal + dragStart.elW / 2;
          const cy = newYVal + dragStart.elH / 2;
          if (Math.abs(cx - 50) < 1.5) {
            newXVal = 50 - dragStart.elW / 2;
            vGuide = 50;
          } else if (Math.abs(newXVal) < 1.2) {
            newXVal = 0;
            vGuide = 0;
          }
          if (Math.abs(cy - 50) < 1.5) {
            newYVal = 50 - dragStart.elH / 2;
            hGuide = 50;
          } else if (Math.abs(newYVal) < 1.2) {
            newYVal = 0;
            hGuide = 0;
          }
        }
        setSnapGuides({ v: vGuide, h: hGuide });

        const elTime = Math.max(0, Math.min(selectedElement.duration, currentTime - selectedElement.startTime));
        let updatedKeyframes = selectedElement.keyframes;
        if (updatedKeyframes && updatedKeyframes.length > 0) {
          let updatedEl = addOrUpdateKeyframe(selectedElement, 'x', elTime, Number(newXVal.toFixed(2)));
          updatedEl = addOrUpdateKeyframe(updatedEl, 'y', elTime, Number(newYVal.toFixed(2)));
          updatedKeyframes = updatedEl.keyframes;
        }

        const firstKfX = updatedKeyframes?.filter((k) => k.property === 'x').sort((a, b) => a.time - b.time)[0];
        const firstKfY = updatedKeyframes?.filter((k) => k.property === 'y').sort((a, b) => a.time - b.time)[0];

        onUpdateElement(selectedElement.id, {
          x: firstKfX ? firstKfX.value : Number(newXVal.toFixed(2)),
          y: firstKfY ? firstKfY.value : Number(newYVal.toFixed(2)),
          ...(updatedKeyframes ? { keyframes: updatedKeyframes } : {}),
        });
      }

      if (resizing) {
        const deltaX = ((e.clientX - resizing.startX) / rect.width) * 100;
        const deltaY = ((e.clientY - resizing.startY) / rect.height) * 100;

        let newX = resizing.origX;
        let newY = resizing.origY;
        let newW = resizing.origW;
        let newH = resizing.origH;
        const minSize = 6;
        const handle = resizing.handle;

        if (handle.includes('e')) newW = Math.max(minSize, resizing.origW + deltaX);
        else if (handle.includes('w')) {
          const clampedDeltaX = Math.min(resizing.origW - minSize, deltaX);
          newX = resizing.origX + clampedDeltaX;
          newW = resizing.origW - clampedDeltaX;
        }

        if (handle.includes('s')) newH = Math.max(minSize, resizing.origH + deltaY);
        else if (handle.includes('n')) {
          const clampedDeltaY = Math.min(resizing.origH - minSize, deltaY);
          newY = resizing.origY + clampedDeltaY;
          newH = resizing.origH - clampedDeltaY;
        }

        const elTime = Math.max(0, Math.min(selectedElement.duration, currentTime - selectedElement.startTime));
        let updatedKeyframes = selectedElement.keyframes;
        if (updatedKeyframes && updatedKeyframes.length > 0) {
          let updatedEl = addOrUpdateKeyframe(selectedElement, 'x', elTime, Number(newX.toFixed(2)));
          updatedEl = addOrUpdateKeyframe(updatedEl, 'y', elTime, Number(newY.toFixed(2)));
          updatedEl = addOrUpdateKeyframe(updatedEl, 'width', elTime, Number(newW.toFixed(2)));
          updatedEl = addOrUpdateKeyframe(updatedEl, 'height', elTime, Number(newH.toFixed(2)));
          updatedKeyframes = updatedEl.keyframes;
        }

        const firstResizeKfX = updatedKeyframes?.filter((k) => k.property === 'x').sort((a, b) => a.time - b.time)[0];
        const firstResizeKfY = updatedKeyframes?.filter((k) => k.property === 'y').sort((a, b) => a.time - b.time)[0];
        const firstResizeKfW = updatedKeyframes?.filter((k) => k.property === 'width').sort((a, b) => a.time - b.time)[0];
        const firstResizeKfH = updatedKeyframes?.filter((k) => k.property === 'height').sort((a, b) => a.time - b.time)[0];

        onUpdateElement(selectedElement.id, {
          x: firstResizeKfX ? firstResizeKfX.value : Number(newX.toFixed(2)),
          y: firstResizeKfY ? firstResizeKfY.value : Number(newY.toFixed(2)),
          width: firstResizeKfW ? firstResizeKfW.value : Number(newW.toFixed(2)),
          height: firstResizeKfH ? firstResizeKfH.value : Number(newH.toFixed(2)),
          ...(updatedKeyframes ? { keyframes: updatedKeyframes } : {}),
        });
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setDragStart(null);
      setResizing(null);
      setSnapGuides({ v: null, h: null });
    };

    if (isDragging || resizing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragStart, resizing, selectedElement, onUpdateElement, currentTime]);

  const crt = settings.crtFilter;
  const crtEnabled = Boolean(crt?.enabled);
  const theme = settings.theme || 'luna-blue';
  const isPro = licenseTier === 'pro';

  const handleThemeChange = (nextTheme: RetroTheme) => {
    const pal = RETRO_THEMES[nextTheme];
    if (pal?.proOnly && !isPro) {
      onOpenUpgrade?.();
      return;
    }
    onUpdateSettings?.({ theme: nextTheme });
  };

  const handleToggleCrt = () => {
    if (!crtEnabled && !isPro) {
      onOpenUpgrade?.();
      return;
    }
    const prev = crt || {
      enabled: false,
      scanlines: 0.45,
      vignette: 0.38,
      chromaticAberration: 0.25,
      noise: 0.2,
    };
    onUpdateSettings?.({ crtFilter: { ...prev, enabled: !prev.enabled } });
  };

  return (
    <div className="stage-viewport-wrapper" onClick={() => onSelectElement(null)}>
      {/* Centered Floating Acrylic Stage Pill */}
      <div className="stage-acrylic-pill" onClick={(e) => e.stopPropagation()}>
        <select
          className="pill-select"
          value={`${settings.width}x${settings.height}`}
          onChange={(e) => {
            const [w, h] = e.target.value.split('x').map(Number);
            const ratio = w / h;
            const aspect: CompositionSettings['aspectRatio'] =
              ratio > 1.5 ? '16:9' : ratio < 0.8 ? '9:16' : Math.abs(ratio - 1) < 0.05 ? '1:1' : '4:3';
            onUpdateSettings?.({ width: w, height: h, aspectRatio: aspect });
          }}
          title="Canvas Aspect Ratio & Resolution"
        >
          <option value="1920x1080">16:9 1080p</option>
          <option value="1280x720">16:9 720p</option>
          <option value="1080x1920">9:16 Vertical</option>
          <option value="1080x1080">1:1 Square</option>
          <option value="1024x768">4:3 CRT</option>
          <option value="800x600">4:3 Retro</option>
        </select>

        <span className="pill-divider" />

        <select
          className="pill-select"
          value={theme}
          onChange={(e) => handleThemeChange(e.target.value as RetroTheme)}
          title="Retro Desktop Theme"
        >
          {Object.values(RETRO_THEMES).map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}{t.proOnly && !isPro ? ' ★' : ''}
            </option>
          ))}
        </select>

        <button
          type="button"
          className={`pill-btn ${crtEnabled ? 'active' : ''}`}
          onClick={handleToggleCrt}
          title={isPro ? 'Toggle Retro CRT Scanlines & Vignette' : 'Retro CRT Filter (RetroCut Pro)'}
        >
          <Tv size={12} />
          <span>CRT FX</span>
        </button>

        <span className="pill-divider" />

        <select
          className="pill-select"
          value={settings.fps || 30}
          onChange={(e) => onUpdateSettings?.({ fps: Number(e.target.value) })}
          title="Project Frame Rate"
        >
          <option value="24">24 fps</option>
          <option value="30">30 fps</option>
          <option value="60">60 fps</option>
        </select>
        <span
          style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace', padding: '0 3px' }}
          title="Total composition duration"
        >
          {settings.duration.toFixed(0)}s
        </span>

        <span className="pill-divider" />

        <button
          type="button"
          className="pill-btn"
          style={{ padding: '3px 5px' }}
          onClick={() => onZoomChange(Math.max(0.4, previewZoom - 0.1))}
          title="Zoom Out"
        >
          <ZoomOut size={12} />
        </button>
        <span style={{ fontSize: '11px', color: 'var(--text-main)', minWidth: '34px', textAlign: 'center', fontFamily: 'JetBrains Mono, monospace' }}>
          {Math.round(previewZoom * 100)}%
        </span>
        <button
          type="button"
          className="pill-btn"
          style={{ padding: '3px 5px' }}
          onClick={() => onZoomChange(Math.min(1.5, previewZoom + 0.1))}
          title="Zoom In"
        >
          <ZoomIn size={12} />
        </button>
        <button
          type="button"
          className="pill-btn"
          style={{ padding: '3px 5px' }}
          onClick={() => onZoomChange(1)}
          title="Reset Zoom"
        >
          <Maximize2 size={12} />
        </button>
      </div>

      {/* Video Canvas Frame */}
      <div
        className="video-canvas-container"
        ref={containerRef}
        style={{
          aspectRatio: `${settings.width} / ${settings.height}`,
          height: settings.height >= settings.width ? '92%' : undefined,
          width: settings.height >= settings.width ? 'auto' : '100%',
          maxHeight: '92%',
          maxWidth: settings.height >= settings.width ? '92%' : '860px',
          transform: `scale(${previewZoom})`,
          transformOrigin: 'center center',
          transition: isDragging || resizing ? 'none' : 'transform 0.1s ease',
        }}
      >
        <div className="canvas-scene">
          {visibleElements.map((el) => {
            const isSelected = el.id === selectedElementId;
            const base = getAnimatedElementProps(el, currentTime);
            const full = getTransitionedElementProps(el, currentTime);
            const anim = el.type === 'assistant' ? { ...full, opacity: base.opacity } : full;

            return (
              <div
                key={el.id}
                className={`canvas-element ${isSelected ? 'selected' : ''}`}
                style={{
                  left: `${anim.x}%`,
                  top: `${anim.y}%`,
                  width: `${anim.width}%`,
                  height: `${anim.height}%`,
                  zIndex: el.zIndex,
                  opacity: anim.opacity,
                  transform: anim.rotation ? `rotate(${anim.rotation}deg)` : undefined,
                  transformOrigin: 'center center',
                  cursor: el.locked ? 'not-allowed' : 'move',
                }}
                onMouseDown={(e) => handleMouseDown(e, el)}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectElement(el.id);
                }}
              >
                {el.type === 'wallpaper' && <XpWallpaper element={el as WallpaperElement} isSelected={isSelected} />}
                {el.type === 'xp-window' && <XpWindowFrame element={el as XpWindowElement} isSelected={isSelected} currentTime={currentTime} theme={theme} />}
                {el.type === 'image-viewer' && (
                  <XpImageViewer element={el as ImageViewerElement} isSelected={isSelected} theme={theme} onUpdateProps={(updates) => onUpdateElement(el.id, updates)} />
                )}
                {el.type === 'dialog' && <XpDialog element={el as DialogElement} isSelected={isSelected} theme={theme} />}
                {el.type === 'desktop-icon' && <XpDesktopIcon element={el as DesktopIconElement} isSelected={isSelected} />}
                {el.type === 'text' && <XpTextOverlay element={el as TextElement} isSelected={isSelected} />}
                {el.type === 'cursor' && <XpCursor element={el as CursorElement} isSelected={isSelected} currentTime={currentTime} />}
                {el.type === 'taskbar' && <XpTaskbar element={el as TaskbarElement} theme={theme} />}
                {el.type === 'video' && (
                  <SyncedVideo
                    element={el as VideoElement}
                    currentTime={currentTime}
                    isPlaying={isPlaying ?? false}
                    isMuted={isMuted ?? false}
                    theme={theme}
                    onRelink={(src) => onUpdateElement(el.id, { videoSrc: src } as any)}
                  />
                )}
                {el.type === 'assistant' && <XpAssistant element={el as AssistantElement} isSelected={isSelected} currentTime={currentTime} />}
                {el.type === 'bsod' && <XpBsod element={el as BsodElement} currentTime={currentTime} />}
                {el.type === 'progress-dialog' && <XpProgressDialog element={el as ProgressDialogElement} isSelected={isSelected} currentTime={currentTime} theme={theme} />}
                {el.type === 'terminal' && <XpTerminal element={el as TerminalElement} isSelected={isSelected} currentTime={currentTime} theme={theme} />}
                {el.type === 'messenger' && <XpMessenger element={el as MessengerElement} isSelected={isSelected} currentTime={currentTime} theme={theme} />}
                {el.type === 'error-cascade' && <XpErrorCascade element={el as ErrorCascadeElement} isSelected={isSelected} currentTime={currentTime} theme={theme} />}

                {isSelected && !el.locked && (
                  <XpTransformBox element={el} onResizeStart={(handle, e) => handleResizeStart(handle, e, el)} />
                )}
              </div>
            );
          })}

          {/* Alignment Snapping Guides */}
          {snapGuides.v !== null && (
            <div style={{ position: 'absolute', left: `${snapGuides.v}%`, top: 0, bottom: 0, width: '1px', background: '#38bdf8', boxShadow: '0 0 6px #38bdf8', zIndex: 95, pointerEvents: 'none' }} />
          )}
          {snapGuides.h !== null && (
            <div style={{ position: 'absolute', top: `${snapGuides.h}%`, left: 0, right: 0, height: '1px', background: '#38bdf8', boxShadow: '0 0 6px #38bdf8', zIndex: 95, pointerEvents: 'none' }} />
          )}

          {/* Live CRT Post-FX Preview Overlay */}
          {crt?.enabled && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                pointerEvents: 'none',
                zIndex: 92,
                backgroundImage:
                  crt.scanlines > 0
                    ? `repeating-linear-gradient(to bottom, rgba(0,0,0,${(crt.scanlines * 0.35).toFixed(2)}) 0px, rgba(0,0,0,${(crt.scanlines * 0.35).toFixed(2)}) 1px, transparent 1px, transparent 3px)`
                    : undefined,
                boxShadow:
                  crt.vignette > 0
                    ? `inset 0 0 ${Math.round(crt.vignette * 90)}px rgba(0, 0, 0, ${(crt.vignette * 0.75).toFixed(2)})`
                    : undefined,
              }}
            />
          )}

          {/* Cursor Movement Trajectory Path & Waypoints */}
          {elements
            .filter((el): el is CursorElement => {
              if (el.type !== 'cursor') return false;
              const isSelected = el.id === selectedElementId;
              const hasPosKf = (el.keyframes || []).some((k) => k.property === 'x' || k.property === 'y');
              if (el.showMovementPath === false) return false;
              return isSelected || hasPosKf || el.showMovementPath === true;
            })
            .map((cursorEl) => {
              const isSelected = cursorEl.id === selectedElementId;
              const numSamples = 40;
              const trajectoryPoints: { x: number; y: number }[] = [];
              for (let i = 0; i <= numSamples; i++) {
                const sampleTime = cursorEl.startTime + (i / numSamples) * cursorEl.duration;
                const animPos = getAnimatedElementProps(cursorEl, sampleTime);
                trajectoryPoints.push({ x: animPos.x, y: animPos.y });
              }
              const pathD = trajectoryPoints
                .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`)
                .join(' ');
              const distinctTimes = Array.from(
                new Set((cursorEl.keyframes || []).filter((k) => k.property === 'x' || k.property === 'y').map((k) => k.time))
              ).sort((a, b) => a - b);
              const waypointTimes = distinctTimes.length > 0 ? distinctTimes : [0];

              return (
                <React.Fragment key={`trajectory-${cursorEl.id}`}>
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: isSelected ? 85 : 65, overflow: 'visible' }}
                  >
                    <path
                      d={pathD}
                      fill="none"
                      stroke={isSelected ? '#3b82f6' : '#38bdf8'}
                      strokeWidth="2.2"
                      strokeDasharray="4 3"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                  {waypointTimes.map((relTime, idx) => {
                    const pos = getAnimatedElementProps(cursorEl, cursorEl.startTime + relTime);
                    const isPlayheadNear = Math.abs(currentTime - (cursorEl.startTime + relTime)) < 0.12;
                    return (
                      <div
                        key={`wp-${cursorEl.id}-${idx}`}
                        style={{ position: 'absolute', left: `${pos.x}%`, top: `${pos.y}%`, transform: 'translate(-50%, -50%)', zIndex: 90, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectElement(cursorEl.id);
                          onSeek?.(cursorEl.startTime + relTime);
                        }}
                      >
                        <div style={{ width: isPlayheadNear ? '13px' : '9px', height: isPlayheadNear ? '13px' : '9px', borderRadius: '50%', background: isPlayheadNear ? '#f59e0b' : '#3b82f6', border: '2px solid #fff' }} />
                      </div>
                    );
                  })}
                </React.Fragment>
              );
            })}
        </div>
      </div>
    </div>
  );
};
