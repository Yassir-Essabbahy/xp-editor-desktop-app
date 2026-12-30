export type ElementType =
  | 'wallpaper'
  | 'xp-window'
  | 'image-viewer'
  | 'dialog'
  | 'desktop-icon'
  | 'text'
  | 'cursor'
  | 'taskbar'
  | 'audio'
  | 'video'
  | 'assistant'
  | 'bsod'
  | 'progress-dialog'
  | 'terminal'
  | 'messenger'
  | 'error-cascade';

export type RetroTheme = 'luna-blue' | 'olive-green' | 'silver-metallic' | 'classic-2000';

export type KeyframeProperty = 'x' | 'y' | 'width' | 'height' | 'rotation' | 'opacity' | 'volume';
export type KeyframeEasing = 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out';

export type EntranceAnimation =
  | 'none'
  | 'fade'
  | 'slide-left'
  | 'slide-right'
  | 'slide-up'
  | 'slide-down'
  | 'zoom-in'
  | 'pop-in';

export interface Keyframe {
  id: string;
  time: number; // in seconds relative to element startTime (0 <= time <= duration)
  property: KeyframeProperty;
  value: number;
  easing?: KeyframeEasing;
}

export interface BaseElement {
  id: string;
  name: string;
  type: ElementType;
  trackId: string;
  startTime: number; // in seconds
  duration: number;  // in seconds
  x: number;         // percentage in canvas (0 - 100)
  y: number;         // percentage in canvas (0 - 100)
  width: number;     // percentage in canvas (0 - 100)
  height: number;    // percentage in canvas (0 - 100)
  rotation?: number; // rotation in degrees around center (default 0)
  zIndex: number;
  opacity: number;
  visible: boolean;
  locked: boolean;
  keyframes?: Keyframe[];
  // Entrance & exit motion presets (visual elements; evaluated on top of keyframes)
  entranceAnimation?: EntranceAnimation;
  entranceDuration?: number; // seconds (default 0.5, 0 = instant)
  exitAnimation?: EntranceAnimation;
  exitDuration?: number; // seconds (default 0.5, 0 = instant)
}

export interface DesktopIconItem {
  id: string;
  label: string;
  iconType:
    | 'my-computer'
    | 'recycle-bin'
    | 'recycle-bin-full'
    | 'folder'
    | 'internet'
    | 'my-documents'
    | 'notepad'
    | 'search'
    | 'help'
    | 'error'
    | 'warning'
    | 'info'
    | 'question'
    | 'terminal'
    | 'media-player'
    | 'chat'
    | 'paint'
    | string;
  x: number; // percentage
  y: number; // percentage
}

export interface WallpaperElement extends BaseElement {
  type: 'wallpaper';
  imageSrc: string;
  showDesktopIcons?: boolean;
  showTaskbar?: boolean;
  desktopIcons?: DesktopIconItem[];
}

export interface XpWindowElement extends BaseElement {
  type: 'xp-window';
  title: string;
  icon?: string;
  windowType: 'generic' | 'notepad' | 'paint' | 'cdplayer' | 'browser' | 'error' | 'message-box';
  isActive: boolean;
  hasMenuBar: boolean;
  menuItems?: string[];
  hasStatusBar?: boolean;
  statusText?: string;
  contentImageSrc?: string;
  contentVideoSrc?: string;
  contentText?: string;
  typewriterEffect?: boolean;
  typewriterSpeed?: number; // chars/sec
  urlBarText?: string; // shown when windowType === 'browser'
  fitMode?: 'contain' | 'cover';
  isMaximized?: boolean;
}

export interface ImageViewerElement extends BaseElement {
  type: 'image-viewer';
  title: string;
  imageSrc: string;
  imageName: string;
  zoomLevel?: number;
  rotation?: number; // 0, 90, 180, 270
  fitMode?: 'contain' | 'cover' | 'none';
  isActive: boolean;
}

export interface DialogElement extends BaseElement {
  type: 'dialog';
  dialogTitle: string;
  message: string;
  iconType: 'error' | 'warning' | 'info' | 'question';
  buttonLayout?: 'ok' | 'ok-cancel' | 'yes-no' | 'retry-cancel';
  soundEffect?: boolean;
}

export interface DesktopIconElement extends BaseElement {
  type: 'desktop-icon';
  label: string;
  iconType: DesktopIconItem['iconType'];
  isSelected?: boolean;
}

export interface CursorElement extends BaseElement {
  type: 'cursor';
  cursorType:
    | 'default'
    | 'pointer'
    | 'hourglass'
    | 'text'
    | 'move'
    | 'busy'
    | 'helpsel'
    | 'no'
    | 'up'
    | 'size_ns'
    | 'size_we'
    | string;
  showMovementPath?: boolean;
  clickEffect?: 'none' | 'ripple' | 'press';
  clickTimestamps?: number[]; // element-relative timestamps (seconds) when click ripple triggers
}

export interface TextElement extends BaseElement {
  type: 'text';
  text: string;
  fontSize: number;
  color: string;
  fontFamily: string;
  balloonStyle?: boolean;
  balloonTitle?: string;
}

export interface TaskbarElement extends BaseElement {
  type: 'taskbar';
  startMenuOpen?: boolean;
  startLabel?: string;
  userName?: string;
  timeString?: string;
  activeWindowTitles?: string[];
}

