import { RetroTheme } from '../types/editor';

/**
 * RetroCut Original Asset Registry
 * 100% original, Microsoft-Store-clean retro 2000s wallpapers, icons, cursors,
 * synthesized sound effects, OS color themes, and Byte mascot companion.
 */

export interface XpWallpaperPreset {
  id: string;
  name: string;
  src: string;
  proOnly?: boolean;
}

export interface XpSoundPreset {
  id: string;
  name: string;
  description: string;
  src: string;
  duration: number;
}

export interface XpIconPreset {
  id: string;
  label: string;
  src: string;
}

export interface XpCursorPreset {
  id: string;
  label: string;
  src: string;
}

export interface RetroThemePalette {
  id: RetroTheme;
  name: string;
  proOnly?: boolean;
  borderColor: string;
  windowBg: string;
  titleActiveTop: string;
  titleActiveMid: string;
  titleActiveBottom: string;
  titleInactiveTop: string;
  titleInactiveBottom: string;
  titleTextShadow: string;
  taskbarTop: string;
  taskbarMid: string;
  taskbarBottom: string;
  startTop: string;
  startBottom: string;
  trayTop: string;
  trayBottom: string;
  closeBtnTop: string;
  closeBtnBottom: string;
  minMaxBtnTop: string;
  minMaxBtnBottom: string;
  menuDivider: string;
  statusText: string;
}

export const RETRO_THEMES: Record<RetroTheme, RetroThemePalette> = {
  'luna-blue': {
    id: 'luna-blue',
    name: 'Classic Blue',
    borderColor: '#0055EA',
    windowBg: '#ECE9D8',
    titleActiveTop: '#0058EE',
    titleActiveMid: '#3593FF',
    titleActiveBottom: '#0045D0',
    titleInactiveTop: '#7697C6',
    titleInactiveBottom: '#688BB9',
    titleTextShadow: '#0f3b82',
    taskbarTop: '#245DDB',
    taskbarMid: '#1F52C8',
    taskbarBottom: '#143586',
    startTop: '#3C9E3C',
    startBottom: '#1E5A1E',
    trayTop: '#0F8EEF',
    trayBottom: '#0D42A6',
    closeBtnTop: '#E06C52',
    closeBtnBottom: '#C93B1D',
    minMaxBtnTop: '#3884EA',
    minMaxBtnBottom: '#1E52BC',
    menuDivider: '#D5D2C2',
    statusText: '#444444',
  },
  'olive-green': {
    id: 'olive-green',
    name: 'Olive Homestead',
    proOnly: true,
    borderColor: '#6F8B50',
    windowBg: '#F1EFE2',
    titleActiveTop: '#8FA86C',
    titleActiveMid: '#A6BC82',
    titleActiveBottom: '#6E884E',
    titleInactiveTop: '#B5BDA3',
    titleInactiveBottom: '#9EA88B',
    titleTextShadow: '#3D5025',
    taskbarTop: '#8DA569',
    taskbarMid: '#7D965A',
    taskbarBottom: '#5D743F',
    startTop: '#E08E2B',
    startBottom: '#B56312',
    trayTop: '#9AB276',
    trayBottom: '#688148',
    closeBtnTop: '#E07A52',
    closeBtnBottom: '#C24A22',
    minMaxBtnTop: '#9BB477',
    minMaxBtnBottom: '#6A8348',
    menuDivider: '#D9D6C4',
    statusText: '#44483B',
  },
  'silver-metallic': {
    id: 'silver-metallic',
    name: 'Silver Metallic',
    proOnly: true,
    borderColor: '#767A8E',
    windowBg: '#EDEDEF',
    titleActiveTop: '#D4D6E2',
    titleActiveMid: '#B5B8CA',
    titleActiveBottom: '#8C90A6',
    titleInactiveTop: '#E4E5EC',
    titleInactiveBottom: '#C8CAD6',
    titleTextShadow: '#46495C',
    taskbarTop: '#C9CBD8',
    taskbarMid: '#AEB1C2',
    taskbarBottom: '#7E8296',
    startTop: '#4DA64D',
    startBottom: '#2B6E2B',
    trayTop: '#B8BBCB',
    trayBottom: '#86899D',
    closeBtnTop: '#DC6A5A',
    closeBtnBottom: '#B83A28',
    minMaxBtnTop: '#C0C3D4',
    minMaxBtnBottom: '#898DA4',
    menuDivider: '#CFD1DC',
    statusText: '#3A3C4A',
  },
  'classic-2000': {
    id: 'classic-2000',
    name: 'Classic 2000 Gray',
    proOnly: true,
    borderColor: '#808080',
    windowBg: '#D4D0C8',
    titleActiveTop: '#0A246A',
    titleActiveMid: '#3A6EA5',
    titleActiveBottom: '#0A246A',
    titleInactiveTop: '#808080',
    titleInactiveBottom: '#A8A8A8',
    titleTextShadow: '#041236',
    taskbarTop: '#D4D0C8',
    taskbarMid: '#D4D0C8',
    taskbarBottom: '#BDB8AE',
    startTop: '#D4D0C8',
    startBottom: '#BDB8AE',
    trayTop: '#C8C4BC',
    trayBottom: '#C8C4BC',
    closeBtnTop: '#D4D0C8',
    closeBtnBottom: '#B8B4AC',
    minMaxBtnTop: '#D4D0C8',
    minMaxBtnBottom: '#B8B4AC',
    menuDivider: '#A0A0A0',
    statusText: '#222222',
  },
};

