import {
  CanvasElement,
  XpWindowElement,
  WallpaperElement,
  ImageViewerElement,
  DialogElement,
  DesktopIconElement,
  TextElement,
  CursorElement,
  AssistantElement,
  VideoElement,
  AudioElement,
  TaskbarElement,
  BsodElement,
  ProgressDialogElement,
  TerminalElement,
  MessengerElement,
  ErrorCascadeElement,
  RetroTheme,
  CrtFilterSettings,
} from '../types/editor';
import { formatFriendlyTitle } from './filePicker';
import {
  getAnimatedElementProps,
  getTransitionedElementProps,
  evaluateAssistantDialogue,
  evaluateTransitions,
  evaluateAudioVolume,
} from './keyframeAnimation';
import {
  XP_ICON_PATHS,
  XP_CURSOR_PATHS,
  XP_ASSISTANT_SHEET,
  XP_ASSISTANT_SHEET_FRAMES,
  XP_ASSISTANT_POSE_MAP,
  SAMPLE_ART,
  getThemePalette,
  RetroThemePalette,
} from './xpAssets';

export interface RenderFrameOptions {
  theme?: RetroTheme;
  crtFilter?: CrtFilterSettings;
  showFreeBadge?: boolean;
}

const imageCache = new Map<string, HTMLImageElement>();
const videoPool = new Map<string, HTMLVideoElement>();
const audioPool = new Map<string, HTMLAudioElement>();
const mediaSourceMap = new WeakMap<HTMLMediaElement, { ctx: AudioContext; gain: GainNode }>();

export function preloadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(new Image());
      return;
    }
    if (imageCache.has(src)) {
      resolve(imageCache.get(src)!);
      return;
    }
    const img = new Image();
    if (src.startsWith('http://') || src.startsWith('https://')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = () => resolve(img);
    img.src = src;
  });
}

export async function preloadCompositionAssets(elements: CanvasElement[]): Promise<void> {
  const promises: Promise<HTMLImageElement>[] = [
    preloadImage(SAMPLE_ART.logo),
    ...Object.values(XP_ICON_PATHS).map((p) => preloadImage(p)),
  ];
  const mediaPromises: Promise<unknown>[] = [];

  elements.forEach((el) => {
    if (el.type === 'wallpaper') {
      const wall = el as WallpaperElement;
      if (wall.imageSrc) promises.push(preloadImage(wall.imageSrc));
    } else if (el.type === 'xp-window' && (el as XpWindowElement).contentImageSrc) {
      promises.push(preloadImage((el as XpWindowElement).contentImageSrc!));
    } else if (el.type === 'image-viewer' && (el as ImageViewerElement).imageSrc) {
      promises.push(preloadImage((el as ImageViewerElement).imageSrc));
    } else if (el.type === 'cursor') {
      const cursorPath = XP_CURSOR_PATHS[(el as CursorElement).cursorType] || XP_CURSOR_PATHS['default'];
      if (cursorPath) promises.push(preloadImage(cursorPath));
    } else if (el.type === 'assistant') {
      promises.push(preloadImage(XP_ASSISTANT_SHEET));
      Object.values(XP_ASSISTANT_POSE_MAP).forEach((src) => promises.push(preloadImage(src)));
    } else if (el.type === 'video') {
      mediaPromises.push(preloadVideoForElement(el as VideoElement));
    } else if (el.type === 'audio') {
      const src = (el as AudioElement).audioSrc;
      if (src && !src.startsWith('builtin:')) {
        mediaPromises.push(preloadAudioForElement(el as AudioElement));
      }
    }
  });

  await Promise.all(promises);
  await Promise.all(
    mediaPromises.map((p) =>
      Promise.race([p, new Promise((resolve) => setTimeout(resolve, 5000)).then(() => null)]).catch(() => null)
    )
  );
}

export function getVideoElement(el: VideoElement): HTMLVideoElement | null {
  if (!el.videoSrc) return null;
  let v = videoPool.get(el.id);
  if (v && v.dataset.src === el.videoSrc) return v;
  if (v) {
    try { v.pause(); } catch {}
    v.removeAttribute('src');
    videoPool.delete(el.id);
  }
  v = document.createElement('video');
  v.muted = false;
  v.playsInline = true;
  (v as any).playsinline = true;
  v.preload = 'auto';
  v.loop = !!el.loop;
  (v as any).disablePictureInPicture = true;
  if (el.videoSrc.startsWith('http://') || el.videoSrc.startsWith('https://')) {
    v.crossOrigin = 'anonymous';
  }
  v.dataset.src = el.videoSrc;
  v.src = el.videoSrc;
  try { v.load(); } catch {}
  videoPool.set(el.id, v);
  return v;
}

export function preloadVideoForElement(el: VideoElement): Promise<HTMLVideoElement | null> {
  return new Promise((resolve) => {
    const v = getVideoElement(el);
    if (!v) { resolve(null); return; }
    if (v.readyState >= 2) { resolve(v); return; }
    const done = () => { cleanup(); resolve(v); };
    const fail = () => { cleanup(); resolve(v); };
    const cleanup = () => {
      v.removeEventListener('canplay', done);
      v.removeEventListener('error', fail);
    };
    v.addEventListener('canplay', done);
    v.addEventListener('error', fail);
    setTimeout(() => { cleanup(); resolve(v); }, 5000);
  });
}

/** Deterministic async seek helper used by offline frame-by-frame export. */
export async function seekVideoToTime(el: VideoElement, projectTime: number): Promise<void> {
  const v = getVideoElement(el);
  if (!v || v.readyState < 1) return;
  const rel = Math.max(0, projectTime - el.startTime) + (el.mediaOffset || 0);
  const srcDur = isFinite(v.duration) && v.duration > 0 ? v.duration : el.duration;
  const target = el.loop && srcDur > 0 ? rel % srcDur : Math.min(rel, Math.max(0, srcDur - 0.04));
  if (Math.abs(v.currentTime - target) < 0.025) return;

  await new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      v.removeEventListener('seeked', finish);
      resolve();
    };
    v.addEventListener('seeked', finish);
    try {
      v.currentTime = Math.max(0, target);
    } catch {
      finish();
    }
    setTimeout(finish, 180);
  });
}

export function getAudioElement(el: AudioElement): HTMLAudioElement | null {
  if (!el.audioSrc || el.audioSrc.startsWith('builtin:')) return null;
  let a = audioPool.get(el.id);
  if (a && a.dataset.src === el.audioSrc) return a;
  if (a) {
    try { a.pause(); } catch {}
    audioPool.delete(el.id);
  }
  a = new Audio();
  a.preload = 'auto';
  a.loop = !!el.loop;
  a.dataset.src = el.audioSrc;
  a.src = el.audioSrc;
  audioPool.set(el.id, a);
  return a;
}

export function preloadAudioForElement(el: AudioElement): Promise<HTMLAudioElement | null> {
  return new Promise((resolve) => {
    const a = getAudioElement(el);
    if (!a) { resolve(null); return; }
    if (a.readyState >= 2) { resolve(a); return; }
    const done = () => { cleanup(); resolve(a); };
    const fail = () => { cleanup(); resolve(a); };
    const cleanup = () => {
      a.removeEventListener('canplaythrough', done);
      a.removeEventListener('canplay', done);
      a.removeEventListener('error', fail);
    };
    a.addEventListener('canplaythrough', done);
    a.addEventListener('canplay', done);
    a.addEventListener('error', fail);
    setTimeout(() => { cleanup(); resolve(a); }, 5000);
  });
}

