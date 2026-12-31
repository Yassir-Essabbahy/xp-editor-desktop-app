import React, { useState, useEffect, useRef } from 'react';
import './styles/editor.css';
import { Header } from './components/Header/Header';
import { ProjectsHub } from './components/Home/ProjectsHub';
import { FluentSidebar, FluentRailTab } from './components/Sidebar/FluentSidebar';
import { PropertyInspector } from './components/Inspector/PropertyInspector';
import { CanvasStage } from './components/Preview/CanvasStage';
import { PlaybackControls } from './components/Preview/PlaybackControls';
import { Timeline } from './components/Timeline/Timeline';
import { ExportModal } from './components/Export/ExportModal';
import { ProUpgradeModal } from './components/Modals/ProUpgradeModal';
import { xpSoundGen } from './utils/xpSounds';
import {
  AspectRatio,
  CanvasElement,
  CompositionSettings,
  EditorState,
  ProjectData,
  ProjectAsset,
  AudioElement,
  Track,
} from './types/editor';
import { evaluateAudioVolume } from './utils/keyframeAnimation';
import { SAMPLE_ART, XP_ASSISTANT_POSE_MAP, XP_WALLPAPERS } from './utils/xpAssets';
import { DEFAULT_TRACKS, PROJECT_TEMPLATES, ProjectTemplate } from './utils/templates';
import {
  createFreeLicenseState,
  LicenseState,
  loadLicenseState,
} from './utils/licensing';
import {
  SavedProjectSummary,
  deleteLocalProject,
  duplicateLocalProject,
  listSavedProjects,
  loadLocalProject,
  openProjectFromDisk,
  renameLocalProject,
  saveAutoRecovery,
  saveLocalProject,
  saveProjectToDisk,
} from './utils/projectStorage';

const DEFAULT_PROJECT_ASSETS: ProjectAsset[] = [
  { id: 'asset-meadow', name: 'Sunny Meadow Hills', type: 'image', src: XP_WALLPAPERS[0].src },
  { id: 'asset-ocean', name: 'Azure Ocean Horizon', type: 'image', src: XP_WALLPAPERS[1].src },
  { id: 'asset-autumn', name: 'Golden Autumn Trail', type: 'image', src: XP_WALLPAPERS[2].src },
  { id: 'asset-crystal', name: 'Aero Crystal Waves', type: 'image', src: XP_WALLPAPERS[3].src },
  { id: 'asset-paint', name: 'Retro Paint Canvas', type: 'image', src: SAMPLE_ART.paint },
  { id: 'asset-player', name: 'Audio Visualizer', type: 'image', src: SAMPLE_ART.player },
  { id: 'asset-byte', name: 'Byte Desktop Buddy', type: 'image', src: XP_ASSISTANT_POSE_MAP.idle },
];