export function getThemePalette(theme?: RetroTheme): RetroThemePalette {
  return RETRO_THEMES[theme || 'luna-blue'] || RETRO_THEMES['luna-blue'];
}

// 1. Original Retro 2000s Wallpapers
export const XP_WALLPAPERS: XpWallpaperPreset[] = [
  { id: 'meadow-hills', name: 'Sunny Meadow Hills', src: '/assets/retro/wallpapers/meadow_hills.jpg' },
  { id: 'ocean-horizon', name: 'Azure Ocean Horizon', src: '/assets/retro/wallpapers/ocean_horizon.jpg' },
  { id: 'autumn-trail', name: 'Golden Autumn Trail', src: '/assets/retro/wallpapers/autumn_trail.jpg' },
  { id: 'cyber-crystal', name: 'Aero Crystal Waves', src: '/assets/retro/wallpapers/cyber_crystal.jpg' },
  { id: 'sunset-dunes', name: 'Twilight Crimson Dunes', src: '/assets/retro/wallpapers/sunset_dunes.jpg', proOnly: true },
  { id: 'midnight-aurora', name: 'Cosmic Nebula Vortex', src: '/assets/retro/wallpapers/midnight_aurora.jpg', proOnly: true },
  { id: 'spring-tulips', name: 'Spring Tulip Fields', src: '/assets/retro/wallpapers/spring_tulips.jpg', proOnly: true },
  { id: 'zen-lake', name: 'Emerald Mountain Lake', src: '/assets/retro/wallpapers/zen_lake.jpg', proOnly: true },
];

// 2. Original Synthesized Retro System Sound Effects (100% Royalty-Free)
export const XP_SOUNDS: XpSoundPreset[] = [
  { id: 'startup', name: 'Retro OS Startup', description: 'Warm Nostalgic Boot Chime', src: '/assets/retro/sounds/startup.wav', duration: 3.4 },
  { id: 'shutdown', name: 'Retro OS Shutdown', description: 'Four-Note Descending Chime', src: '/assets/retro/sounds/shutdown.wav', duration: 2.6 },
  { id: 'logon', name: 'Desktop Logon', description: 'Welcoming 3-Note Chime', src: '/assets/retro/sounds/logon.wav', duration: 1.9 },
  { id: 'logoff', name: 'Desktop Logoff', description: 'Soft Farewell Chime', src: '/assets/retro/sounds/logoff.wav', duration: 1.8 },
  { id: 'critical_stop', name: 'Critical Stop', description: 'Deep Resonant Error Chord', src: '/assets/retro/sounds/critical_stop.wav', duration: 0.75 },
  { id: 'error', name: 'System Error', description: 'Classic Two-Tone Alert', src: '/assets/retro/sounds/error.wav', duration: 0.65 },
  { id: 'exclamation', name: 'Exclamation Alert', description: 'Bright Attention Ping', src: '/assets/retro/sounds/exclamation.wav', duration: 0.75 },
  { id: 'ding', name: 'Crystal Ding', description: 'Default System Ping', src: '/assets/retro/sounds/ding.wav', duration: 0.65 },
  { id: 'balloon', name: 'Notification Pop', description: 'Taskbar Balloon Chime', src: '/assets/retro/sounds/balloon.wav', duration: 0.45 },
  { id: 'recycle', name: 'Trash Crumple', description: 'Paper Crumple Sound', src: '/assets/retro/sounds/recycle.wav', duration: 0.9 },
  { id: 'hardware_insert', name: 'Device Connected', description: 'Rising USB Insert Chirp', src: '/assets/retro/sounds/hardware_insert.wav', duration: 0.7 },
  { id: 'hardware_remove', name: 'Device Removed', description: 'Falling USB Eject Chirp', src: '/assets/retro/sounds/hardware_remove.wav', duration: 0.7 },
  { id: 'information_bar', name: 'Info Bar Alert', description: 'Browser Notification Tone', src: '/assets/retro/sounds/information_bar.wav', duration: 0.55 },
  { id: 'popup_blocked', name: 'Pop-up Blocked', description: 'Security Warning Pop', src: '/assets/retro/sounds/popup_blocked.wav', duration: 0.5 },
  { id: 'mouse_click', name: 'Mouse Click', description: 'Tactile Retro Mouse Click', src: '/assets/retro/sounds/mouse_click.wav', duration: 0.15 },
  { id: 'key_type', name: 'Keyboard Clack', description: 'Mechanical Key Press', src: '/assets/retro/sounds/key_type.wav', duration: 0.12 },
];