export function stopAllPooledMedia(): void {
  videoPool.forEach((v) => { try { v.pause(); } catch {} });
  audioPool.forEach((a) => { try { a.pause(); } catch {} });
}

export function pruneMediaPools(liveIds: Set<string>): void {
  videoPool.forEach((v, id) => {
    if (!liveIds.has(id)) {
      try { v.pause(); } catch {}
      v.removeAttribute('src');
      videoPool.delete(id);
    }
  });
  audioPool.forEach((a, id) => {
    if (!liveIds.has(id)) {
      try { a.pause(); } catch {}
      audioPool.delete(id);
    }
  });
}

export function routeMediaToMix(
  media: HTMLMediaElement,
  ctx: AudioContext,
  dest: AudioNode
): GainNode | null {
  try {
    const existing = mediaSourceMap.get(media);
    if (existing && existing.ctx === ctx) {
      try { existing.gain.disconnect(); } catch {}
      existing.gain.connect(dest);
      return existing.gain;
    }
    const src = ctx.createMediaElementSource(media);
    const gain = ctx.createGain();
    gain.gain.value = 1;
    src.connect(gain);
    gain.connect(dest);
    mediaSourceMap.set(media, { ctx, gain });
    return gain;
  } catch (err) {
    console.warn('Could not route media element into export mix:', err);
    return null;
  }
}

export function getExportAudioVolume(el: AudioElement, time: number): number {
  try {
    return evaluateAudioVolume(el as unknown as CanvasElement, time);
  } catch {
    return el.volume ?? 0.8;
  }
}

export function getExportVideoVolume(el: VideoElement, time: number): number {
  try {
    return evaluateAudioVolume(el as unknown as CanvasElement, time);
  } catch {
    return (el as any).volume ?? 1;
  }
}

function drawTitlebarButtonsCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  pal: RetroThemePalette,
  btnSize = 20,
  showMinMax = true
) {
  const closeX = x + w - btnSize - 4;
  const maxX = closeX - btnSize - 2;
  const minX = maxX - btnSize - 2;

  const closeGrad = ctx.createLinearGradient(closeX, y + 4, closeX, y + 4 + btnSize);
  closeGrad.addColorStop(0, pal.closeBtnTop);
  closeGrad.addColorStop(1, pal.closeBtnBottom);
  ctx.fillStyle = closeGrad;
  ctx.fillRect(closeX, y + 4, btnSize, btnSize);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  ctx.strokeRect(closeX, y + 4, btnSize, btnSize);

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(closeX + 5.5, y + 4 + 5.5);
  ctx.lineTo(closeX + btnSize - 5.5, y + 4 + btnSize - 5.5);
  ctx.moveTo(closeX + btnSize - 5.5, y + 4 + 5.5);
  ctx.lineTo(closeX + 5.5, y + 4 + btnSize - 5.5);
  ctx.stroke();

  if (showMinMax) {
    const maxGrad = ctx.createLinearGradient(maxX, y + 4, maxX, y + 4 + btnSize);
    maxGrad.addColorStop(0, pal.minMaxBtnTop);
    maxGrad.addColorStop(1, pal.minMaxBtnBottom);

    ctx.fillStyle = maxGrad;
    ctx.fillRect(maxX, y + 4, btnSize, btnSize);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.strokeRect(maxX, y + 4, btnSize, btnSize);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(maxX + 4.5, y + 4 + 4.5, btnSize - 9, btnSize - 9);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(maxX + 4.5, y + 4 + 6);
    ctx.lineTo(maxX + btnSize - 4.5, y + 4 + 6);
    ctx.stroke();

    ctx.fillStyle = maxGrad;
    ctx.fillRect(minX, y + 4, btnSize, btnSize);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.strokeRect(minX, y + 4, btnSize, btnSize);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(minX + 5, y + 4 + btnSize - 6);
    ctx.lineTo(minX + btnSize - 5, y + 4 + btnSize - 6);
    ctx.stroke();
  }
}

function drawRetroTitlebar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  titleH: number,
  title: string,
  iconKey: string,
  pal: RetroThemePalette,
  isActive = true,
  showMinMax = true
) {
  const titleGrad = ctx.createLinearGradient(x, y, x, y + titleH);
  if (isActive) {
    titleGrad.addColorStop(0, pal.titleActiveTop);
    titleGrad.addColorStop(0.18, pal.titleActiveMid);
    titleGrad.addColorStop(0.6, pal.titleActiveTop);
    titleGrad.addColorStop(1, pal.titleActiveBottom);
  } else {
    titleGrad.addColorStop(0, pal.titleInactiveTop);
    titleGrad.addColorStop(1, pal.titleInactiveBottom);
  }
  ctx.fillStyle = titleGrad;
  ctx.fillRect(x, y, w, titleH);

  const iconSrc = XP_ICON_PATHS[iconKey] || XP_ICON_PATHS['my-computer'];
  const iconImg = iconSrc ? imageCache.get(iconSrc) : null;
  if (iconImg && iconImg.complete && iconImg.naturalWidth > 0) {
    ctx.drawImage(iconImg, x + 6, y + (titleH - 16) / 2, 16, 16);
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 24, y, Math.max(20, w - (showMinMax ? 96 : 52)), titleH);
  ctx.clip();
  ctx.font = 'bold 12px Tahoma, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = pal.titleTextShadow;
  ctx.fillText(title, x + 27, y + titleH / 2 + 1);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(title, x + 26, y + titleH / 2);
  ctx.restore();
  ctx.textBaseline = 'alphabetic';

  drawTitlebarButtonsCanvas(ctx, x, y, w, pal, Math.min(20, titleH - 8), showMinMax);
}

/**
 * Draw a single frame of the entire RetroCut composition onto a 2D canvas.
 */
