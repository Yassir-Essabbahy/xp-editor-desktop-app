import React, { useState } from 'react';
import {
  Image as ImageIcon,
  MousePointer,
  Layers,
  Music,
  Video,
  Volume2,
  Upload,
  AlertCircle,
  Plus,
  Monitor,
  Maximize2,
  Terminal,
  MessageCircle,
  AlertOctagon,
  Download,
  Copy,
  Crown,
  Search,
} from 'lucide-react';
import { CanvasElement, ProjectAsset } from '../../types/editor';
import { pickImageFile, processImageFile, extractFriendlyName } from '../../utils/filePicker';
import { XP_SOUNDS, XP_WALLPAPERS, SAMPLE_ART, XP_ASSISTANT_POSE_MAP, XP_ICON_PATHS, playXpSound } from '../../utils/xpAssets';
import { LicenseTier } from '../../utils/licensing';

interface AssetLibraryProps {
  mode?: 'presets' | 'media' | 'audio';
  onAddElement: (element: Partial<CanvasElement>) => void;
  projectAssets?: ProjectAsset[];
  onImportAsset?: (asset: ProjectAsset) => void;
  onSetWallpaper?: (src: string) => void;
  licenseTier?: LicenseTier;
  onOpenUpgrade?: () => void;
}

export const AssetLibrary: React.FC<AssetLibraryProps> = ({
  mode,
  onAddElement,
  projectAssets = [],
  onImportAsset,
  onSetWallpaper,
  licenseTier = 'free',
  onOpenUpgrade,
}) => {
  const [internalTab, setInternalTab] = useState<'presets' | 'media' | 'audio'>('presets');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | 'Apps' | 'Dialogs' | 'FX' | 'Desktop'>('All');
  const [isDraggingOver, setIsDraggingOver] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const subTab = mode ?? internalTab;
  const isPro = licenseTier === 'pro';

  const xpPresets = [
    // --- NEW COMPLETE RETRO ELEMENTS ---
    {
      id: 'error-cascade-preset',
      title: 'Error Cascade Trail',
      category: 'Retro FX ★',
      preview: '',
      proOnly: true,
      type: 'error-cascade' as const,
      defaultProps: {
        name: 'Frozen Error Cascade',
        type: 'error-cascade' as const,
        dialogTitle: 'Task Failed Successfully',
        message: 'An unexpected error occurred while displaying the previous error.',
        iconType: 'error' as const,
        count: 12,
        stepX: 16,
        stepY: 14,
        intervalSec: 0.14,
        width: 34,
        height: 24,
        x: 18,
        y: 14,
      },
    },
    {
      id: 'bsod-preset',
      title: 'Blue Screen (BSOD)',
      category: 'System Screens',
      preview: '',
      type: 'bsod' as const,
      defaultProps: {
        name: 'Classic Blue Screen',
        type: 'bsod' as const,
        headerText: 'A problem has been detected and the system has been halted to prevent damage.',
        errorCode: 'DRIVER_IRQL_NOT_LESS_OR_EQUAL',
        moduleName: 'RETROCUT_FX.SYS',
        detailsText: 'If this is the first time you have seen this stop error screen, restart your computer.',
        bgColor: '#0000AA',
        animateDump: true,
        width: 100,
        height: 100,
        x: 0,
        y: 0,
      },
    },
    {
      id: 'terminal-preset',
      title: 'Command Prompt',
      category: 'Live Retro Apps',
      preview: XP_ICON_PATHS['terminal'],
      type: 'terminal' as const,
      defaultProps: {
        name: 'Command Prompt',
        type: 'terminal' as const,
        windowTitle: 'C:\\SYSTEM\\cmd.exe',
        promptPrefix: 'C:\\Users\\Creator> ',
        commandText: 'ping 127.0.0.1\nReply from 127.0.0.1: time<1ms\nRetroCut Engine READY.',
        textColor: '#4ade80',
        bgColor: '#0c0c0c',
        typewriterEffect: true,
        typewriterSpeed: 28,
        width: 52,
        height: 44,
        x: 18,
        y: 16,
      },
    },
    {
      id: 'messenger-preset',
      title: '2000s Messenger',
      category: 'Live Retro Apps',
      preview: XP_ICON_PATHS['chat'],
      type: 'messenger' as const,
      defaultProps: {
        name: 'Instant Messenger',
        type: 'messenger' as const,
        windowTitle: 'Alex_2004 - Conversation',
        contactName: 'Alex_2004',
        statusText: 'Online — Listening to Lo-Fi 2003',
        showTypingIndicator: true,
        messages: [
          { id: 'm1', sender: 'Alex_2004', text: 'hey!! are you online?', timeOffset: 0.3, isMe: false },
          { id: 'm2', sender: 'Me', text: 'yeah! editing a retro clip right now', timeOffset: 1.8, isMe: true },
          { id: 'm3', sender: 'Alex_2004', text: 'send it to me when it exports!!', timeOffset: 3.4, isMe: false },
        ],
        width: 46,
        height: 54,
        x: 26,
        y: 16,
      },
    },
    {
      id: 'progress-dialog-preset',
      title: 'File Copy Progress',
      category: 'Dialogs & Alerts',
      preview: XP_ICON_PATHS['folder'],
      type: 'progress-dialog' as const,
      defaultProps: {
        name: 'File Copy Progress',
        type: 'progress-dialog' as const,
        dialogTitle: 'Copying Files...',
        actionText: 'Copying retro_masterpiece.mp4...',
        fromToText: "From 'My Projects' to 'Desktop'",
        speedText: '4.2 MB/sec • 3 seconds remaining',
        progressStart: 0,
        progressEnd: 100,
        width: 42,
        height: 29,
        x: 28,
        y: 30,
      },
    },
    {
      id: 'byte-assistant',
      title: 'Byte Desktop Buddy',
      category: 'Assistants',
      preview: XP_ASSISTANT_POSE_MAP['idle'],
      type: 'assistant' as const,
      defaultProps: {
        name: 'Byte Desktop Buddy',
        type: 'assistant' as const,
        character: 'byte' as const,
        pose: 'idle' as const,
        isAnimated: true,
        animationSpeed: 10,
        showDialogue: true,
        dialogueText: "It looks like you're making a retro video!\nWant to add a CRT filter?",
        bubblePosition: 'left' as const,
        bubbleBgColor: '#FFFFE1',
        bubbleTextColor: '#000000',
        bubbleBorderColor: '#000000',
        bubbleFontSize: 12,
        bubbleWidth: 46,
        bubblePadding: 10,
        bubbleCornerRadius: 8,
        typewriterEffect: true,
        typewriterSpeed: 28,
        width: 17,
        height: 28,
        x: 74,
        y: 56,
      },
    },
    {
      id: 'notepad-live',
      title: 'Live Typing Notepad',
      category: 'Live Retro Apps',
      preview: XP_ICON_PATHS['notepad'],
      type: 'xp-window' as const,
      defaultProps: {
        type: 'xp-window' as const,
        name: 'notes.txt - Notepad',
        title: 'notes.txt - Notepad',
        windowType: 'notepad' as const,
        contentText: 'Dear 2003,\n\nI miss chunky monitors, glossy blue titlebars, and zero subscriptions.',
        typewriterEffect: true,
        typewriterSpeed: 24,
        hasMenuBar: true,
        hasStatusBar: true,
        statusText: 'Ln 1, Col 1   UTF-8',
        width: 48,
        height: 44,
        x: 22,
        y: 16,
      },
    },
    {
      id: 'retro-browser',
      title: 'Retro Web Browser',
      category: 'Live Retro Apps',
      preview: XP_ICON_PATHS['internet'],
      type: 'xp-window' as const,
      defaultProps: {
        type: 'xp-window' as const,
        name: 'Retro Browser',
        title: 'Welcome - Retro Web Browser',
        windowType: 'browser' as const,
        urlBarText: 'http://www.retrocut-studio.net/2001/index.html',
        contentImageSrc: SAMPLE_ART.paint,
        hasMenuBar: true,
        hasStatusBar: true,
        statusText: 'Done',
        width: 58,
        height: 56,
        x: 16,
        y: 12,
      },
    },
    {
      id: 'paint-app',
      title: 'Retro Paint Window',
      category: 'Retro Windows',
      preview: SAMPLE_ART.paint,
      type: 'xp-window' as const,
      defaultProps: {
        type: 'xp-window' as const,
        name: 'untitled - Retro Paint',
        title: 'untitled - Retro Paint',
        windowType: 'paint' as const,
        contentImageSrc: SAMPLE_ART.paint,
        hasMenuBar: true,
        hasStatusBar: true,
        statusText: 'For Help, click Help Topics on the Help Menu.',
        width: 54,
        height: 56,
        x: 14,
        y: 10,
      },
    },
    {
      id: 'image-viewer-app',
      title: 'Retro Picture Viewer',
      category: 'Retro Windows',
      preview: SAMPLE_ART.player,
      type: 'image-viewer' as const,
      defaultProps: {
        name: 'Retro Picture Viewer',
        type: 'image-viewer' as const,
        title: 'audio_viz.png - Retro Picture Viewer',
        imageSrc: SAMPLE_ART.player,
        imageName: 'audio_viz.png',
        zoomLevel: 1,
        rotation: 0,
        fitMode: 'contain' as const,
        isActive: true,
        width: 54,
        height: 50,
        x: 24,
        y: 16,
      },
    },
    {
      id: 'error-dialog',
      title: 'Critical Error Box',
      category: 'Dialogs & Alerts',
      preview: XP_ICON_PATHS['error'],
      type: 'dialog' as const,
      defaultProps: {
        name: 'Critical System Error',
        type: 'dialog' as const,
        dialogTitle: 'System Error',
        message: 'A fatal exception 0E has occurred at 0028:C0011E36.',
        iconType: 'error' as const,
        buttonLayout: 'ok' as const,
        width: 38,
        height: 25,
        x: 31,
        y: 35,
      },
    },
    {
      id: 'warning-dialog',
      title: 'Warning Dialog',
      category: 'Dialogs & Alerts',
      preview: XP_ICON_PATHS['warning'],
      type: 'dialog' as const,
      defaultProps: {
        name: 'Low Memory Warning',
        type: 'dialog' as const,
        dialogTitle: 'System Warning',
        message: 'Virtual memory is running low. Save your masterpiece now!',
        iconType: 'warning' as const,
        buttonLayout: 'ok-cancel' as const,
        width: 40,
        height: 25,
        x: 30,
        y: 38,
      },
    },
    {
      id: 'text-balloon',
      title: 'Notification Balloon',
      category: 'Text & Overlays',
      preview: XP_ICON_PATHS['info'],
      type: 'text' as const,
      defaultProps: {
        name: 'System Balloon Alert',
        type: 'text' as const,
        text: 'New RetroCut project ready! Click Export to render in H.264 MP4.',
        balloonStyle: true,
        balloonTitle: 'Desktop Alert',
        fontSize: 11,
        color: '#000000',
        fontFamily: 'Tahoma, sans-serif',
        width: 32,
        height: 20,
        x: 62,
        y: 70,
      },
    },
    {
      id: 'text-overlay-title',
      title: 'Retro Title Text',
      category: 'Text & Overlays',
      preview: '',
      type: 'text' as const,
      defaultProps: {
        name: 'Title Text',
        type: 'text' as const,
        text: 'Welcome to 2001',
        balloonStyle: false,
        fontSize: 26,
        color: '#ffffff',
        fontFamily: 'Tahoma, sans-serif',
        width: 50,
        height: 12,
        x: 25,
        y: 12,
      },
    },
    {
      id: 'xp-cursor',
      title: 'Retro Pointer Cursor',
      category: 'Cursors',
      preview: '',
      type: 'cursor' as const,
      defaultProps: {
        type: 'cursor' as const,
        name: 'Retro Mouse Cursor',
        cursorType: 'default' as const,
        showMovementPath: true,
        clickEffect: 'ripple' as const,
        clickTimestamps: [1.2],
        width: 3.5,
        height: 6,
        x: 50,
        y: 50,
      },
    },
    {
      id: 'xp-taskbar',
      title: 'Retro Taskbar + Start',
      category: 'Desktop',
      preview: '',
      type: 'taskbar' as const,
      defaultProps: {
        type: 'taskbar' as const,
        name: 'Retro Taskbar',
        startMenuOpen: false,
        timeString: '11:45 PM',
        startLabel: 'start',
        userName: 'Creator',
        width: 100,
        height: 7,
        x: 0,
        y: 93,
      },
    },
    {
      id: 'desktop-icon-item',
      title: 'My Computer Icon',
      category: 'Desktop',
      preview: XP_ICON_PATHS['my-computer'],
      type: 'desktop-icon' as const,
      defaultProps: {
        name: 'My Computer Icon',
        type: 'desktop-icon' as const,
        label: 'My Computer',
        iconType: 'my-computer' as const,
        width: 10,
        height: 14,
        x: 4,
        y: 6,
      },
    },
    // Original Wallpapers
    ...XP_WALLPAPERS.map((wp) => ({
      id: `wp-${wp.id}`,
      title: wp.name,
      category: wp.proOnly ? 'Wallpaper ★' : 'Wallpaper',
      preview: wp.src,
      proOnly: wp.proOnly,
      type: 'wallpaper' as const,
      defaultProps: {
        type: 'wallpaper' as const,
        name: wp.name,
        imageSrc: wp.src,
        width: 100,
        height: 100,
        x: 0,
        y: 0,
      },
    })),
  ];

  const handleImportImagePicker = async () => {
    try {
      setIsImporting(true);
      setErrorMessage(null);
      const res = await pickImageFile();
      if (!res) return;
      onImportAsset?.({
        id: `asset-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        name: res.name,
        type: 'image',
        src: res.src,
        size: res.size,
        addedAt: new Date().toISOString(),
      });
    } catch (err: any) {
      setErrorMessage(err?.message || 'Could not import the selected image.');
    } finally {
      setIsImporting(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
    setErrorMessage(null);
    const files = Array.from(e.dataTransfer.files).filter(
      (f) => f.type.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(f.name)
    );
    if (files.length === 0) {
      setErrorMessage('Please drop valid image files (PNG, JPG, JPEG, or WebP).');
      return;
    }
    setIsImporting(true);
    for (const file of files) {
      try {
        const res = await processImageFile(file);
        onImportAsset?.({
          id: `asset-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          name: res.name,
          type: 'image',
          src: res.src,
          size: res.size,
          addedAt: new Date().toISOString(),
        });
      } catch {
        setErrorMessage(`Failed to process ${file.name}`);
      }
    }
    setIsImporting(false);
  };

  const handleImportMedia = (type: 'video' | 'audio') => {
    const input = document.createElement('input');
    input.type = 'file';
    if (type === 'video') input.accept = 'video/mp4,video/webm,video/quicktime';
    if (type === 'audio') input.accept = 'audio/mpeg,audio/mp3,audio/wav,audio/ogg';

    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      const assetId = `asset-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

      // Probe real media duration before inserting on timeline
      const mediaProbe = document.createElement(type);
      mediaProbe.preload = 'metadata';
      mediaProbe.src = url;

      const finishInsert = (durSec: number) => {
        const clampedDur = Math.max(1, Math.min(300, Number(durSec.toFixed(2)) || 5));
        onImportAsset?.({
          id: assetId,
          name: file.name,
          type,
          src: url,
          size: file.size,
          duration: clampedDur,
          addedAt: new Date().toISOString(),
        });
        if (type === 'video') {
          onAddElement({
            type: 'video',
            name: file.name,
            videoSrc: url,
            assetId,
            volume: 1,
            fitMode: 'contain',
            duration: clampedDur,
            windowFramed: true,
            windowTitle: `${file.name} - Retro Media Player`,
            width: 56,
            height: 52,
            x: 22,
            y: 16,
          });
        } else {
          onAddElement({
            type: 'audio',
            name: file.name,
            audioSrc: url,
            assetId,
            volume: 0.85,
            trackId: 'track-4',
            duration: clampedDur,
          });
        }
      };

      mediaProbe.onloadedmetadata = () => finishInsert(mediaProbe.duration || 5);
      mediaProbe.onerror = () => finishInsert(5);
    };
    input.click();
  };

  const formatSize = (bytes?: number) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const matchesCategory = (preset: (typeof xpPresets)[number]) => {
    if (categoryFilter === 'All') return true;
    const cat = preset.category.toLowerCase();
    if (categoryFilter === 'Apps') return cat.includes('app') || cat.includes('window');
    if (categoryFilter === 'Dialogs') return cat.includes('dialog') || cat.includes('text') || cat.includes('alert');
    if (categoryFilter === 'FX') return cat.includes('fx') || cat.includes('system') || cat.includes('assistant');
    if (categoryFilter === 'Desktop') return cat.includes('desktop') || cat.includes('cursor') || cat.includes('wallpaper');
    return true;
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredPresets = xpPresets.filter((p) => {
    if (!matchesCategory(p)) return false;
    if (!normalizedQuery) return true;
    return p.title.toLowerCase().includes(normalizedQuery) || p.category.toLowerCase().includes(normalizedQuery);
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {/* Sub-tab Navigation (hidden when controlled by Fluent icon rail) */}
      {!mode && (
        <div style={{ display: 'flex', gap: '4px', background: 'var(--bg-panel)', padding: '3px', borderRadius: '6px' }}>
          <button className={`editor-btn ${subTab === 'presets' ? 'primary' : ''}`} style={{ flex: 1, justifyContent: 'center', padding: '4px 6px', fontSize: '11px' }} onClick={() => setInternalTab('presets')}>
            Elements
          </button>
          <button className={`editor-btn ${subTab === 'media' ? 'primary' : ''}`} style={{ flex: 1, justifyContent: 'center', padding: '4px 6px', fontSize: '11px' }} onClick={() => setInternalTab('media')}>
            Media ({projectAssets.length})
          </button>
          <button className={`editor-btn ${subTab === 'audio' ? 'primary' : ''}`} style={{ flex: 1, justifyContent: 'center', padding: '4px 6px', fontSize: '11px' }} onClick={() => setInternalTab('audio')}>
            SFX ({XP_SOUNDS.length})
          </button>
        </div>
      )}

      {/* 1. Elements & Presets */}
      {subTab === 'presets' && (
        <>
          <div style={{ position: 'relative' }}>
            <Search size={12} color="var(--text-dim)" style={{ position: 'absolute', left: '8px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
            <input
              type="text"
              placeholder="Search retro elements..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="editor-select"
              style={{ width: '100%', paddingLeft: '26px', fontSize: '11px', cursor: 'text' }}
            />
          </div>
          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
            {(['All', 'Apps', 'Dialogs', 'FX', 'Desktop'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                className={`pill-btn ${categoryFilter === cat ? 'active' : ''}`}
                style={{
                  padding: '2px 7px',
                  fontSize: '10px',
                  border: categoryFilter === cat ? '1px solid rgba(96,205,255,0.45)' : '1px solid var(--border-color)',
                }}
                onClick={() => setCategoryFilter(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '7px' }}>
            {filteredPresets.map((preset) => {
              const locked = Boolean((preset as any).proOnly && !isPro);
              return (
                <div
                  key={preset.id}
                  onClick={() => {
                    if (locked) {
                      onOpenUpgrade?.();
                      return;
                    }
                    if (preset.type === 'wallpaper' && onSetWallpaper) {
                      onSetWallpaper((preset.defaultProps as any).imageSrc || preset.preview);
                    } else {
                      onAddElement({ ...preset.defaultProps, type: preset.type } as any);
                    }
                  }}
                style={{
                  background: 'var(--bg-panel)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '6px',
                  padding: '6px',
                  minWidth: 0,
                  overflow: 'hidden',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '5px',
                  position: 'relative',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = locked ? '#f59e0b' : 'var(--accent)';
                  e.currentTarget.style.transform = 'translateY(-1px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border-color)';
                  e.currentTarget.style.transform = 'none';
                }}
              >
                {locked && (
                  <span style={{ position: 'absolute', top: '6px', right: '6px', background: 'rgba(245,158,11,0.92)', color: '#111', borderRadius: '4px', padding: '1px 4px', fontSize: '9px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '2px', zIndex: 2 }}>
                    <Crown size={9} /> PRO
                  </span>
                )}
                <div
                  style={{
                    height: '64px',
                    borderRadius: '4px',
                    background: preset.preview
                      ? `url(${preset.preview}) center/${preset.type === 'wallpaper' || preset.preview === SAMPLE_ART.paint || preset.preview === SAMPLE_ART.player ? 'cover' : 'contain'} no-repeat`
                      : preset.type === 'bsod'
                      ? '#0000AA'
                      : 'var(--bg-surface)',
                    backgroundOrigin: 'content-box',
                    padding: preset.preview && preset.type !== 'wallpaper' ? '6px' : undefined,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '1px solid rgba(255,255,255,0.06)',
                  }}
                >
                  {!preset.preview && (
                    preset.type === 'cursor' ? <MousePointer size={22} color="var(--accent)" /> :
                    preset.type === 'taskbar' ? <Layers size={22} color="#10b981" /> :
                    preset.type === 'bsod' ? <AlertOctagon size={22} color="#fff" /> :
                    preset.type === 'error-cascade' ? <Copy size={22} color="#ef4444" /> :
                    preset.type === 'terminal' ? <Terminal size={22} color="#4ade80" /> :
                    preset.type === 'messenger' ? <MessageCircle size={22} color="#38bdf8" /> :
                    preset.type === 'progress-dialog' ? <Download size={22} color="#22c55e" /> :
                    <ImageIcon size={22} color="var(--text-muted)" />
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {preset.title}
                  </span>
                  <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>
                    {preset.category}
                  </span>
                </div>
              </div>
            );
          })}
          </div>
          {filteredPresets.length === 0 && (
            <div style={{ fontSize: '11px', color: 'var(--text-dim)', textAlign: 'center', padding: '18px 8px' }}>
              No elements match &ldquo;{searchQuery}&rdquo;.
            </div>
          )}
        </>
      )}

      {/* 2. Media Import */}
      {subTab === 'media' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {errorMessage && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '6px', color: '#ef4444', fontSize: '11px' }}>
              <AlertCircle size={14} style={{ flexShrink: 0 }} />
              <span style={{ flex: 1 }}>{errorMessage}</span>
              <button onClick={() => setErrorMessage(null)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer' }}>✕</button>
            </div>
          )}

          <div
            onDragOver={(e) => { e.preventDefault(); setIsDraggingOver(true); }}
            onDragLeave={() => setIsDraggingOver(false)}
            onDrop={handleDrop}
            onClick={handleImportImagePicker}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '14px 10px',
              background: isDraggingOver ? 'rgba(59, 130, 246, 0.12)' : 'var(--bg-panel)',
              border: isDraggingOver ? '2px dashed var(--accent)' : '1px dashed var(--border-color)',
              borderRadius: '8px',
              textAlign: 'center',
              gap: '6px',
              cursor: 'pointer',
            }}
          >
            <Upload size={18} color="var(--accent)" />
            <span style={{ fontSize: '11px', fontWeight: 600, color: '#fff' }}>
              {isImporting ? 'Importing...' : 'Import Image (PNG / JPG / WebP)'}
            </span>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>or drag & drop here — saved inside .rcproj</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
            <button className="editor-btn" style={{ padding: '7px 8px', fontSize: '11px', justifyContent: 'center' }} onClick={() => handleImportMedia('video')}>
              <Video size={13} color="#f59e0b" />
              <span>Import Video</span>
            </button>
            <button className="editor-btn" style={{ padding: '7px 8px', fontSize: '11px', justifyContent: 'center' }} onClick={() => handleImportMedia('audio')}>
              <Music size={13} color="#10b981" />
              <span>Import Audio</span>
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span style={{ fontSize: '10px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Project Media ({projectAssets.length})
            </span>
            {projectAssets.map((asset) => (
              <div key={asset.id} style={{ background: 'var(--bg-panel)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '44px', height: '44px', borderRadius: '4px', background: 'var(--bg-surface)', overflow: 'hidden', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {asset.type === 'image' ? (
                      <img src={asset.src} alt={asset.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : asset.type === 'video' ? (
                      <Video size={18} color="#f59e0b" />
                    ) : (
                      <Music size={18} color="#10b981" />
                    )}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '11px', fontWeight: 600, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {extractFriendlyName(asset.name)}
                    </div>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                      {asset.type.toUpperCase()} {formatSize(asset.size) ? `• ${formatSize(asset.size)}` : ''} {asset.duration ? `• ${asset.duration}s` : ''}
                    </div>
                  </div>
                </div>

                {asset.type === 'image' ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px' }}>
                    <button className="editor-btn" style={{ padding: '4px', fontSize: '10px', justifyContent: 'center' }} onClick={() => {
                      const friendly = extractFriendlyName(asset.name);
                      onAddElement({ type: 'image-viewer', name: friendly, title: `${friendly} - Retro Picture Viewer`, imageSrc: asset.src, imageName: friendly, zoomLevel: 1, rotation: 0, fitMode: 'contain', isActive: true, width: 54, height: 50, x: 22, y: 16 });
                    }}>
                      <Maximize2 size={10} /> Viewer
                    </button>
                    <button className="editor-btn" style={{ padding: '4px', fontSize: '10px', justifyContent: 'center' }} onClick={() => {
                      const friendly = extractFriendlyName(asset.name);
                      onAddElement({ type: 'xp-window', name: friendly, title: friendly, windowType: 'generic', contentImageSrc: asset.src, hasMenuBar: true, hasStatusBar: true, fitMode: 'contain', width: 52, height: 48, x: 20, y: 14 });
                    }}>
                      <Plus size={10} /> Window
                    </button>
                    <button className="editor-btn" style={{ padding: '4px', fontSize: '10px', justifyContent: 'center' }} onClick={() => onSetWallpaper?.(asset.src)}>
                      <Monitor size={10} /> Wallpaper
                    </button>
                  </div>
                ) : (
                  <button className="editor-btn" style={{ padding: '4px', fontSize: '10px', justifyContent: 'center' }} onClick={() => {
                    if (asset.type === 'video') {
                      onAddElement({ type: 'video', name: asset.name, videoSrc: asset.src, assetId: asset.id, volume: 1, fitMode: 'contain', duration: asset.duration || 5, windowFramed: true, width: 56, height: 52, x: 22, y: 16 });
                    } else {
                      onAddElement({ type: 'audio', name: asset.name, audioSrc: asset.src, assetId: asset.id, volume: 0.85, trackId: 'track-4', duration: asset.duration || 5 });
                    }
                  }}>
                    <Plus size={11} /> Add to Timeline
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Original Synthesized Retro Sound FX */}
      {subTab === 'audio' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
            Original Royalty-Free Retro SFX ({XP_SOUNDS.length} WAV clips):
          </span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {XP_SOUNDS.map((snd) => (
              <div key={snd.id} style={{ background: 'var(--bg-panel)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '7px 9px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                  <Volume2 size={14} color="#3b82f6" style={{ flexShrink: 0 }} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '11px', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{snd.name}</div>
                    <div style={{ fontSize: '9px', color: 'var(--text-muted)' }}>{snd.description} • {snd.duration}s</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '4px', flexShrink: 0 }}>
                  <button className="editor-btn" style={{ padding: '3px 7px', fontSize: '10px' }} onClick={() => playXpSound(snd.src)}>▶</button>
                  <button className="editor-btn primary" style={{ padding: '3px 7px', fontSize: '10px' }} onClick={() => onAddElement({ name: snd.name, type: 'audio', trackId: 'track-4', audioSrc: snd.src, volume: 0.8, duration: snd.duration })}>+ Add</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