// 3. Original Crisp 32x32 Retro Desktop & Dialog Icons
export const XP_ICONS: XpIconPreset[] = [
  { id: 'my-computer', label: 'My Computer', src: '/assets/retro/icons/my_computer.png' },
  { id: 'my-documents', label: 'My Documents', src: '/assets/retro/icons/my_documents.png' },
  { id: 'recycle-bin', label: 'Recycle Bin', src: '/assets/retro/icons/recycle_bin.png' },
  { id: 'recycle-bin-full', label: 'Recycle Bin (Full)', src: '/assets/retro/icons/recycle_bin_full.png' },
  { id: 'folder', label: 'Folder', src: '/assets/retro/icons/folder.png' },
  { id: 'internet', label: 'Retro Browser', src: '/assets/retro/icons/browser.png' },
  { id: 'notepad', label: 'Notepad Document', src: '/assets/retro/icons/notepad.png' },
  { id: 'paint', label: 'Retro Paint', src: '/assets/retro/icons/paint.png' },
  { id: 'terminal', label: 'Command Prompt', src: '/assets/retro/icons/terminal.png' },
  { id: 'media-player', label: 'Media Player', src: '/assets/retro/icons/media_player.png' },
  { id: 'chat', label: 'Instant Messenger', src: '/assets/retro/icons/chat.png' },
  { id: 'search', label: 'Search', src: '/assets/retro/icons/search.png' },
  { id: 'help', label: 'Help & Support', src: '/assets/retro/icons/help.png' },
  { id: 'error', label: 'Critical Error', src: '/assets/retro/icons/error.png' },
  { id: 'warning', label: 'Warning', src: '/assets/retro/icons/warning.png' },
  { id: 'info', label: 'Information', src: '/assets/retro/icons/info.png' },
  { id: 'question', label: 'Question', src: '/assets/retro/icons/question.png' },
];

export const XP_ICON_PATHS: Record<string, string> = Object.fromEntries(
  XP_ICONS.map((ic) => [ic.id, ic.src])
);

// 4. Original Retro Cursors
export const XP_CURSORS: XpCursorPreset[] = [
  { id: 'default', label: 'Standard Arrow', src: '/assets/retro/cursors/arrow.png' },
  { id: 'pointer', label: 'Link Hand Pointer', src: '/assets/retro/cursors/pointer.png' },
  { id: 'hourglass', label: 'Busy / Hourglass', src: '/assets/retro/cursors/wait.png' },
  { id: 'busy', label: 'Arrow with Hourglass', src: '/assets/retro/cursors/busy.png' },
  { id: 'text', label: 'I-Beam Text Selector', src: '/assets/retro/cursors/ibeam.png' },
  { id: 'move', label: '4-Way Move Cursor', src: '/assets/retro/cursors/move.png' },
  { id: 'helpsel', label: 'Help Select', src: '/assets/retro/cursors/helpsel.png' },
  { id: 'no', label: 'Unavailable / No', src: '/assets/retro/cursors/no.png' },
  { id: 'up', label: 'Vertical Arrow', src: '/assets/retro/cursors/up.png' },
  { id: 'size_ns', label: 'Resize Vertical', src: '/assets/retro/cursors/size_ns.png' },
  { id: 'size_we', label: 'Resize Horizontal', src: '/assets/retro/cursors/size_we.png' },
];