export function renderCompositionFrame(
  ctx: CanvasRenderingContext2D,
  elements: CanvasElement[],
  time: number,
  canvasW: number,
  canvasH: number,
  options: RenderFrameOptions = {}
) {
  const pal = getThemePalette(options.theme);

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvasW, canvasH);

  let visibleElements = elements
    .filter((el) => {
      if (el.type === 'wallpaper' && el.startTime === 0) {
        return el.visible && time >= 0;
      }
      if (el.type === 'taskbar' && el.startTime === 0) {
        return el.visible && time >= 0;
      }
      return el.visible && time >= el.startTime - 0.001 && time <= el.startTime + el.duration + 0.001;
    })
    .sort((a, b) => a.zIndex - b.zIndex);

  const activeCursors = visibleElements.filter((el) => el.type === 'cursor');
  if (activeCursors.length > 1) {
    const topCursor = activeCursors[activeCursors.length - 1];
    visibleElements = visibleElements.filter((el) => el.type !== 'cursor' || el.id === topCursor.id);
  }

  visibleElements.forEach((el) => {
    const base = getAnimatedElementProps(el, time);
    const full = getTransitionedElementProps(el, time);
    const anim = el.type === 'assistant' ? { ...full, opacity: base.opacity } : full;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, anim.opacity));

    const x = (anim.x / 100) * canvasW;
    const y = (anim.y / 100) * canvasH;
    const w = (anim.width / 100) * canvasW;
    const h = (anim.height / 100) * canvasH;

    if (anim.rotation) {
      const cx = x + w / 2;
      const cy = y + h / 2;
      ctx.translate(cx, cy);
      ctx.rotate((anim.rotation * Math.PI) / 180);
      ctx.translate(-cx, -cy);
    }

    switch (el.type) {
      case 'wallpaper':
        drawWallpaper(ctx, el as WallpaperElement, x, y, w, h);
        break;
      case 'xp-window':
        drawXpWindow(ctx, el as XpWindowElement, time, x, y, w, h, pal);
        break;
      case 'image-viewer':
        drawImageViewer(ctx, el as ImageViewerElement, x, y, w, h, pal);
        break;
      case 'dialog':
        drawDialog(ctx, el as DialogElement, x, y, w, h, pal);
        break;
      case 'desktop-icon':
        drawDesktopIcon(ctx, el as DesktopIconElement, x, y, w, h);
        break;
      case 'text':
        drawTextOverlay(ctx, el as TextElement, x, y, w, h);
        break;
      case 'cursor':
        drawCursor(ctx, el as CursorElement, time, x, y, w, h);
        break;
      case 'taskbar':
        drawTaskbar(ctx, el as TaskbarElement, x, y, w, h, pal);
        break;
      case 'assistant':
        drawAssistant(ctx, el as AssistantElement, time, x, y, w, h);
        break;
      case 'video':
        drawVideo(ctx, el as VideoElement, time, x, y, w, h, pal);
        break;
      case 'bsod':
        drawBsod(ctx, el as BsodElement, time, x, y, w, h);
        break;
      case 'progress-dialog':
        drawProgressDialog(ctx, el as ProgressDialogElement, time, x, y, w, h, pal);
        break;
      case 'terminal':
        drawTerminal(ctx, el as TerminalElement, time, x, y, w, h, pal);
        break;
      case 'messenger':
        drawMessenger(ctx, el as MessengerElement, time, x, y, w, h, pal);
        break;
      case 'error-cascade':
        drawErrorCascade(ctx, el as ErrorCascadeElement, time, x, y, w, h, pal);
        break;
    }

    ctx.restore();
  });

  // Optional CRT / Retro Post-FX Layer
  if (options.crtFilter?.enabled) {
    applyCrtPostFx(ctx, canvasW, canvasH, options.crtFilter, time);
  }

  // Optional subtle Free-tier corner badge (removed in RetroCut Pro)
  if (options.showFreeBadge) {
    ctx.save();
    const pad = Math.max(10, Math.round(canvasW * 0.012));
    const badgeW = 148;
    const badgeH = 24;
    const bx = canvasW - badgeW - pad;
    const by = pad;
    ctx.fillStyle = 'rgba(13, 15, 22, 0.62)';
    drawRoundedRectPath(ctx, bx, by, badgeW, badgeH, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.font = '600 11px Tahoma, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Made with RetroCut', bx + badgeW / 2, by + badgeH / 2 + 0.5);
    ctx.restore();
  }
}