export const App: React.FC = () => {
  const defaultTemplate = PROJECT_TEMPLATES[0];

  const [activeView, setActiveView] = useState<'home' | 'editor'>('home');
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [savedProjects, setSavedProjects] = useState<SavedProjectSummary[]>([]);

  const [projectName, setProjectName] = useState<string>('Untitled Project');
  const [currentFilePath, setCurrentFilePath] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState<boolean>(false);

  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);
  const [isUpgradeOpen, setIsUpgradeOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [railTab, setRailTab] = useState<FluentRailTab>('elements');
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(true);

  const [license, setLicense] = useState<LicenseState>(() => createFreeLicenseState('checking'));
  const licenseGenRef = useRef<number>(0);

  const handleLicenseChanged = (next: LicenseState) => {
    licenseGenRef.current += 1;
    setLicense(next);
  };

  const [canUndo, setCanUndo] = useState<boolean>(false);
  const [canRedo, setCanRedo] = useState<boolean>(false);

  const triggeredAudioRef = useRef<Set<string>>(new Set());
  const activeAudioMapRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const lastSnapshotTimeRef = useRef<number>(0);

  const [settings, setSettings] = useState<CompositionSettings>(() =>
    JSON.parse(JSON.stringify(defaultTemplate.settings))
  );
  const [tracks, setTracks] = useState<Track[]>(() =>
    JSON.parse(JSON.stringify(DEFAULT_TRACKS))
  );
  const [elements, setElements] = useState<CanvasElement[]>(() =>
    JSON.parse(JSON.stringify(defaultTemplate.elements))
  );
  const [projectAssets, setProjectAssets] = useState<ProjectAsset[]>(DEFAULT_PROJECT_ASSETS);

  const [editorState, setEditorState] = useState<EditorState>({
    currentTime: 0,
    isPlaying: false,
    isLooping: false,
    isMuted: false,
    zoom: 1.2,
    previewZoom: 1,
    selectedElementId: defaultTemplate.elements[2]?.id || null,
    activeSidebarTab: 'assets',
  });

  // Load Microsoft Store license state and saved projects on boot.
  // Ignore stale boot response if a newer purchase or manual refresh already updated state.
  useEffect(() => {
    const reqId = ++licenseGenRef.current;
    loadLicenseState()
      .then((next) => {
        if (reqId === licenseGenRef.current) setLicense(next);
      })
      .catch(() => {});
    listSavedProjects().then(setSavedProjects).catch(() => {});
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  // Keep refs synchronized for event listeners
  const elementsRef = useRef<CanvasElement[]>(elements);
  elementsRef.current = elements;
  const tracksRef = useRef<Track[]>(tracks);
  tracksRef.current = tracks;
  const settingsRef = useRef<CompositionSettings>(settings);
  settingsRef.current = settings;
  const editorStateRef = useRef<EditorState>(editorState);
  editorStateRef.current = editorState;
  const projectNameRef = useRef<string>(projectName);
  projectNameRef.current = projectName;
  const projectAssetsRef = useRef<ProjectAsset[]>(projectAssets);
  projectAssetsRef.current = projectAssets;
  const currentFilePathRef = useRef<string | null>(currentFilePath);
  currentFilePathRef.current = currentFilePath;
  const activeProjectIdRef = useRef<string | null>(activeProjectId);
  activeProjectIdRef.current = activeProjectId;
  const activeViewRef = useRef<'home' | 'editor'>(activeView);
  activeViewRef.current = activeView;

  const clipboardRef = useRef<CanvasElement | null>(null);
  const historyRef = useRef<{ past: CanvasElement[][]; future: CanvasElement[][] }>({
    past: [],
    future: [],
  });

  // Debounced snapshot recording so sliders & typing don't flood the 50-step undo stack
  const recordSnapshot = (force = false, snapElements = elementsRef.current) => {
    const now = Date.now();
    if (!force && now - lastSnapshotTimeRef.current < 350) return;
    lastSnapshotTimeRef.current = now;
    historyRef.current.past.push(JSON.parse(JSON.stringify(snapElements)));
    if (historyRef.current.past.length > 50) {
      historyRef.current.past.shift();
    }
    historyRef.current.future = [];
    setCanUndo(true);
    setCanRedo(false);
    setIsDirty(true);
  };

  // Periodic lightweight auto-recovery + local library sync
  useEffect(() => {
    const timer = setInterval(() => {
      if (activeViewRef.current !== 'editor') return;
      const snap: ProjectData = {
        version: '2.0',
        name: projectNameRef.current,
        settings: settingsRef.current,
        elements: elementsRef.current,
        tracks: tracksRef.current,
        assets: projectAssetsRef.current,
        savedAt: new Date().toISOString(),
      };
      saveAutoRecovery(snap);
      if (activeProjectIdRef.current) {
        saveLocalProject(snap, activeProjectIdRef.current, currentFilePathRef.current)
          .then(() => listSavedProjects().then(setSavedProjects))
          .catch(() => {});
      }
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  // Warn before closing tab/window with unsaved edits
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!isDirty) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  const handleImportAsset = (asset: ProjectAsset) => {
    setProjectAssets((prev) => {
      if (prev.some((a) => a.src === asset.src || a.id === asset.id)) return prev;
      return [...prev, asset];
    });
    setIsDirty(true);
  };

  const handleSetWallpaper = (src: string) => {
    recordSnapshot(true);
    setElements((prev) => {
      const bg = prev.find((el) => el.type === 'wallpaper');
      if (bg) {
        return prev.map((el) => (el.id === bg.id ? ({ ...el, imageSrc: src } as CanvasElement) : el));
      }
      const newBg: CanvasElement = {
        id: `bg-${Date.now()}`,
        name: 'Retro Desktop Wallpaper',
        type: 'wallpaper',
        trackId: 'track-1',
        startTime: 0,
        duration: settingsRef.current.duration,
        x: 0,
        y: 0,
        width: 100,
        height: 100,
        zIndex: 1,
        opacity: 1,
        visible: true,
        locked: false,
        imageSrc: src,
        showDesktopIcons: true,
      };
      return [newBg, ...prev];
    });
  };

  const handleUndo = () => {
    if (historyRef.current.past.length === 0) return;
    const previous = historyRef.current.past.pop()!;
    historyRef.current.future.push(JSON.parse(JSON.stringify(elementsRef.current)));
    setElements(previous);
    setCanUndo(historyRef.current.past.length > 0);
    setCanRedo(true);
    const currSelected = editorStateRef.current.selectedElementId;
    if (currSelected && !previous.some((el) => el.id === currSelected)) {
      setEditorState((prev) => ({ ...prev, selectedElementId: previous[0]?.id || null }));
    }
  };

  const handleRedo = () => {
    if (historyRef.current.future.length === 0) return;
    const next = historyRef.current.future.pop()!;
    historyRef.current.past.push(JSON.parse(JSON.stringify(elementsRef.current)));
    setElements(next);
    setCanUndo(true);
    setCanRedo(historyRef.current.future.length > 0);
    const currSelected = editorStateRef.current.selectedElementId;
    if (currSelected && !next.some((el) => el.id === currSelected)) {
      setEditorState((prev) => ({ ...prev, selectedElementId: next[0]?.id || null }));
    }
  };

  const animationFrameRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(performance.now());

  const stopAllAudio = () => {
    activeAudioMapRef.current.forEach((audio) => {
      try { audio.pause(); } catch {}
    });
    activeAudioMapRef.current.clear();
    triggeredAudioRef.current.clear();
  };

  const handleTogglePlay = () => {
    setEditorState((prev) => {
      if (prev.isPlaying) stopAllAudio();
      else triggeredAudioRef.current.clear();
      return { ...prev, isPlaying: !prev.isPlaying };
    });
  };

  const handleSeek = (time: number) => {
    stopAllAudio();
    setEditorState((prev) => ({
      ...prev,
      currentTime: Math.max(0, Math.min(settingsRef.current.duration, time)),
    }));
  };

  // Playback timer loop with synchronized audio + track mute + mediaOffset
  useEffect(() => {
    if (!editorState.isPlaying) {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      stopAllAudio();
      return;
    }

    lastTimeRef.current = performance.now();

    const loop = (now: number) => {
      const delta = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;

      setEditorState((prev) => {
        const nextTime = prev.currentTime + delta;
        const mutedTracks = new Set(tracksRef.current.filter((t) => t.muted).map((t) => t.id));

        if (!editorStateRef.current.isMuted) {
          elementsRef.current.forEach((el) => {
            if (el.type !== 'audio') return;
            const isTrackMuted = mutedTracks.has(el.trackId);
            const isWithinDuration = !isTrackMuted && el.visible && nextTime >= el.startTime && nextTime <= el.startTime + el.duration;
            let audioObj = activeAudioMapRef.current.get(el.id);

            if (isWithinDuration) {
              const currentVol = evaluateAudioVolume(el, nextTime);
              if (!audioObj) {
                if (el.audioSrc === 'builtin:error') {
                  if (!triggeredAudioRef.current.has(el.id)) {
                    triggeredAudioRef.current.add(el.id);
                    xpSoundGen.playErrorSound(currentVol);
                  }
                } else if (el.audioSrc === 'builtin:balloon') {
                  if (!triggeredAudioRef.current.has(el.id)) {
                    triggeredAudioRef.current.add(el.id);
                    xpSoundGen.playNotificationSound(currentVol);
                  }
                } else if (el.audioSrc === 'builtin:startup') {
                  if (!triggeredAudioRef.current.has(el.id)) {
                    triggeredAudioRef.current.add(el.id);
                    xpSoundGen.playStartupChord(currentVol);
                  }
                } else if (el.audioSrc) {
                  audioObj = new Audio(el.audioSrc);
                  const offset = (el as AudioElement).mediaOffset || 0;
                  audioObj.currentTime = Math.max(0, nextTime - el.startTime + offset);
                  audioObj.volume = Math.max(0, Math.min(1, currentVol));
                  audioObj.loop = Boolean((el as AudioElement).loop);
                  audioObj.play().catch(() => {});
                  activeAudioMapRef.current.set(el.id, audioObj);
                }
              } else {
                audioObj.volume = Math.max(0, Math.min(1, currentVol));
              }
            } else if (audioObj) {
              audioObj.pause();
              activeAudioMapRef.current.delete(el.id);
            }
          });
        } else {
          activeAudioMapRef.current.forEach((a) => { a.volume = 0; });
        }

        if (nextTime >= settingsRef.current.duration) {
          stopAllAudio();
          if (editorStateRef.current.isLooping) {
            return { ...prev, currentTime: 0, isPlaying: true };
          }
          return { ...prev, currentTime: 0, isPlaying: false };
        }
        return { ...prev, currentTime: nextTime };
      });

      animationFrameRef.current = requestAnimationFrame(loop);
    };

    animationFrameRef.current = requestAnimationFrame(loop);
    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      stopAllAudio();
    };
  }, [editorState.isPlaying]);

  const handleUpdateElement = (id: string, updates: Partial<CanvasElement>) => {
    setIsDirty(true);
    setElements((prev) => {
      const updated = prev.map((el) => (el.id === id ? ({ ...el, ...updates } as CanvasElement) : el));
      const maxEnd = Math.max(0, ...updated.map((el) => el.startTime + el.duration));
      if (maxEnd > settingsRef.current.duration) {
        setSettings((s) => ({ ...s, duration: Math.ceil(maxEnd) }));
      }
      return updated;
    });
  };

  const handleDeleteElement = (id: string) => {
    recordSnapshot(true);
    setElements((prev) => prev.filter((el) => el.id !== id));
    if (editorStateRef.current.selectedElementId === id) {
      setEditorState((prev) => ({ ...prev, selectedElementId: null }));
    }
  };

  const handleAddElement = (preset: Partial<CanvasElement>) => {
    recordSnapshot(true);
    if (preset.type === 'wallpaper') {
      handleSetWallpaper((preset as any).imageSrc || XP_WALLPAPERS[0].src);
      return;
    }

    const newId = `el-${Date.now()}`;
    const highestZ = Math.max(0, ...elementsRef.current.map((el) => el.zIndex)) + 1;
    const startTime = preset.startTime ?? Number(editorStateRef.current.currentTime.toFixed(2));
    const duration = preset.duration ?? 5;

    const resolvedTrackId =
      preset.trackId ||
      (preset.type === 'audio'
        ? 'track-4'
        : preset.type === 'cursor' || preset.type === 'text' || preset.type === 'assistant' || preset.type === 'bsod'
        ? 'track-3'
        : preset.type === 'taskbar' || preset.type === 'desktop-icon'
        ? 'track-1'
        : 'track-2');

    const newElement: CanvasElement = {
      id: newId,
      name: preset.name || 'New Element',
      type: preset.type || 'xp-window',
      trackId: resolvedTrackId,
      startTime,
      duration,
      x: preset.x ?? 22,
      y: preset.y ?? 18,
      width: preset.width ?? 48,
      height: preset.height ?? 38,
      zIndex: highestZ,
      opacity: 1,
      visible: true,
      locked: false,
      ...preset,
    } as CanvasElement;

    const end = startTime + duration;
    if (end > settingsRef.current.duration) {
      setSettings((s) => ({ ...s, duration: Math.ceil(end) }));
    }

    setElements((prev) => [...prev, newElement]);
    setEditorState((prev) => ({ ...prev, selectedElementId: newId }));
  };

  const handleSplitClip = (id: string, splitTime: number) => {
    const target = elementsRef.current.find((el) => el.id === id);
    if (!target) return;
    if (splitTime <= target.startTime || splitTime >= target.startTime + target.duration) return;

    recordSnapshot(true);
    const firstHalfDuration = splitTime - target.startTime;
    const secondHalfDuration = target.duration - firstHalfDuration;

    const firstKfs = (target.keyframes || []).filter((k) => k.time < firstHalfDuration - 0.001);
    const secondKfs = (target.keyframes || [])
      .filter((k) => k.time >= firstHalfDuration - 0.001)
      .map((k) => ({ ...k, time: Number((k.time - firstHalfDuration).toFixed(3)) }));

    const nextMediaOffset =
      target.type === 'audio' || target.type === 'video'
        ? Number((((target as any).mediaOffset || 0) + firstHalfDuration).toFixed(3))
        : undefined;

    const updatedOriginal: CanvasElement = {
      ...target,
      duration: Number(firstHalfDuration.toFixed(3)),
      keyframes: firstKfs,
    } as CanvasElement;

    const secondPart: CanvasElement = {
      ...target,
      id: `${target.id}-split-${Date.now()}`,
      startTime: Number(splitTime.toFixed(3)),
      duration: Number(secondHalfDuration.toFixed(3)),
      keyframes: secondKfs,
      ...(nextMediaOffset !== undefined ? { mediaOffset: nextMediaOffset } : {}),
    } as CanvasElement;

    setElements((prev) => [
      ...prev.map((el) => (el.id === id ? updatedOriginal : el)),
      secondPart,
    ]);
  };

  const handleReorderLayer = (id: string, direction: 'up' | 'down') => {
    recordSnapshot(true);
    const target = elementsRef.current.find((el) => el.id === id);
    if (!target) return;
    const newZ = direction === 'up' ? target.zIndex + 2 : Math.max(1, target.zIndex - 2);
    handleUpdateElement(id, { zIndex: newZ });
  };

  const handleAddTrack = (type: Track['type']) => {
    if (tracks.length >= 4 && license.tier !== 'pro') {
      setIsUpgradeOpen(true);
      return;
    }
    const idx = tracks.length + 1;
    const colors = ['#ec4899', '#06b6d4', '#84cc16', '#f97316'];
    const newTrack: Track = {
      id: `track-${Date.now()}`,
      name: `Custom Track ${idx}`,
      type,
      color: colors[idx % colors.length],
    };
    setTracks((prev) => [newTrack, ...prev]);
    setIsDirty(true);
  };

  const handleToggleTrackMute = (trackId: string) => {
    setTracks((prev) => prev.map((t) => (t.id === trackId ? { ...t, muted: !t.muted } : t)));
  };

  const handleToggleTrackLock = (trackId: string) => {
    setTracks((prev) => prev.map((t) => (t.id === trackId ? { ...t, locked: !t.locked } : t)));
  };

  const handleCopy = () => {
    const selected = elementsRef.current.find((el) => el.id === editorStateRef.current.selectedElementId);
    if (selected) clipboardRef.current = JSON.parse(JSON.stringify(selected));
  };

  const handlePaste = () => {
    if (!clipboardRef.current) return;
    recordSnapshot(true);
    const newId = `el-${Date.now()}`;
    const highestZ = Math.max(0, ...elementsRef.current.map((el) => el.zIndex)) + 1;
    const pasted: CanvasElement = {
      ...JSON.parse(JSON.stringify(clipboardRef.current)),
      id: newId,
      name: `${clipboardRef.current.name} (Copy)`,
      x: Math.min(80, clipboardRef.current.x + 3),
      y: Math.min(80, clipboardRef.current.y + 3),
      startTime: editorStateRef.current.currentTime,
      zIndex: highestZ,
    };
    setElements((prev) => [...prev, pasted]);
    setEditorState((prev) => ({ ...prev, selectedElementId: newId }));
  };

  const handleDuplicate = () => {
    const selected = elementsRef.current.find((el) => el.id === editorStateRef.current.selectedElementId);
    if (!selected) return;
    recordSnapshot(true);
    const newId = `el-${Date.now()}`;
    const highestZ = Math.max(0, ...elementsRef.current.map((el) => el.zIndex)) + 1;
    const duplicated: CanvasElement = {
      ...JSON.parse(JSON.stringify(selected)),
      id: newId,
      name: `${selected.name} (Copy)`,
      x: Math.min(80, selected.x + 3),
      y: Math.min(80, selected.y + 3),
      zIndex: highestZ,
    };
    setElements((prev) => [...prev, duplicated]);
    setEditorState((prev) => ({ ...prev, selectedElementId: newId }));
  };

  const refreshSavedProjects = async () => {
    const list = await listSavedProjects();
    setSavedProjects(list);
  };

  const buildCurrentProjectSnapshot = (): ProjectData => ({
    version: '2.0',
    name: projectNameRef.current,
    settings: settingsRef.current,
    elements: elementsRef.current,
    tracks: tracksRef.current,
    assets: projectAssetsRef.current,
    savedAt: new Date().toISOString(),
  });

  const handleGoHome = async () => {
    stopAllAudio();
    setEditorState((prev) => ({ ...prev, isPlaying: false }));
    if (activeViewRef.current === 'editor') {
      const snap = buildCurrentProjectSnapshot();
      const summary = await saveLocalProject(snap, activeProjectIdRef.current, currentFilePathRef.current);
      setActiveProjectId(summary.id);
      await refreshSavedProjects();
    }
    setActiveView('home');
  };

  const handleCreateBlankProject = async (ratio: AspectRatio) => {
    stopAllAudio();
    const dims: Record<AspectRatio, { width: number; height: number }> = {
      '16:9': { width: 1280, height: 720 },
      '9:16': { width: 1080, height: 1920 },
      '1:1': { width: 1080, height: 1080 },
      '4:3': { width: 1024, height: 768 },
    };
    const nextSettings: CompositionSettings = {
      ...dims[ratio],
      fps: 30,
      duration: 10,
      aspectRatio: ratio,
      theme: 'luna-blue',
      crtFilter: { enabled: false, scanlines: 0.4, vignette: 0.35, chromaticAberration: 0.25, noise: 0.2 },
    };
    const starterBg: CanvasElement = {
      id: `bg-${Date.now()}`,
      name: 'Retro Desktop Wallpaper',
      type: 'wallpaper',
      trackId: 'track-1',
      startTime: 0,
      duration: 10,
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      zIndex: 1,
      opacity: 1,
      visible: true,
      locked: false,
      imageSrc: XP_WALLPAPERS[0].src,
      showDesktopIcons: true,
    };
    const nextTracks = JSON.parse(JSON.stringify(DEFAULT_TRACKS)) as Track[];
    const nextName = `Project ${savedProjects.length + 1}`;
    const proj: ProjectData = {
      version: '2.0',
      name: nextName,
      settings: nextSettings,
      elements: [starterBg],
      tracks: nextTracks,
      assets: DEFAULT_PROJECT_ASSETS,
      savedAt: new Date().toISOString(),
    };
    const summary = await saveLocalProject(proj, null, null);
    setActiveProjectId(summary.id);
    setProjectName(nextName);
    setCurrentFilePath(null);
    setSettings(nextSettings);
    setTracks(nextTracks);
    setElements([starterBg]);
    setProjectAssets(DEFAULT_PROJECT_ASSETS);
    historyRef.current = { past: [], future: [] };
    setCanUndo(false);
    setCanRedo(false);
    setIsDirty(false);
    setEditorState((prev) => ({
      ...prev,
      currentTime: 0,
      isPlaying: false,
      selectedElementId: starterBg.id,
    }));
    await refreshSavedProjects();
    setActiveView('editor');
  };

  const handleOpenSavedProject = async (id: string) => {
    const loaded = await loadLocalProject(id);
    if (!loaded) return;
    stopAllAudio();
    const data = loaded.project;
    setActiveProjectId(id);
    setProjectName(data.name || 'Untitled Project');
    setCurrentFilePath(loaded.filePath);
    setSettings(data.settings);
    setElements(data.elements);
    setTracks(data.tracks && data.tracks.length > 0 ? data.tracks : [...DEFAULT_TRACKS]);
    setProjectAssets(data.assets && Array.isArray(data.assets) ? data.assets : DEFAULT_PROJECT_ASSETS);
    historyRef.current = { past: [], future: [] };
    setCanUndo(false);
    setCanRedo(false);
    setIsDirty(false);
    setEditorState((prev) => ({
      ...prev,
      currentTime: 0,
      isPlaying: false,
      selectedElementId: data.elements[0]?.id || null,
    }));
    setActiveView('editor');
  };

  const handleRenameSavedProject = async (id: string, nextName: string) => {
    await renameLocalProject(id, nextName);
    if (activeProjectIdRef.current === id) setProjectName(nextName);
    await refreshSavedProjects();
  };

  const handleDuplicateSavedProject = async (id: string) => {
    await duplicateLocalProject(id);
    await refreshSavedProjects();
  };

  const handleDeleteSavedProject = async (id: string) => {
    await deleteLocalProject(id);
    if (activeProjectIdRef.current === id) setActiveProjectId(null);
    await refreshSavedProjects();
  };

  const handleSaveProject = async (saveAs = false) => {
    const projectData = buildCurrentProjectSnapshot();
    const summary = await saveLocalProject(projectData, activeProjectIdRef.current, currentFilePathRef.current);
    setActiveProjectId(summary.id);
    const res = await saveProjectToDisk(projectData, saveAs ? null : currentFilePathRef.current);
    if (!res.cancelled) {
      if (res.savedPath) {
        setCurrentFilePath(res.savedPath);
        await saveLocalProject(projectData, summary.id, res.savedPath);
      }
      setIsDirty(false);
      await refreshSavedProjects();
      showToast(`Saved ${projectData.name}.rcproj`);
    }
  };

  const handleOpenProject = async () => {
    const opened = await openProjectFromDisk();
    if (!opened) return;
    const data = opened.project;
    const summary = await saveLocalProject(data, null, opened.path);
    setActiveProjectId(summary.id);
    setProjectName(data.name || 'Imported Project');
    setCurrentFilePath(opened.path);
    setSettings(data.settings);
    setElements(data.elements);
    setTracks(data.tracks && data.tracks.length > 0 ? data.tracks : [...DEFAULT_TRACKS]);
    if (data.assets && Array.isArray(data.assets)) setProjectAssets(data.assets);
    historyRef.current = { past: [], future: [] };
    setCanUndo(false);
    setCanRedo(false);
    setIsDirty(false);
    stopAllAudio();
    setEditorState((prev) => ({
      ...prev,
      currentTime: 0,
      isPlaying: false,
      selectedElementId: data.elements[0]?.id || null,
    }));
    await refreshSavedProjects();
    setActiveView('editor');
    showToast(`Opened ${data.name}`);
  };

  const handleSelectTemplate = async (tpl: ProjectTemplate) => {
    stopAllAudio();
    const nextSettings = JSON.parse(JSON.stringify(tpl.settings));
    const nextTracks = JSON.parse(JSON.stringify(tpl.tracks));
    const nextElements = JSON.parse(JSON.stringify(tpl.elements));
    const summary = await saveLocalProject(
      {
        version: '2.0',
        name: tpl.name,
        settings: nextSettings,
        tracks: nextTracks,
        elements: nextElements,
        assets: DEFAULT_PROJECT_ASSETS,
        savedAt: new Date().toISOString(),
      },
      null,
      null
    );
    setActiveProjectId(summary.id);
    setProjectName(tpl.name);
    setCurrentFilePath(null);
    setSettings(nextSettings);
    setTracks(nextTracks);
    setElements(nextElements);
    setProjectAssets(DEFAULT_PROJECT_ASSETS);
    historyRef.current = { past: [], future: [] };
    setCanUndo(false);
    setCanRedo(false);
    setIsDirty(false);
    setEditorState((prev) => ({
      ...prev,
      currentTime: 0,
      isPlaying: false,
      selectedElementId: tpl.elements[1]?.id || tpl.elements[0]?.id || null,
    }));
    await refreshSavedProjects();
    setActiveView('editor');
  };

  // Keyboard shortcuts
  useEffect(() => {
    const isEditable = (target: EventTarget | null) => {
      if (!target || !(target instanceof HTMLElement)) return false;
      const tag = target.tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeViewRef.current !== 'editor') return;
      if (e.defaultPrevented) return;
      const inInput = isEditable(e.target);
      const isCtrl = e.ctrlKey || e.metaKey;

      if (isCtrl && e.code === 'KeyS') {
        e.preventDefault();
        handleSaveProject(e.shiftKey);
        return;
      }
      if (e.code === 'Escape') {
        if (inInput) (e.target as HTMLElement).blur();
        else setEditorState((prev) => ({ ...prev, selectedElementId: null }));
        return;
      }
      if (inInput) return;

      if (isCtrl && !e.shiftKey && e.code === 'KeyZ') { e.preventDefault(); handleUndo(); return; }
      if ((isCtrl && e.shiftKey && e.code === 'KeyZ') || (isCtrl && e.code === 'KeyY')) { e.preventDefault(); handleRedo(); return; }
      if (isCtrl && e.code === 'KeyC') { e.preventDefault(); handleCopy(); return; }
      if (isCtrl && e.code === 'KeyV') { e.preventDefault(); handlePaste(); return; }
      if (isCtrl && e.code === 'KeyD') { e.preventDefault(); handleDuplicate(); return; }
      if (e.code === 'Delete' || e.code === 'Backspace') {
        if (editorStateRef.current.selectedElementId) {
          e.preventDefault();
          handleDeleteElement(editorStateRef.current.selectedElementId);
        }
        return;
      }
      if (e.code === 'Space') { e.preventDefault(); handleTogglePlay(); return; }

      const frameDur = 1 / (settingsRef.current.fps || 30);
      if (e.code === 'ArrowLeft') { e.preventDefault(); handleSeek(editorStateRef.current.currentTime - (e.shiftKey ? 1 : frameDur)); }
      if (e.code === 'ArrowRight') { e.preventDefault(); handleSeek(editorStateRef.current.currentTime + (e.shiftKey ? 1 : frameDur)); }
      if (e.code === 'Home') { e.preventDefault(); handleSeek(0); }
      if (e.code === 'End') { e.preventDefault(); handleSeek(settingsRef.current.duration); }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Filter out elements on muted visual tracks for preview & export parity
  const mutedTrackIds = new Set(tracks.filter((t) => t.muted).map((t) => t.id));
  const activeElements = elements.map((el) =>
    mutedTrackIds.has(el.trackId) ? { ...el, visible: false } : el
  );

  const selectedElement = elements.find((el) => el.id === editorState.selectedElementId) || null;

  if (activeView === 'home') {
    return (
      <>
        <ProjectsHub
          projects={savedProjects}
          licenseTier={license.tier}
          priceDisplay={license.priceDisplay}
          onCreateBlank={handleCreateBlankProject}
          onOpenSavedProject={handleOpenSavedProject}
          onOpenFromDisk={handleOpenProject}
          onSelectTemplate={handleSelectTemplate}
          onRenameProject={handleRenameSavedProject}
          onDuplicateProject={handleDuplicateSavedProject}
          onDeleteProject={handleDeleteSavedProject}
          onOpenUpgrade={() => setIsUpgradeOpen(true)}
        />
        <ProUpgradeModal
          isOpen={isUpgradeOpen}
          onClose={() => setIsUpgradeOpen(false)}
          license={license}
          onLicenseChanged={handleLicenseChanged}
        />
      </>
    );
  }

  return (
    <div className="editor-root">
      <Header
        projectName={projectName}
        isDirty={isDirty}
        onUpdateProjectName={(n) => { setProjectName(n); setIsDirty(true); }}
        settings={settings}
        onUpdateSettings={(newS) => {
          setIsDirty(true);
          setSettings((prev) => {
            const updated = { ...prev, ...newS };
            if (newS.duration !== undefined) {
              const minNeeded = Math.max(1, ...elementsRef.current.map((el) => el.startTime + el.duration));
              updated.duration = Math.max(minNeeded, newS.duration);
            }
            return updated;
          });
        }}
        onExportClick={() => setIsExportModalOpen(true)}
        onSaveProject={() => handleSaveProject(false)}
        onOpenProject={handleOpenProject}
        onSaveProjectAs={() => handleSaveProject(true)}
        onOpenTemplates={handleGoHome}
        onOpenUpgrade={() => setIsUpgradeOpen(true)}
        licenseTier={license.tier}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={handleUndo}
        onRedo={handleRedo}
      />

      {/* Main Workspace */}
      <div className="editor-workspace">
        <FluentSidebar
          activeTab={railTab}
          isDrawerOpen={isDrawerOpen}
          onSelectTab={setRailTab}
          onToggleDrawer={setIsDrawerOpen}
          settings={settings}
          onUpdateSettings={(newS) => {
            setIsDirty(true);
            setSettings((prev) => {
              const updated = { ...prev, ...newS };
              if (newS.duration !== undefined) {
                const minNeeded = Math.max(1, ...elementsRef.current.map((el) => el.startTime + el.duration));
                updated.duration = Math.max(minNeeded, newS.duration);
              }
              return updated;
            });
          }}
          elements={elements}
          selectedElementId={editorState.selectedElementId}
          projectAssets={projectAssets}
          licenseTier={license.tier}
          onOpenUpgrade={() => setIsUpgradeOpen(true)}
          onAddElement={handleAddElement}
          onImportAsset={handleImportAsset}
          onSetWallpaper={handleSetWallpaper}
          onSelectElement={(id) => setEditorState((prev) => ({ ...prev, selectedElementId: id }))}
          onUpdateElement={handleUpdateElement}
          onDeleteElement={handleDeleteElement}
          onReorderLayer={handleReorderLayer}
        />

        {/* Center Stage */}
        <section className="editor-stage-area">
          <CanvasStage
            elements={activeElements}
            currentTime={editorState.currentTime}
            settings={settings}
            selectedElementId={editorState.selectedElementId}
            previewZoom={editorState.previewZoom}
            isPlaying={editorState.isPlaying}
            isMuted={editorState.isMuted}
            licenseTier={license.tier}
            onUpdateSettings={(newS) => {
              setIsDirty(true);
              setSettings((prev) => ({ ...prev, ...newS }));
            }}
            onOpenUpgrade={() => setIsUpgradeOpen(true)}
            onSelectElement={(id) => setEditorState((prev) => ({ ...prev, selectedElementId: id }))}
            onUpdateElement={handleUpdateElement}
            onZoomChange={(zoom) => setEditorState((prev) => ({ ...prev, previewZoom: zoom }))}
            onInteractionStart={() => recordSnapshot()}
            onSeek={handleSeek}
          />

          <PlaybackControls
            currentTime={editorState.currentTime}
            duration={settings.duration}
            isPlaying={editorState.isPlaying}
            isLooping={editorState.isLooping}
            isMuted={editorState.isMuted}
            onTogglePlay={handleTogglePlay}
            onToggleLoop={() => setEditorState((prev) => ({ ...prev, isLooping: !prev.isLooping }))}
            onToggleMute={() => setEditorState((prev) => ({ ...prev, isMuted: !prev.isMuted }))}
            onSeek={handleSeek}
            onStepFrame={(frames) => handleSeek(editorState.currentTime + frames * (1 / settings.fps))}
          />
        </section>

        {/* Right Property Inspector */}
        <aside className="editor-inspector" onClick={(e) => e.stopPropagation()}>
          <div className="panel-header">
            <span>Inspector</span>
            {selectedElement && (
              <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 400, maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {selectedElement.name}
              </span>
            )}
          </div>
          <div className="inspector-body">
            <PropertyInspector
              selectedElement={selectedElement}
              onUpdateElement={handleUpdateElement}
              onDeleteElement={handleDeleteElement}
              projectAssets={projectAssets}
              onImportAsset={handleImportAsset}
              currentTime={editorState.currentTime}
              projectDuration={settings.duration}
              onSeek={handleSeek}
              onInteractionStart={() => recordSnapshot()}
            />
          </div>
        </aside>
      </div>

      {/* Bottom Multi-Track Timeline */}
      <Timeline
        elements={elements}
        tracks={tracks}
        currentTime={editorState.currentTime}
        duration={settings.duration}
        zoom={editorState.zoom}
        selectedElementId={editorState.selectedElementId}
        onSeek={handleSeek}
        onSelectElement={(id) => setEditorState((prev) => ({ ...prev, selectedElementId: id }))}
        onUpdateElement={handleUpdateElement}
        onDeleteElement={handleDeleteElement}
        onSplitClip={handleSplitClip}
        onZoomChange={(zoom) => setEditorState((prev) => ({ ...prev, zoom }))}
        onExtendDuration={(newDur) => setSettings((prev) => ({ ...prev, duration: newDur }))}
        onInteractionStart={() => recordSnapshot()}
        onAddTrack={handleAddTrack}
        onToggleTrackMute={handleToggleTrackMute}
        onToggleTrackLock={handleToggleTrackLock}
      />

      {/* Modals */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        settings={settings}
        elements={activeElements}
        projectName={projectName}
        licenseTier={license.tier}
        onOpenUpgrade={() => {
          setIsExportModalOpen(false);
          setIsUpgradeOpen(true);
        }}
      />

      <ProUpgradeModal
        isOpen={isUpgradeOpen}
        onClose={() => setIsUpgradeOpen(false)}
        license={license}
        onLicenseChanged={(next) => setLicense(next)}
      />

      {/* Subtle Toast Notification */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            background: 'rgba(16, 20, 28, 0.94)',
            border: '1px solid var(--accent)',
            color: '#fff',
            padding: '10px 16px',
            borderRadius: '8px',
            fontSize: '12px',
            fontWeight: 500,
            boxShadow: '0 10px 30px rgba(0,0,0,0.6)',
            zIndex: 200,
          }}
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
};

export default App;