export interface AudioElement extends BaseElement {
  type: 'audio';
  audioSrc: string;
  volume: number; // 0 to 1
  loop?: boolean;
  fadeInDuration?: number; // seconds
  fadeOutDuration?: number; // seconds
  mediaOffset?: number; // source trim in-point in seconds
  assetId?: string;
}

export interface VideoElement extends BaseElement {
  type: 'video';
  videoSrc: string;
  volume: number;
  fitMode?: 'contain' | 'cover';
  loop?: boolean;
  mediaOffset?: number; // source trim in-point in seconds
  assetId?: string;
  windowFramed?: boolean; // optionally wrap video inside a retro OS media window!
  windowTitle?: string;
}

export type AssistantCharacter = 'byte' | 'clippy';
export type AssistantPose = 'idle' | 'think' | 'noted' | 'listen' | 'check' | 'cool';
export type BubblePosition = 'left' | 'right' | 'top' | 'top-left' | 'top-right';

export interface DialogueKeyframe {
  id: string;
  time: number; // element-relative timestamp in seconds
  dialogueText: string;
  pose?: AssistantPose;
  bubblePosition?: BubblePosition;
  showDialogue?: boolean;
}

export interface AssistantElement extends BaseElement {
  type: 'assistant';
  character: AssistantCharacter;
  pose: AssistantPose;
  isAnimated?: boolean;
  animationSpeed?: number;

  // Dialogue bubble settings
  showDialogue?: boolean;
  dialogueText?: string;
  bubblePosition?: BubblePosition;
  bubbleWidth?: number;
  bubbleBgColor?: string;
  bubbleTextColor?: string;
  bubbleBorderColor?: string;
  bubbleFontSize?: number;
  bubbleFontFamily?: string;
  bubblePadding?: number;
  bubbleCornerRadius?: number;

  // Typewriter text animation
  typewriterEffect?: boolean;
  typewriterSpeed?: number;

  // Legacy fade-in / fade-out
  fadeInDuration?: number;
  fadeOutDuration?: number;

  // Dialogue keyframe animation
  dialogueKeyframes?: DialogueKeyframe[];
}

// --- NEW COMPLETE RETRO ELEMENTS ---

export interface BsodElement extends BaseElement {
  type: 'bsod';
  headerText: string;
  errorCode: string;
  moduleName: string;
  detailsText: string;
  bgColor?: string;
  animateDump?: boolean;
}

export interface ProgressDialogElement extends BaseElement {
  type: 'progress-dialog';
  dialogTitle: string;
  actionText: string;
  fromToText: string;
  speedText: string;
  progressStart: number; // 0-100
  progressEnd: number;   // 0-100
}

export interface TerminalElement extends BaseElement {
  type: 'terminal';
  windowTitle: string;
  promptPrefix: string;
  commandText: string;
  textColor?: string;
  bgColor?: string;
  typewriterEffect?: boolean;
  typewriterSpeed?: number;
}

export interface MessengerMessage {
  id: string;
  sender: string;
  text: string;
  timeOffset: number; // seconds after element startTime when message appears
  isMe: boolean;
}

export interface MessengerElement extends BaseElement {
  type: 'messenger';
  windowTitle: string;
  contactName: string;
  statusText: string;
  messages: MessengerMessage[];
  showTypingIndicator?: boolean;
}

export interface ErrorCascadeElement extends BaseElement {
  type: 'error-cascade';
  dialogTitle: string;
  message: string;
  iconType: 'error' | 'warning' | 'info' | 'question';
  count: number;       // max cascaded windows (e.g. 12)
  stepX: number;       // percentage offset per step (e.g. 2.4)
  stepY: number;       // percentage offset per step (e.g. 3.0)
  intervalSec: number; // seconds between each popup spawning (e.g. 0.14)
}

export type CanvasElement =
  | WallpaperElement
  | XpWindowElement
  | ImageViewerElement
  | DialogElement
  | DesktopIconElement
  | CursorElement
  | TextElement
  | TaskbarElement
  | AudioElement
  | VideoElement
  | AssistantElement
  | BsodElement
  | ProgressDialogElement
  | TerminalElement
  | MessengerElement
  | ErrorCascadeElement;

export interface Track {
  id: string;
  name: string;
  type: 'video' | 'overlay' | 'audio';
  color: string;
  muted?: boolean;
  solo?: boolean;
  locked?: boolean;
}

export interface CrtFilterSettings {
  enabled: boolean;
  scanlines: number;          // 0 to 1
  vignette: number;           // 0 to 1
  chromaticAberration: number;// 0 to 1
  noise: number;              // 0 to 1
}

export type AspectRatio = '16:9' | '4:3' | '9:16' | '1:1';

export interface CompositionSettings {
  width: number;
  height: number;
  fps: number;
  duration: number; // total duration in seconds
  aspectRatio: AspectRatio;
  theme?: RetroTheme;
  crtFilter?: CrtFilterSettings;
}

export interface EditorState {
  currentTime: number;
  isPlaying: boolean;
  isLooping?: boolean;
  isMuted?: boolean;
  zoom: number;
  previewZoom: number;
  selectedElementId: string | null;
  activeSidebarTab: 'assets' | 'properties' | 'layers';
}

export interface ProjectAsset {
  id: string;
  name: string;
  type: 'image' | 'video' | 'audio';
  src: string;
  thumbnail?: string;
  size?: number;
  duration?: number;
  addedAt?: string;
}

export interface ProjectData {
  version: string;
  name: string;
  settings: CompositionSettings;
  elements: CanvasElement[];
  tracks?: Track[];
  assets?: ProjectAsset[];
  savedAt: string;
}