function applyCrtPostFx(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  crt: CrtFilterSettings,
  time: number
) {
  ctx.save();

  // 1. Scanlines
  if (crt.scanlines > 0.01) {
    ctx.fillStyle = `rgba(0, 0, 0, ${(crt.scanlines * 0.35).toFixed(3)})`;
    const step = Math.max(2, Math.round(h / 240));
    for (let y = 0; y < h; y += step * 2) {
      ctx.fillRect(0, y, w, step);
    }
  }

  // 2. Subtle Chromatic Fringe
  if (crt.chromaticAberration > 0.01) {
    const a = crt.chromaticAberration * 0.1;
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = `rgba(255, 40, 60, ${a.toFixed(3)})`;
    ctx.fillRect(0, 0, 4, h);
    ctx.fillStyle = `rgba(40, 210, 255, ${a.toFixed(3)})`;
    ctx.fillRect(w - 4, 0, 4, h);
    ctx.globalCompositeOperation = 'source-over';
  }

  // 3. Subtle deterministic analog flicker/noise bars
  if (crt.noise > 0.01) {
    const seed = Math.floor(time * 30);
    const barY = ((seed * 137) % h);
    ctx.fillStyle = `rgba(255, 255, 255, ${(crt.noise * 0.06).toFixed(3)})`;
    ctx.fillRect(0, barY, w, 3);
  }

  // 4. CRT Vignette
  if (crt.vignette > 0.01) {
    const rad = Math.max(w, h) * 0.72;
    const grad = ctx.createRadialGradient(w / 2, h / 2, rad * 0.38, w / 2, h / 2, rad);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, `rgba(0, 0, 0, ${(crt.vignette * 0.65).toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.restore();
}

function drawVideo(
  ctx: CanvasRenderingContext2D,
  el: VideoElement,
  time: number,
  x: number,
  y: number,
  w: number,
  h: number,
  pal: RetroThemePalette
) {
  if (w <= 0 || h <= 0) return;
  let vx = x;
  let vy = y;
  let vwBox = w;
  let vhBox = h;

  if (el.windowFramed) {
    const titleH = 28;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(x + 4, y + 4, w, h);
    ctx.fillStyle = pal.windowBg;
    ctx.fillRect(x, y, w, h);
    ctx.lineWidth = 3;
    ctx.strokeStyle = pal.borderColor;
    ctx.strokeRect(x, y, w, h);
    drawRetroTitlebar(ctx, x, y, w, titleH, el.windowTitle || el.name || 'Retro Media Player', 'media-player', pal, true, true);
    vx = x + 3;
    vy = y + titleH;
    vwBox = Math.max(1, w - 6);
    vhBox = Math.max(1, h - titleH - 3);
  }

  const v = getVideoElement(el);
  ctx.fillStyle = '#000000';
  ctx.fillRect(vx, vy, vwBox, vhBox);
  if (!v || v.readyState < 2 || v.videoWidth <= 0 || v.videoHeight <= 0) {
    ctx.fillStyle = '#1c2530';
    ctx.fillRect(vx, vy, vwBox, vhBox);
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2;
    ctx.strokeRect(vx + 1, vy + 1, vwBox - 2, vhBox - 2);
    ctx.fillStyle = '#9fb3c8';
    ctx.font = '12px Tahoma, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Video clip', vx + vwBox / 2, vy + vhBox / 2);
    return;
  }

  const rel = Math.max(0, time - el.startTime) + (el.mediaOffset || 0);
  if (v.paused && v.readyState >= 2) {
    const srcDur = isFinite(v.duration) && v.duration > 0 ? v.duration : el.duration;
    const target = v.loop && srcDur > 0 ? rel % srcDur : Math.min(rel, Math.max(0, srcDur - 0.05));
    if (Math.abs(v.currentTime - target) > 0.25) {
      try { v.currentTime = Math.max(0, target); } catch {}
    }
  }

  const fit = el.fitMode || 'contain';
  const vw = v.videoWidth;
  const vh = v.videoHeight;
  const s = fit === 'cover' ? Math.max(vwBox / vw, vhBox / vh) : Math.min(vwBox / vw, vhBox / vh);
  const dw = vw * s;
  const dh = vh * s;
  const dx = vx + (vwBox - dw) / 2;
  const dy = vy + (vhBox - dh) / 2;

  ctx.save();
  ctx.beginPath();
  ctx.rect(vx, vy, vwBox, vhBox);
  ctx.clip();
  try {
    ctx.drawImage(v, dx, dy, dw, dh);
  } catch {}
  ctx.restore();
}

function drawWallpaper(
  ctx: CanvasRenderingContext2D,
  el: WallpaperElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const img = imageCache.get(el.imageSrc);
  if (img && img.complete && img.naturalWidth > 0) {
    // Cover-fit wallpaper cleanly for any aspect ratio (16:9, 9:16, 4:3, 1:1)
    const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * s;
    const dh = img.naturalHeight * s;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    ctx.restore();
  } else {
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, '#1e6ec7');
    grad.addColorStop(0.52, '#78c2f2');
    grad.addColorStop(0.65, '#4da32a');
    grad.addColorStop(1, '#266d14');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
  }

  if (el.showDesktopIcons !== false) {
    const icons = el.desktopIcons && el.desktopIcons.length > 0
      ? el.desktopIcons
      : [
          { id: 'icon-comp', label: 'My Computer', iconType: 'my-computer', x: 2, y: 3 },
          { id: 'icon-doc', label: 'My Documents', iconType: 'my-documents', x: 2, y: 15 },
          { id: 'icon-bin', label: 'Recycle Bin', iconType: 'recycle-bin', x: 2, y: 27 },
          { id: 'icon-ie', label: 'Retro Browser', iconType: 'internet', x: 2, y: 39 },
        ];

    icons.forEach((item) => {
      const ix = x + (item.x / 100) * w;
      const iy = y + (item.y / 100) * h;
      const iconPath = XP_ICON_PATHS[item.iconType] || XP_ICON_PATHS['folder'];
      const iconImg = iconPath ? imageCache.get(iconPath) : null;
      if (iconImg && iconImg.complete && iconImg.naturalWidth > 0) {
        ctx.drawImage(iconImg, ix + 16, iy, 32, 32);
      }
      ctx.font = '11px Tahoma, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000000';
      ctx.fillText(item.label, ix + 33, iy + 46);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(item.label, ix + 32, iy + 45);
    });
  }
}

function drawXpWindow(
  ctx: CanvasRenderingContext2D,
  el: XpWindowElement,
  time: number,
  x: number,
  y: number,
  w: number,
  h: number,
  pal: RetroThemePalette
) {
  const titleH = 28;
  const isError = el.windowType === 'error' || el.windowType === 'message-box';

  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.fillRect(x + 4, y + 4, w, h);

  ctx.fillStyle = pal.windowBg;
  ctx.fillRect(x, y, w, h);
  ctx.lineWidth = 3;
  ctx.strokeStyle = pal.borderColor;
  ctx.strokeRect(x, y, w, h);

  const iconKey =
    el.windowType === 'notepad'
      ? 'notepad'
      : el.windowType === 'paint'
      ? 'paint'
      : el.windowType === 'cdplayer'
      ? 'media-player'
      : el.windowType === 'browser'
      ? 'internet'
      : isError
      ? 'error'
      : 'my-computer';

  const windowTitle = formatFriendlyTitle(el.title || el.name);
  drawRetroTitlebar(ctx, x, y, w, titleH, windowTitle, iconKey, pal, el.isActive !== false, !isError);

  let contentY = y + titleH;
  if (el.hasMenuBar && !isError) {
    const menuH = 22;
    ctx.fillStyle = pal.windowBg;
    ctx.fillRect(x + 2, contentY, w - 4, menuH);
    ctx.strokeStyle = pal.menuDivider;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 2, contentY + menuH);
    ctx.lineTo(x + w - 2, contentY + menuH);
    ctx.stroke();

    const menus =
      el.menuItems ||
      (el.windowType === 'notepad'
        ? ['File', 'Edit', 'Format', 'View', 'Help']
        : el.windowType === 'browser'
        ? ['File', 'Edit', 'View', 'Favorites', 'Tools', 'Help']
        : ['File', 'Edit', 'View', 'Image', 'Options', 'Help']);

    ctx.font = '11px Tahoma, sans-serif';
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'left';
    ctx.fillText(menus.join('    '), x + 10, contentY + 15);
    contentY += menuH;
  }

  if (el.windowType === 'browser') {
    const urlH = 24;
    ctx.fillStyle = pal.windowBg;
    ctx.fillRect(x + 2, contentY, w - 4, urlH);
    ctx.font = '10px Tahoma, sans-serif';
    ctx.fillStyle = '#444';
    ctx.textAlign = 'left';
    ctx.fillText('Address', x + 8, contentY + 15);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 54, contentY + 3, Math.max(40, w - 92), urlH - 6);
    ctx.strokeStyle = '#7f9db9';
    ctx.strokeRect(x + 54, contentY + 3, Math.max(40, w - 92), urlH - 6);
    ctx.fillStyle = '#000000';
    ctx.fillText(el.urlBarText || 'http://www.retrocut-studio.net/welcome.html', x + 60, contentY + 15);
    contentY += urlH;
  }

  const statusH = el.hasStatusBar && !isError ? 20 : 0;
  const contentH = Math.max(10, y + h - contentY - statusH - 2);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 2, contentY, w - 4, contentH);

  if (el.contentImageSrc) {
    const img = imageCache.get(el.contentImageSrc);
    if (img && img.complete && img.naturalWidth > 0) {
      const cw = w - 4;
      const ch = contentH;
      const fit = el.fitMode || 'contain';
      const scale = fit === 'cover' ? Math.max(cw / img.naturalWidth, ch / img.naturalHeight) : Math.min(cw / img.naturalWidth, ch / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x + 2, contentY, cw, ch);
      ctx.clip();
      ctx.drawImage(img, x + 2 + (cw - dw) / 2, contentY + (ch - dh) / 2, dw, dh);
      ctx.restore();
    }
  } else {
    // Render live text content (with optional typewriter animation)
    const relTime = Math.max(0, time - el.startTime);
    const raw = el.contentText || el.title || '';
    const text = el.typewriterEffect
      ? raw.slice(0, Math.max(0, Math.floor(relTime * (el.typewriterSpeed || 24))))
      : raw;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 4, contentY + 4, w - 8, contentH - 8);
    ctx.clip();
    ctx.font = el.windowType === 'notepad' ? '12px "Lucida Console", monospace' : '12px Tahoma, sans-serif';
    ctx.fillStyle = '#111111';
    ctx.textAlign = 'left';
    drawMultilineText(ctx, text, x + 12, contentY + 20, w - 24, 17);
    ctx.restore();
  }

  if (statusH > 0) {
    const statY = y + h - statusH - 1;
    ctx.fillStyle = pal.windowBg;
    ctx.fillRect(x + 2, statY, w - 4, statusH);
    ctx.strokeStyle = pal.menuDivider;
    ctx.strokeRect(x + 2, statY, w - 4, statusH);
    ctx.font = '10px Tahoma, sans-serif';
    ctx.fillStyle = pal.statusText;
    ctx.textAlign = 'left';
    ctx.fillText(el.statusText || 'Ready', x + 8, statY + 14);
  }
}

function drawImageViewer(
  ctx: CanvasRenderingContext2D,
  el: ImageViewerElement,
  x: number,
  y: number,
  w: number,
  h: number,
  pal: RetroThemePalette
) {
  const titleH = 28;
  const toolbarH = 34;
  const statusH = 20;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.fillRect(x + 4, y + 4, w, h);

  ctx.fillStyle = pal.windowBg;
  ctx.fillRect(x, y, w, h);
  ctx.lineWidth = 3;
  ctx.strokeStyle = pal.borderColor;
  ctx.strokeRect(x, y, w, h);

  const rawTitle = el.title || `${el.imageName || 'image.jpg'} - Retro Picture Viewer`;
  drawRetroTitlebar(ctx, x, y, w, titleH, formatFriendlyTitle(rawTitle), 'paint', pal, el.isActive !== false, true);

  const viewY = y + titleH;
  const viewH = Math.max(20, h - titleH - toolbarH - statusH);
  ctx.fillStyle = '#7B92B2';
  ctx.fillRect(x + 3, viewY, w - 6, viewH);

  const img = imageCache.get(el.imageSrc);
  if (img && img.complete && img.naturalWidth > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 3, viewY, w - 6, viewH);
    ctx.clip();
    const zoom = el.zoomLevel || 1;
    const rot = ((el.rotation || 0) * Math.PI) / 180;
    ctx.translate(x + w / 2, viewY + viewH / 2);
    ctx.rotate(rot);
    ctx.scale(zoom, zoom);
    const fit = el.fitMode || 'contain';
    let scale = Math.min((w * 0.85) / img.naturalWidth, (viewH * 0.85) / img.naturalHeight);
    if (fit === 'cover') scale = Math.max((w - 6) / img.naturalWidth, viewH / img.naturalHeight);
    else if (fit === 'none') scale = 1;
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  }

  const toolY = viewY + viewH;
  const toolGrad = ctx.createLinearGradient(x, toolY, x, toolY + toolbarH);
  toolGrad.addColorStop(0, '#F0EFE6');
  toolGrad.addColorStop(1, '#D8D4BF');
  ctx.fillStyle = toolGrad;
  ctx.fillRect(x + 2, toolY, w - 4, toolbarH);

  const tools = ['+', '-', 'FIT', '1:1', 'PLAY', 'ROT'];
  ctx.font = 'bold 10px Tahoma, sans-serif';
  ctx.fillStyle = '#222222';
  ctx.textAlign = 'center';
  const btnStep = Math.min(44, (w - 20) / tools.length);
  const startBtnX = x + w / 2 - (tools.length * btnStep) / 2 + btnStep / 2;
  tools.forEach((sym, i) => {
    const bx = startBtnX + i * btnStep - 16;
    ctx.fillStyle = '#f8f7f1';
    ctx.fillRect(bx, toolY + 7, 32, 20);
    ctx.strokeStyle = '#aba695';
    ctx.strokeRect(bx, toolY + 7, 32, 20);
    ctx.fillStyle = '#222222';
    ctx.fillText(sym, startBtnX + i * btnStep, toolY + 21);
  });

  const statY = toolY + toolbarH;
  ctx.fillStyle = pal.windowBg;
  ctx.fillRect(x + 2, statY, w - 4, statusH);
  ctx.font = '10px Tahoma, sans-serif';
  ctx.fillStyle = pal.statusText;
  ctx.textAlign = 'left';
  ctx.fillText(formatFriendlyTitle(el.imageName || 'image.jpg'), x + 8, statY + 14);
}

function drawDialog(
  ctx: CanvasRenderingContext2D,
  el: DialogElement,
  x: number,
  y: number,
  w: number,
  h: number,
  pal: RetroThemePalette
) {
  const titleH = 26;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.fillRect(x + 4, y + 4, w, h);

  ctx.fillStyle = pal.windowBg;
  ctx.fillRect(x, y, w, h);
  ctx.lineWidth = 3;
  ctx.strokeStyle = pal.borderColor;
  ctx.strokeRect(x, y, w, h);

  drawRetroTitlebar(ctx, x, y, w, titleH, el.dialogTitle || 'System Alert', el.iconType || 'error', pal, true, false);

  const iconX = x + 18;
  const iconY = y + titleH + 18;
  const dialogIconPath = XP_ICON_PATHS[el.iconType] || XP_ICON_PATHS['error'];
  const dialogImg = dialogIconPath ? imageCache.get(dialogIconPath) : null;
  if (dialogImg && dialogImg.complete && dialogImg.naturalWidth > 0) {
    ctx.drawImage(dialogImg, iconX, iconY, 32, 32);
  }

  ctx.font = '11px Tahoma, sans-serif';
  ctx.fillStyle = '#000000';
  ctx.textAlign = 'left';
  wrapText(ctx, el.message || 'An error has occurred.', iconX + 44, iconY + 12, Math.max(40, w - 76), 15);

  // Full parity button layouts (ok, ok-cancel, yes-no, retry-cancel)
  const layout = el.buttonLayout || 'ok';
  const labels =
    layout === 'ok-cancel'
      ? ['OK', 'Cancel']
      : layout === 'yes-no'
      ? ['Yes', 'No']
      : layout === 'retry-cancel'
      ? ['Retry', 'Cancel']
      : ['OK'];

  const btnW = 74;
  const btnH = 23;
  const gap = 10;
  const totalW = labels.length * btnW + (labels.length - 1) * gap;
  const startX = x + (w - totalW) / 2;
  const btnBy = y + h - btnH - 12;

  labels.forEach((label, idx) => {
    const bx = startX + idx * (btnW + gap);
    const btnGrad = ctx.createLinearGradient(bx, btnBy, bx, btnBy + btnH);
    btnGrad.addColorStop(0, '#ffffff');
    btnGrad.addColorStop(1, '#DEDAC5');
    ctx.fillStyle = btnGrad;
    ctx.fillRect(bx, btnBy, btnW, btnH);
    ctx.strokeStyle = '#003c74';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, btnBy, btnW, btnH);
    ctx.font = '11px Tahoma, sans-serif';
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    ctx.fillText(label, bx + btnW / 2, btnBy + 15);
  });
}

function drawDesktopIcon(
  ctx: CanvasRenderingContext2D,
  el: DesktopIconElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const iconPath = XP_ICON_PATHS[el.iconType] || XP_ICON_PATHS['my-computer'];
  const iconImg = iconPath ? imageCache.get(iconPath) : null;
  if (iconImg && iconImg.complete && iconImg.naturalWidth > 0) {
    ctx.drawImage(iconImg, x + w / 2 - 16, y + h / 2 - 20, 32, 32);
  }
  ctx.font = '11px Tahoma, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#000000';
  ctx.fillText(el.label || 'Item', x + w / 2 + 1, y + h / 2 + 22);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(el.label || 'Item', x + w / 2, y + h / 2 + 21);
}

function drawTextOverlay(
  ctx: CanvasRenderingContext2D,
  el: TextElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  if (el.balloonStyle) {
    drawRoundedRectPath(ctx, x, y, w, h, 5);
    ctx.fillStyle = '#FFFFE1';
    ctx.fill();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1;
    ctx.stroke();

    const infoImg = imageCache.get(XP_ICON_PATHS['info']);
    if (infoImg && infoImg.complete && infoImg.naturalWidth > 0) {
      ctx.drawImage(infoImg, x + 8, y + 6, 14, 14);
    }
    ctx.font = 'bold 11px Tahoma, sans-serif';
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'left';
    ctx.fillText(el.balloonTitle || 'Notification', x + 26, y + 17);

    ctx.font = `${el.fontSize || 11}px Tahoma, sans-serif`;
    wrapText(ctx, el.text || '', x + 10, y + 34, Math.max(40, w - 20), 15);
  } else {
    ctx.font = `bold ${el.fontSize || 16}px ${el.fontFamily || 'Tahoma, sans-serif'}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#000000';
    ctx.fillText(el.text || '', x + 2, y + (el.fontSize || 16) + 2);
    ctx.fillStyle = el.color || '#ffffff';
    ctx.fillText(el.text || '', x, y + (el.fontSize || 16));
  }
}