export const XP_CURSOR_PATHS: Record<string, string> = {
  ...Object.fromEntries(XP_CURSORS.map((c) => [c.id, c.src])),
  wait: '/assets/retro/cursors/wait.png',
};

// 5. Original RetroCut Mascot: Byte the Desktop Buddy
export interface XpAssistantPosePreset {
  id: string;
  label: string;
  src: string;
}

export const XP_ASSISTANT_POSES: XpAssistantPosePreset[] = [
  { id: 'idle', label: 'Waving / Idle', src: '/assets/retro/assistants/byte/byte_idle.png' },
  { id: 'think', label: 'Thinking / Curious', src: '/assets/retro/assistants/byte/byte_think.png' },
  { id: 'noted', label: 'Taking Notes', src: '/assets/retro/assistants/byte/byte_noted.png' },
  { id: 'listen', label: 'Listening Closely', src: '/assets/retro/assistants/byte/byte_listen.png' },
  { id: 'check', label: 'Approved / Ready', src: '/assets/retro/assistants/byte/byte_check.png' },
  { id: 'cool', label: 'Cool Shades', src: '/assets/retro/assistants/byte/byte_cool.png' },
];

export const XP_ASSISTANT_POSE_MAP: Record<string, string> = Object.fromEntries(
  XP_ASSISTANT_POSES.map((p) => [p.id, p.src])
);

export const XP_ASSISTANT_SHEET = '/assets/retro/assistants/byte/byte_idle_sheet.png';
export const XP_ASSISTANT_SHEET_FRAMES = 16;

// Sample Retro Artwork
export const SAMPLE_ART = {
  paint: '/assets/retro/ui/sample_paint.png',
  player: '/assets/retro/ui/sample_player.png',
  logo: '/assets/retro/ui/retrocut_logo.png',
};

/**
 * Seamlessly migrates legacy project paths (/assets/xp/..., /assets/WindowsXp_Background.jpg)
 * onto RetroCut's clean original /assets/retro/... equivalents when opening older .xpproj files.
 */
export function migrateLegacyAssetPath(src?: string): string {
  if (!src) return '';
  if (src.startsWith('data:') || src.startsWith('blob:') || src.startsWith('http') || src.startsWith('/assets/retro/')) {
    return src;
  }
  const lower = src.toLowerCase();
  if (lower.includes('windowsxp_background') || lower.includes('bliss')) return XP_WALLPAPERS[0].src;
  if (lower.includes('azul')) return XP_WALLPAPERS[1].src;
  if (lower.includes('autumn')) return XP_WALLPAPERS[2].src;
  if (lower.includes('crystal')) return XP_WALLPAPERS[3].src;
  if (lower.includes('desert')) return XP_WALLPAPERS[4].src;
  if (lower.includes('vortec')) return XP_WALLPAPERS[5].src;
  if (lower.includes('tulip')) return XP_WALLPAPERS[6].src;
  if (lower.includes('peace') || lower.includes('ascent')) return XP_WALLPAPERS[7].src;
  if (lower.includes('paint.jpg')) return SAMPLE_ART.paint;
  if (lower.includes('cdplayer.jpg')) return SAMPLE_ART.player;
  if (lower.includes('clippy')) return XP_ASSISTANT_POSE_MAP.idle;
  if (lower.includes('/assets/xp/sounds/')) {
    const fname = src.split('/').pop() || 'ding.wav';
    const match = XP_SOUNDS.find((s) => s.src.endsWith('/' + fname));
    return match ? match.src : XP_SOUNDS[7].src;
  }
  if (lower.includes('/assets/xp/wallpapers/')) return XP_WALLPAPERS[0].src;
  return src;
}

// Play sound preview helper
let currentAudio: HTMLAudioElement | null = null;
export function playXpSound(soundSrc: string) {
  try {
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    }
    const audio = new Audio(soundSrc);
    currentAudio = audio;
    audio.play().catch((err) => {
      console.warn('Audio preview playback blocked or failed:', err);
    });
  } catch (err) {
    console.error('Audio play error:', err);
  }
}
