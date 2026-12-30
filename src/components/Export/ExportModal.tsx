import React, { useState, useEffect, useRef } from 'react';
import {
  Download,
  X,
  Film,
  CheckCircle,
  AlertCircle,
  Crown,
  FolderOpen,
  Sparkles,
} from 'lucide-react';
import { CanvasElement, CompositionSettings } from '../../types/editor';
import {
  exportComposition,
  ExportFormat,
  ExportQuality,
  ExportResult,
  saveExportedBlob,
} from '../../utils/videoExporter';
import { LicenseTier } from '../../utils/licensing';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: CompositionSettings;
  elements: CanvasElement[];
  projectName: string;
  licenseTier: LicenseTier;
  onOpenUpgrade: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  settings,
  elements,
  projectName,
  licenseTier,
  onOpenUpgrade,
}) => {
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<ExportResult | null>(null);
  const [savedPath, setSavedPath] = useState<string | null>(null);

  const [filename, setFilename] = useState(
    projectName.replace(/[^a-zA-Z0-9_-]/g, '_') || 'retrocut_video'
  );
  const [format, setFormat] = useState<ExportFormat>('mp4');
  const [quality, setQuality] = useState<ExportQuality>('high');
  const [exportWidth, setExportWidth] = useState(settings.width);
  const [exportHeight, setExportHeight] = useState(settings.height);
  const [exportFps, setExportFps] = useState(settings.fps);
  const cancelRef = useRef(false);

  useEffect(() => {
    if (isOpen) {
      setExportWidth(settings.width);
      setExportHeight(settings.height);
      setExportFps(licenseTier === 'free' && settings.fps > 30 ? 30 : settings.fps);
      setFilename(projectName.replace(/[^a-zA-Z0-9_-]/g, '_') || 'retrocut_video');
      setResult(null);
      setSavedPath(null);
      setErrorMessage(null);
      setProgress(0);
    }
  }, [isOpen, settings.width, settings.height, settings.fps, projectName, licenseTier]);

  if (!isOpen) return null;

  const isPro = licenseTier === 'pro';
  const totalFrames = Math.round(settings.duration * exportFps);
  const sanitizedName = filename.replace(/[^a-zA-Z0-9_-]/g, '_') || 'retrocut_video';

  const handleResolutionChange = (value: string) => {
    const [w, h] = value.split('x').map(Number);
    if ((w >= 3840 || h >= 2160) && !isPro) {
      onOpenUpgrade();
      return;
    }
    setExportWidth(w);
    setExportHeight(h);
  };

  const handleFpsChange = (fps: number) => {
    if (fps >= 60 && !isPro) {
      onOpenUpgrade();
      return;
    }
    setExportFps(fps);
  };

  const handleStartExport = async () => {
    cancelRef.current = false;
    setExporting(true);
    setErrorMessage(null);
    setResult(null);
    setSavedPath(null);
    setProgress(0);

    try {
      const res = await exportComposition(elements, settings, {
        format,
        width: exportWidth,
        height: exportHeight,
        fps: exportFps,
        quality,
        showFreeBadge: !isPro,
        onProgress: (pct, msg) => {
          setProgress(pct);
          setStatusText(msg);
        },
        isCancelled: () => cancelRef.current,
      });

      setResult(res);
      setStatusText(`Rendered via ${res.encoderUsed}`);
    } catch (err: any) {
      if (err?.message === 'Export cancelled.') {
        setStatusText('Export cancelled.');
        setProgress(0);
      } else {
        setErrorMessage(err?.message || 'Unexpected rendering error occurred.');
        setStatusText('Export failed.');
      }
    } finally {
      setExporting(false);
    }
  };

  const handleSaveFile = async () => {
    if (!result) return;
    const saved = await saveExportedBlob(result.blob, sanitizedName, result.extension);
    if (saved.savedPath) {
      setSavedPath(saved.savedPath);
    }
  };

  const handleRevealInExplorer = async () => {
    if (!savedPath) return;
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      await invoke('reveal_in_explorer', { path: savedPath });
    } catch {}
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.78)',
        backdropFilter: 'blur(6px)',
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
      onClick={() => { if (!exporting) onClose(); }}
    >
      <div
        style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-color)',
          borderRadius: '12px',
          width: '100%',
          maxWidth: '580px',
          padding: '24px',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.85)',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div className="brand-icon-chip" style={{ width: '30px', height: '30px' }}>
              <Film size={16} />
            </div>
            <div>
              <h2 style={{ fontSize: '15px', fontWeight: 600, color: '#fff' }}>Export RetroCut Video</h2>
              <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                Deterministic offline MP4 (H.264/AAC), Animated GIF, or WebM — zero external CLI required
              </p>
            </div>
          </div>
          <button
            className="editor-btn"
            style={{ padding: '4px', border: 'none', background: 'transparent' }}
            onClick={() => { if (!exporting) onClose(); }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Settings Form */}
        {!exporting && !result && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {/* Format Tabs */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              {[
                { id: 'mp4' as const, label: 'MP4 Video', desc: 'H.264 + AAC (Best)' },
                { id: 'gif' as const, label: 'Animated GIF', desc: 'Memes & Discord' },
                { id: 'webm' as const, label: 'WebM Video', desc: 'VP9 / Web' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFormat(opt.id)}
                  style={{
                    padding: '10px',
                    borderRadius: '8px',
                    border: `1px solid ${format === opt.id ? 'var(--accent)' : 'var(--border-color)'}`,
                    background: format === opt.id ? 'rgba(59, 130, 246, 0.14)' : 'var(--bg-panel)',
                    color: '#fff',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ fontSize: '12px', fontWeight: 600 }}>{opt.label}</div>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>{opt.desc}</div>
                </button>
              ))}
            </div>

            {/* Output File Name */}
            <div>
              <label style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                Output File Name
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <input
                  type="text"
                  value={filename}
                  onChange={(e) => setFilename(e.target.value)}
                  className="editor-select"
                  style={{ flex: 1, padding: '7px 10px', fontSize: '12px' }}
                />
                <span style={{ fontSize: '12px', color: 'var(--text-dim)', fontFamily: 'JetBrains Mono, monospace' }}>
                  .{format}
                </span>
              </div>
            </div>

            {/* Resolution, FPS, Quality */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.8fr 1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                  Resolution
                </label>
                <select
                  className="editor-select"
                  style={{ width: '100%', padding: '7px 8px' }}
                  value={`${exportWidth}x${exportHeight}`}
                  onChange={(e) => handleResolutionChange(e.target.value)}
                >
                  <option value="1920x1080">1920 × 1080 (1080p 16:9)</option>
                  <option value="1280x720">1280 × 720 (720p 16:9)</option>
                  <option value="1080x1920">1080 × 1920 (9:16 Reels/Shorts)</option>
                  <option value="1080x1080">1080 × 1080 (1:1 Square)</option>
                  <option value="1024x768">1024 × 768 (Retro CRT 4:3)</option>
                  <option value="800x600">800 × 600 (Classic 4:3)</option>
                  <option value="3840x2160">3840 × 2160 (4K UHD) {!isPro ? '★ Pro' : ''}</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                  Framerate
                </label>
                <select
                  className="editor-select"
                  style={{ width: '100%', padding: '7px 8px' }}
                  value={exportFps}
                  onChange={(e) => handleFpsChange(Number(e.target.value))}
                >
                  <option value="24">24 FPS</option>
                  <option value="30">30 FPS</option>
                  <option value="60">60 FPS {!isPro ? '★ Pro' : ''}</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>
                  Quality
                </label>
                <select
                  className="editor-select"
                  style={{ width: '100%', padding: '7px 8px' }}
                  value={quality}
                  onChange={(e) => setQuality(e.target.value as ExportQuality)}
                >
                  <option value="standard">Standard</option>
                  <option value="high">High</option>
                  <option value="ultra">Ultra</option>
                </select>
              </div>
            </div>

            {/* Free vs Pro notice */}
            {!isPro && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  background: 'rgba(245, 158, 11, 0.08)',
                  border: '1px solid rgba(245, 158, 11, 0.28)',
                  fontSize: '11px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#fcd34d' }}>
                  <Sparkles size={15} />
                  <span>Free tier exports full 1080p MP4 with a tiny corner badge. Unlock Pro ($7.99 once) for clean 4K/60fps!</span>
                </div>
                <button
                  type="button"
                  className="editor-btn"
                  style={{ padding: '4px 10px', fontSize: '11px', borderColor: '#f59e0b', color: '#fcd34d', flexShrink: 0 }}
                  onClick={onOpenUpgrade}
                >
                  <Crown size={12} /> Go Pro
                </button>
              </div>
            )}
          </div>
        )}

        {/* Error */}
        {errorMessage && (
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '12px', borderRadius: '6px', color: '#ef4444', fontSize: '12px' }}>
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <span style={{ fontWeight: 600, display: 'block' }}>Render Error</span>
              <span style={{ color: 'var(--text-muted)', display: 'block', marginTop: '2px' }}>{errorMessage}</span>
            </div>
          </div>
        )}

        {/* Progress */}
        {exporting && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', background: 'var(--bg-panel)', padding: '14px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
              <span style={{ color: 'var(--text-main)', fontWeight: 500 }}>{statusText}</span>
              <span style={{ color: 'var(--accent)', fontWeight: 600 }}>{progress}%</span>
            </div>
            <div style={{ height: '8px', background: 'var(--bg-input)', borderRadius: '4px', overflow: 'hidden' }}>
              <div
                style={{
                  height: '100%',
                  width: `${progress}%`,
                  background: 'linear-gradient(90deg, #3b82f6, #10b981)',
                  transition: 'width 0.15s ease',
                }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-dim)' }}>
              <span>Target: {exportWidth}×{exportHeight} @ {exportFps}fps ({format.toUpperCase()})</span>
              <span>{totalFrames} frames • {settings.duration}s</span>
            </div>
          </div>
        )}

        {/* Complete */}
        {result && !exporting && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '14px', borderRadius: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#10b981' }}>
                <CheckCircle size={18} />
                <span style={{ fontWeight: 600, fontSize: '13px' }}>Render Complete!</span>
              </div>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace' }}>
                {formatFileSize(result.blob.size)}
              </span>
            </div>
            <p style={{ fontSize: '11px', color: 'var(--text-muted)', lineHeight: 1.4 }}>
              Encoder: <strong style={{ color: 'var(--text-main)' }}>{result.encoderUsed}</strong>
              {savedPath ? ` • Saved to ${savedPath}` : ''}
            </p>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="editor-btn primary"
                style={{ flex: 1, justifyContent: 'center', padding: '9px' }}
                onClick={handleSaveFile}
              >
                <Download size={15} />
                <span>Save {sanitizedName}.{result.extension}</span>
              </button>
              {savedPath && (
                <button
                  type="button"
                  className="editor-btn"
                  style={{ padding: '9px 12px' }}
                  onClick={handleRevealInExplorer}
                >
                  <FolderOpen size={15} />
                  <span>Open Folder</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
          <button
            className="editor-btn"
            onClick={() => {
              if (exporting) cancelRef.current = true;
              else onClose();
            }}
          >
            {exporting ? 'Cancel Export' : 'Close'}
          </button>
          {!result && (
            <button
              className="editor-btn primary"
              onClick={handleStartExport}
              disabled={exporting}
              style={{ minWidth: '140px', justifyContent: 'center' }}
            >
              <Download size={14} />
              <span>{exporting ? 'Rendering...' : `Export ${format.toUpperCase()}`}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