function drawCursor(
  ctx: CanvasRenderingContext2D,
  el: CursorElement,
  time: number,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save();
  ctx.translate(x, y);

  const relTime = Math.max(0, time - el.startTime);
  const clicks = el.clickTimestamps || [];
  let rippleProgress: number | null = null;
  for (const ct of clicks) {
    const dt = relTime - ct;
    if (dt >= 0 && dt <= 0.45) {
      rippleProgress = dt / 0.45;
      break;
    }
  }
  const continuousRipple = clicks.length === 0 && el.clickEffect === 'ripple';
  const activeRipple = rippleProgress !== null ? rippleProgress : continuousRipple ? relTime % 1.0 : null;

  if (activeRipple !== null) {
    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.globalAlpha *= Math.max(0, 1 - activeRipple);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(4, 4, 5 + activeRipple * 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const cursorPath = XP_CURSOR_PATHS[el.cursorType] || XP_CURSOR_PATHS['default'];
  const cursorImg = cursorPath ? imageCache.get(cursorPath) : null;
  const drawSize = Math.max(20, Math.min(40, Math.min(w, h) || 26));

  if (cursorImg && cursorImg.complete && cursorImg.naturalWidth > 0) {
    ctx.drawImage(cursorImg, 0, 0, drawSize, drawSize);
  } else {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 18);
    ctx.lineTo(5, 14);
    ctx.lineTo(8, 21);
    ctx.lineTo(11, 20);
    ctx.lineTo(7, 13);
    ctx.lineTo(13, 13);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#000000';
    ctx.stroke();
  }

  ctx.restore();
}

function drawTaskbar(
  ctx: CanvasRenderingContext2D,
  el: TaskbarElement,
  x: number,
  y: number,
  w: number,
  h: number,
  pal: RetroThemePalette
) {
  // Optional Start Menu Popup
  if (el.startMenuOpen) {
    const mw = 240;
    const mh = 228;
    const mx = x;
    const my = y - mh;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeStyle = pal.borderColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(mx, my, mw, mh);

    const headGrad = ctx.createLinearGradient(mx, my, mx, my + 42);
    headGrad.addColorStop(0, pal.titleActiveTop);
    headGrad.addColorStop(1, pal.titleActiveBottom);
    ctx.fillStyle = headGrad;
    ctx.fillRect(mx, my, mw, 42);

    const logo = imageCache.get(SAMPLE_ART.logo);
    if (logo && logo.complete && logo.naturalWidth > 0) {
      ctx.drawImage(logo, mx + 10, my + 7, 28, 28);
    }
    ctx.font = 'bold 12px Tahoma, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(el.userName || 'Creator', mx + 46, my + 26);

    ctx.fillStyle = '#d3e5fa';
    ctx.fillRect(mx + mw * 0.55, my + 42, mw * 0.45, mh - 70);

    const leftItems = ['Retro Browser', 'Messenger', 'Notepad', 'Retro Paint', 'Command Prompt'];
    ctx.font = '11px Tahoma, sans-serif';
    ctx.fillStyle = '#111111';
    leftItems.forEach((lbl, i) => {
      ctx.fillText(lbl, mx + 14, my + 66 + i * 28);
    });

    const rightItems = ['My Documents', 'My Pictures', 'My Computer', 'Control Panel', 'Search'];
    ctx.fillStyle = '#0b2b5e';
    rightItems.forEach((lbl, i) => {
      ctx.fillText(lbl, mx + mw * 0.55 + 10, my + 66 + i * 26);
    });

    ctx.fillStyle = pal.titleActiveBottom;
    ctx.fillRect(mx, my + mh - 28, mw, 28);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px Tahoma, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Log Off    Turn Off', mx + mw - 12, my + mh - 10);
  }

  // Main Taskbar Strip
  const barGrad = ctx.createLinearGradient(x, y, x, y + h);
  barGrad.addColorStop(0, pal.taskbarTop);
  barGrad.addColorStop(0.5, pal.taskbarMid);
  barGrad.addColorStop(1, pal.taskbarBottom);
  ctx.fillStyle = barGrad;
  ctx.fillRect(x, y, w, h);

  // Start Button
  const startW = Math.min(108, w * 0.22);
  const startGrad = ctx.createLinearGradient(x, y, x, y + h);
  startGrad.addColorStop(0, pal.startTop);
  startGrad.addColorStop(1, pal.startBottom);
  ctx.fillStyle = startGrad;
  ctx.fillRect(x, y, startW, h);

  const logo = imageCache.get(SAMPLE_ART.logo);
  if (logo && logo.complete && logo.naturalWidth > 0) {
    ctx.drawImage(logo, x + 10, y + (h - 18) / 2, 18, 18);
  }
  ctx.font = 'bold italic 14px Tahoma, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(el.startLabel || 'start', x + 34, y + h / 2 + 1);

  // Window Tabs
  const tabs =
    el.activeWindowTitles && el.activeWindowTitles.length > 0
      ? el.activeWindowTitles
      : ['RetroCut Project', 'Untitled - Notepad'];
  let tx = x + startW + 8;
  const trayW = 92;
  const maxTabX = x + w - trayW - 8;
  ctx.font = '11px Tahoma, sans-serif';
  tabs.forEach((t, idx) => {
    const tw = Math.min(145, maxTabX - tx);
    if (tw < 45) return;
    ctx.fillStyle = idx === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.18)';
    ctx.fillRect(tx, y + 4, tw, h - 8);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1;
    ctx.strokeRect(tx, y + 4, tw, h - 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(t.slice(0, 18), tx + 8, y + h / 2 + 1);
    tx += tw + 6;
  });

  // Tray
  const trayX = x + w - trayW;
  const trayGrad = ctx.createLinearGradient(trayX, y, trayX, y + h);
  trayGrad.addColorStop(0, pal.trayTop);
  trayGrad.addColorStop(1, pal.trayBottom);
  ctx.fillStyle = trayGrad;
  ctx.fillRect(trayX, y, trayW, h);

  ctx.font = '11px Tahoma, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(el.timeString || '11:45 PM', trayX + trayW / 2 + 4, y + h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
}

function drawBsod(
  ctx: CanvasRenderingContext2D,
  el: BsodElement,
  time: number,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.fillStyle = el.bgColor || '#0000AA';
  ctx.fillRect(x, y, w, h);

  const relTime = Math.max(0, time - el.startTime);
  const pct = el.animateDump !== false
    ? Math.min(100, Math.floor((relTime / Math.max(0.5, el.duration)) * 100))
    : 100;

  const padX = w * 0.06;
  let cy = y + h * 0.09;
  const maxW = w - padX * 2;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.font = 'bold 14px "Lucida Console", monospace';
  cy = drawMultilineText(
    ctx,
    el.headerText || 'A problem has been detected and the system has been halted to prevent damage to your computer.',
    x + padX,
    cy,
    maxW,
    20
  );
  cy += 14;
  ctx.fillStyle = '#E0F2FE';
  ctx.fillText(el.errorCode || 'DRIVER_IRQL_NOT_LESS_OR_EQUAL', x + padX, cy);
  cy += 24;
  ctx.fillStyle = '#ffffff';
  ctx.font = '12px "Lucida Console", monospace';
  cy = drawMultilineText(
    ctx,
    el.detailsText || 'If this is the first time you have seen this stop error screen, restart your computer.',
    x + padX,
    cy,
    maxW,
    18
  );
  cy += 18;
  ctx.fillText('Technical information:', x + padX, cy);
  cy += 18;
  ctx.fillText('*** STOP: 0x000000D1 (0x0000000C, 0x00000002, 0x00000000, 0xF86B5A89)', x + padX, cy);
  cy += 18;
  ctx.fillText(`*** ${el.moduleName || 'RETROCUT_FX.SYS'} - Address F86B5A89 base at F86B5000`, x + padX, cy);
  ctx.font = 'bold 13px "Lucida Console", monospace';
  ctx.fillText(`Beginning dump of physical memory... ${pct}% complete`, x + padX, y + h - h * 0.08);
}

function drawProgressDialog(
  ctx: CanvasRenderingContext2D,
  el: ProgressDialogElement,
  time: number,
  x: number,
  y: number,
  w: number,
  h: number,
  pal: RetroThemePalette
) {
  const titleH = 26;
  const relTime = Math.max(0, time - el.startTime);
  const ratio = Math.max(0, Math.min(1, relTime / Math.max(0.1, el.duration)));
  const currentPct = Math.max(0, Math.min(100, (el.progressStart ?? 0) + ((el.progressEnd ?? 100) - (el.progressStart ?? 0)) * ratio));

  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(x + 4, y + 4, w, h);
  ctx.fillStyle = pal.windowBg;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = pal.borderColor;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);

  drawRetroTitlebar(ctx, x, y, w, titleH, `${el.dialogTitle || 'Copying Files...'} (${Math.round(currentPct)}%)`, 'folder', pal, true, false);

  const folderImg = imageCache.get(XP_ICON_PATHS['folder']);
  const pcImg = imageCache.get(XP_ICON_PATHS['my-computer']);
  if (folderImg && folderImg.complete) ctx.drawImage(folderImg, x + 18, y + titleH + 12, 26, 26);
  if (pcImg && pcImg.complete) ctx.drawImage(pcImg, x + w - 44, y + titleH + 12, 26, 26);

  ctx.font = 'bold 11px Tahoma, sans-serif';
  ctx.fillStyle = '#111';
  ctx.textAlign = 'left';
  ctx.fillText(el.actionText || 'Copying retro_video_final.mp4...', x + 16, y + titleH + 56);
  ctx.font = '10px Tahoma, sans-serif';
  ctx.fillStyle = '#444';
  ctx.fillText(el.fromToText || "From 'My Projects' to 'Desktop'", x + 16, y + titleH + 72);

  // Segmented green progress bar
  const barX = x + 16;
  const barY = y + titleH + 84;
  const barW = w - 32;
  const barH = 18;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(barX, barY, barW, barH);
  ctx.strokeStyle = '#686868';
  ctx.lineWidth = 1;
  ctx.strokeRect(barX, barY, barW, barH);

  const totalBlocks = 24;
  const filledBlocks = Math.round((currentPct / 100) * totalBlocks);
  const bw = (barW - 6 - (totalBlocks - 1) * 2) / totalBlocks;
  for (let i = 0; i < filledBlocks; i++) {
    const bx = barX + 3 + i * (bw + 2);
    const g = ctx.createLinearGradient(bx, barY + 2, bx, barY + barH - 2);
    g.addColorStop(0, '#52e552');
    g.addColorStop(1, '#1a941a');
    ctx.fillStyle = g;
    ctx.fillRect(bx, barY + 3, Math.max(1, bw), barH - 6);
  }

  ctx.font = '10px Tahoma, sans-serif';
  ctx.fillStyle = '#444';
  ctx.fillText(el.speedText || `${Math.round(currentPct)}% complete • 4.2 MB/sec`, x + 16, y + h - 16);
}

function drawTerminal(
  ctx: CanvasRenderingContext2D,
  el: TerminalElement,
  time: number,
  x: number,
  y: number,
  w: number,
  h: number,
  pal: RetroThemePalette
) {
  const titleH = 28;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(x + 4, y + 4, w, h);
  ctx.fillStyle = pal.windowBg;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = pal.borderColor;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);

  drawRetroTitlebar(ctx, x, y, w, titleH, el.windowTitle || 'C:\\SYSTEM\\cmd.exe', 'terminal', pal, true, true);

  ctx.fillStyle = el.bgColor || '#0c0c0c';
  ctx.fillRect(x + 3, y + titleH, w - 6, h - titleH - 3);

  const relTime = Math.max(0, time - el.startTime);
  const fullText = el.commandText || 'dir /s\nLoading RetroCut Engine v1.0...\nOK. Ready for render!';
  const shown =
    el.typewriterEffect !== false
      ? fullText.slice(0, Math.max(0, Math.floor(relTime * (el.typewriterSpeed || 28))))
      : fullText;
  const blink = Math.floor(relTime * 2.5) % 2 === 0 ? '_' : '';

  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 6, y + titleH + 4, w - 12, h - titleH - 8);
  ctx.clip();
  ctx.font = '12px "Lucida Console", monospace';
  ctx.fillStyle = el.textColor || '#d4d4d4';
  ctx.textAlign = 'left';
  ctx.fillText('RetroOS Command Shell [Version 5.1.2600]', x + 12, y + titleH + 20);
  drawMultilineText(ctx, `${el.promptPrefix || 'C:\\Users\\Creator> '}${shown}${blink}`, x + 12, y + titleH + 42, w - 24, 17);
  ctx.restore();
}

function drawMessenger(
  ctx: CanvasRenderingContext2D,
  el: MessengerElement,
  time: number,
  x: number,
  y: number,
  w: number,
  h: number,
  pal: RetroThemePalette
) {
  const titleH = 28;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(x + 4, y + 4, w, h);
  ctx.fillStyle = '#eef4fb';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = pal.borderColor;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);

  drawRetroTitlebar(
    ctx,
    x,
    y,
    w,
    titleH,
    el.windowTitle || `${el.contactName || 'Alex_2004'} - Conversation`,
    'chat',
    pal,
    true,
    true
  );

  // Contact banner
  const bannerY = y + titleH;
  const bannerH = 26;
  ctx.fillStyle = '#cce0f9';
  ctx.fillRect(x + 3, bannerY, w - 6, bannerH);
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(x + 15, bannerY + 13, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = 'bold 11px Tahoma, sans-serif';
  ctx.fillStyle = '#0f2d5e';
  ctx.textAlign = 'left';
  ctx.fillText(el.contactName || 'Alex_2004', x + 24, bannerY + 17);

  // Chat log box
  const logY = bannerY + bannerH + 6;
  const logH = Math.max(30, h - titleH - bannerH - 52);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 8, logY, w - 16, logH);
  ctx.strokeStyle = '#9ab3d5';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 8, logY, w - 16, logH);

  const relTime = Math.max(0, time - el.startTime);
  const visibleMsgs = (el.messages || []).filter((m) => relTime >= m.timeOffset);

  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 12, logY + 4, w - 24, logH - 8);
  ctx.clip();
  let cy = logY + 18;
  visibleMsgs.forEach((msg) => {
    ctx.font = 'bold 10px Tahoma, sans-serif';
    ctx.fillStyle = msg.isMe ? '#1d4ed8' : '#b45309';
    ctx.fillText(`${msg.sender} says:`, x + 14, cy);
    cy += 14;
    ctx.font = '11px Tahoma, sans-serif';
    ctx.fillStyle = '#111111';
    cy = drawMultilineText(ctx, msg.text, x + 22, cy, w - 42, 15) + 8;
  });
  ctx.restore();

  // Bottom input bar
  const inpY = logY + logH + 6;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 8, inpY, w - 16, 26);
  ctx.strokeStyle = '#9ab3d5';
  ctx.strokeRect(x + 8, inpY, w - 16, 26);
  ctx.font = '10px Tahoma, sans-serif';
  ctx.fillStyle = '#666';
  ctx.fillText('Type a message...', x + 14, inpY + 17);
}

function drawErrorCascade(
  ctx: CanvasRenderingContext2D,
  el: ErrorCascadeElement,
  time: number,
  x: number,
  y: number,
  w: number,
  h: number,
  pal: RetroThemePalette
) {
  const relTime = Math.max(0, time - el.startTime);
  const interval = Math.max(0.04, el.intervalSec || 0.14);
  const maxCount = Math.max(1, Math.min(24, el.count || 10));
  const visibleCount = Math.max(1, Math.min(maxCount, Math.floor(relTime / interval) + 1));
  const stepX = el.stepX ?? 14;
  const stepY = el.stepY ?? 14;

  const syntheticDialog: DialogElement = {
    ...el,
    type: 'dialog',
    dialogTitle: el.dialogTitle || 'Task Failed Successfully',
    message: el.message || 'An unexpected error occurred while displaying the previous error.',
    iconType: el.iconType || 'error',
    buttonLayout: 'ok',
  };

  for (let i = 0; i < visibleCount; i++) {
    drawDialog(ctx, syntheticDialog, x + i * stepX, y + i * stepY, w, h, pal);
  }
}

function drawMultilineText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const paragraphs = text.split('\n');
  let cy = y;
  for (const para of paragraphs) {
    const words = para.split(' ');
    let line = '';
    for (let n = 0; n < words.length; n++) {
      const test = line ? `${line} ${words[n]}` : words[n];
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, cy);
        line = words[n];
        cy += lineHeight;
      } else {
        line = test;
      }
    }
    ctx.fillText(line, x, cy);
    cy += lineHeight;
  }
  return cy;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  drawMultilineText(ctx, text, x, y, maxWidth, lineHeight);
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.arcTo(x + w, y, x + w, y + radius, radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius);
  ctx.lineTo(x + radius, y + h);
  ctx.arcTo(x, y + h, x, y + h - radius, radius);
  ctx.lineTo(x, y + radius);
  ctx.arcTo(x, y, x + radius, y, radius);
  ctx.closePath();
}

function drawAssistant(
  ctx: CanvasRenderingContext2D,
  el: AssistantElement,
  time: number,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const relTime = time - el.startTime;
  const fadeAlpha = evaluateTransitions(el, time).opacity;
  const prevAlpha = ctx.globalAlpha;
  ctx.globalAlpha = prevAlpha * fadeAlpha;

  const evalDialogue = evaluateAssistantDialogue(el, time);
  const pose = evalDialogue.pose;
  const isAnimated = el.isAnimated ?? false;
  const animationSpeed = el.animationSpeed || 12;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 5;
  ctx.shadowOffsetX = 2;
  ctx.shadowOffsetY = 4;

  if (isAnimated) {
    const sheetImg = imageCache.get(XP_ASSISTANT_SHEET);
    const frameIndex = Math.max(0, Math.floor((Math.max(0, relTime) * animationSpeed) % XP_ASSISTANT_SHEET_FRAMES));
    if (sheetImg && sheetImg.complete && sheetImg.naturalWidth > 0) {
      ctx.drawImage(sheetImg, frameIndex * 240, 0, 240, 240, x, y, w, h);
    } else {
      const poseSrc = XP_ASSISTANT_POSE_MAP[pose] || XP_ASSISTANT_POSE_MAP['idle'];
      const poseImg = poseSrc ? imageCache.get(poseSrc) : null;
      if (poseImg && poseImg.complete && poseImg.naturalWidth > 0) {
        ctx.drawImage(poseImg, x, y, w, h);
      }
    }
  } else {
    const poseSrc = XP_ASSISTANT_POSE_MAP[pose] || XP_ASSISTANT_POSE_MAP['idle'];
    const poseImg = poseSrc ? imageCache.get(poseSrc) : null;
    if (poseImg && poseImg.complete && poseImg.naturalWidth > 0) {
      ctx.drawImage(poseImg, x, y, w, h);
    }
  }
  ctx.restore();

  const showDialogue = evalDialogue.showDialogue && Boolean(evalDialogue.dialogueText);
  if (showDialogue && evalDialogue.dialogueText) {
    const bubbleBg = el.bubbleBgColor || '#FFFFE1';
    const bubbleText = el.bubbleTextColor || '#000000';
    const bubbleBorder = el.bubbleBorderColor || '#000000';
    const bubbleFontSize = el.bubbleFontSize || 12;
    const bubbleRadius = el.bubbleCornerRadius ?? 8;
    const bubblePadding = el.bubblePadding ?? 10;
    const bubbleWidth = el.bubbleWidth ? el.bubbleWidth * 4.5 : 220;
    const bubblePos = evalDialogue.bubblePosition || 'left';

    ctx.font = `${bubbleFontSize}px Tahoma, sans-serif`;
    const lineHeight = Math.round(bubbleFontSize * 1.45);
    const isTypewriter = el.typewriterEffect ?? false;
    const typewriterSpeed = el.typewriterSpeed || 25;
    const fullText = evalDialogue.dialogueText;
    const dialogueChunkTime = Math.max(0, relTime - evalDialogue.activeKeyframeTime);
    const textToRender = isTypewriter && fullText
      ? fullText.slice(0, Math.max(0, Math.floor(dialogueChunkTime * typewriterSpeed + 0.0001)))
      : fullText;

    const textMaxWidth = bubbleWidth - bubblePadding * 2;
    const rawParagraphs = (textToRender || ' ').split('\n');
    const lines: string[] = [];
    rawParagraphs.forEach((paragraph) => {
      const words = paragraph.split(' ');
      let currentLine = '';
      for (let i = 0; i < words.length; i++) {
        const testLine = currentLine ? `${currentLine} ${words[i]}` : words[i];
        if (ctx.measureText(testLine).width > textMaxWidth && currentLine) {
          lines.push(currentLine);
          currentLine = words[i];
        } else {
          currentLine = testLine;
        }
      }
      if (currentLine) lines.push(currentLine);
    });

    const bubbleHeight = Math.max(38, lines.length * lineHeight + bubblePadding * 2);

    let bx = x - bubbleWidth - 14;
    let by = y + h * 0.15;
    if (bubblePos === 'right') {
      bx = x + w + 14;
      by = y + h * 0.15;
    } else if (bubblePos === 'top') {
      bx = x + w / 2 - bubbleWidth / 2;
      by = y - bubbleHeight - 16;
    } else if (bubblePos === 'top-left') {
      bx = x + w * 0.15 - bubbleWidth;
      by = y - bubbleHeight - 16;
    } else if (bubblePos === 'top-right') {
      bx = x + w * 0.85;
      by = y - bubbleHeight - 16;
    }

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 4;
    drawRoundedRectPath(ctx, bx, by, bubbleWidth, bubbleHeight, bubbleRadius);
    ctx.fillStyle = bubbleBg;
    ctx.fill();
    ctx.restore();

    drawRoundedRectPath(ctx, bx, by, bubbleWidth, bubbleHeight, bubbleRadius);
    ctx.strokeStyle = bubbleBorder;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = bubbleText;
    ctx.font = `${bubbleFontSize}px Tahoma, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], bx + bubblePadding, by + bubblePadding + i * lineHeight);
    }
    ctx.textBaseline = 'alphabetic';
  }

  ctx.globalAlpha = prevAlpha;
}
