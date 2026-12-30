import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import { GIFEncoder, quantize, applyPalette } from 'gifenc';
import {
  AudioElement,
  CanvasElement,
  CompositionSettings,
  VideoElement,
} from '../types/editor';
import {
  preloadCompositionAssets,
  renderCompositionFrame,
  seekVideoToTime,
  stopAllPooledMedia,
  pruneMediaPools,
  getExportAudioVolume,
  getExportVideoVolume,
} from './compositionRenderer';
import { scheduleBuiltinSound } from './xpSounds';

export type ExportFormat = 'mp4' | 'gif' | 'webm';
export type ExportQuality = 'standard' | 'high' | 'ultra';

export interface ExportOptions {
  format: ExportFormat;
  width: number;
  height: number;
  fps: number;
  quality: ExportQuality;
  showFreeBadge: boolean;
  onProgress: (pct: number, status: string) => void;
  isCancelled: () => boolean;
}

export interface ExportResult {
  blob: Blob;
  extension: string;
  mimeType: string;
  encoderUsed: string;
}

function getBitrate(width: number, quality: ExportQuality): number {
  const base = width >= 3840 ? 22_000_000 : width >= 1920 ? 10_000_000 : 5_500_000;
  if (quality === 'ultra') return Math.round(base * 1.6);
  if (quality === 'standard') return Math.round(base * 0.65);
  return base;
}

/**
 * Renders all timeline audio clips (WAV/MP3/blob/data + builtin Web Audio SFX + video audio)
 * offline into a stereo AudioBuffer using OfflineAudioContext.
 */
async function renderOfflineAudioMix(
  elements: CanvasElement[],
  duration: number,
  sampleRate = 48000
): Promise<AudioBuffer | null> {
  const totalSamples = Math.max(1, Math.ceil(duration * sampleRate));
  const OfflineCtx = window.OfflineAudioContext || (window as any).webkitOfflineAudioContext;
  if (!OfflineCtx) return null;

  const audioClips = elements.filter(
    (el): el is AudioElement => el.visible && el.type === 'audio' && Boolean(el.audioSrc)
  );
  const videoClips = elements.filter(
    (el): el is VideoElement => el.visible && el.type === 'video' && Boolean(el.videoSrc) && (el.volume ?? 1) > 0
  );

  if (audioClips.length === 0 && videoClips.length === 0) {
    return null;
  }

  const offline = new OfflineCtx(2, totalSamples, sampleRate);
  let scheduledAny = false;

  for (const clip of audioClips) {
    if (clip.audioSrc.startsWith('builtin:')) {
      try {
        const vol = getExportAudioVolume(clip, clip.startTime + 0.01);
        scheduleBuiltinSound(offline, offline.destination, clip.audioSrc, vol, clip.startTime);
        scheduledAny = true;
      } catch {}
      continue;
    }

    try {
      const resp = await fetch(clip.audioSrc);
      if (!resp.ok) continue;
      const arr = await resp.arrayBuffer();
      const decoded = await offline.decodeAudioData(arr.slice(0));

      const src = offline.createBufferSource();
      src.buffer = decoded;
      src.loop = Boolean(clip.loop);

      const gain = offline.createGain();
      const steps = Math.max(2, Math.min(200, Math.ceil(clip.duration * 20)));
      for (let i = 0; i <= steps; i++) {
        const rel = (i / steps) * clip.duration;
        const t = clip.startTime + rel;
        const v = getExportAudioVolume(clip, t);
        if (i === 0) gain.gain.setValueAtTime(v, Math.max(0, t));
        else gain.gain.linearRampToValueAtTime(v, Math.max(0, t));
      }

      src.connect(gain);
      gain.connect(offline.destination);
      const offset = Math.max(0, clip.mediaOffset || 0);
      src.start(Math.max(0, clip.startTime), offset, clip.duration);
      scheduledAny = true;
    } catch (err) {
      console.warn('Skipping audio clip decode in offline mix:', clip.name, err);
    }
  }

  for (const clip of videoClips) {
    try {
      const resp = await fetch(clip.videoSrc);
      if (!resp.ok) continue;
      const arr = await resp.arrayBuffer();
      const decoded = await offline.decodeAudioData(arr.slice(0));
      const src = offline.createBufferSource();
      src.buffer = decoded;
      src.loop = Boolean(clip.loop);
      const gain = offline.createGain();
      const vol = getExportVideoVolume(clip, clip.startTime);
      gain.gain.setValueAtTime(vol, Math.max(0, clip.startTime));
      src.connect(gain);
      gain.connect(offline.destination);
      src.start(Math.max(0, clip.startTime), Math.max(0, clip.mediaOffset || 0), clip.duration);
      scheduledAny = true;
    } catch {
      // Video may have no audio track or unsupported codec for decodeAudioData — fine
    }
  }

  if (!scheduledAny) return null;
  try {
    return await offline.startRendering();
  } catch (err) {
    console.warn('Offline audio mix failed:', err);
    return null;
  }
}

async function detectH264Codec(width: number, height: number, bitrate: number, fps: number): Promise<string | null> {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return null;
  const candidates = ['avc1.640028', 'avc1.4D002A', 'avc1.42001f', 'avc1.42E01E'];
  for (const codec of candidates) {
    try {
      const support = await VideoEncoder.isConfigSupported({
        codec,
        width,
        height,
        bitrate,
        framerate: fps,
      });
      if (support.supported) return codec;
    } catch {}
  }
  return null;
}

async function detectAacAudioSupport(sampleRate: number): Promise<boolean> {
  if (typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined') return false;
  try {
    const sup = await AudioEncoder.isConfigSupported({
      codec: 'mp4a.40.2',
      sampleRate,
      numberOfChannels: 2,
      bitrate: 128_000,
    });
    return Boolean(sup.supported);
  } catch {
    return false;
  }
}

/**
 * Deterministic Offline H.264/AAC MP4 Export via WebCodecs + mp4-muxer.
 */
async function exportOfflineMp4(
  elements: CanvasElement[],
  settings: CompositionSettings,
  options: ExportOptions
): Promise<ExportResult> {
  // H.264 requires even dimensions
  const width = options.width % 2 === 0 ? options.width : options.width - 1;
  const height = options.height % 2 === 0 ? options.height : options.height - 1;
  const fps = options.fps;
  const duration = Math.max(0.5, settings.duration);
  const totalFrames = Math.max(1, Math.round(duration * fps));
  const bitrate = getBitrate(width, options.quality);

  const h264Codec = await detectH264Codec(width, height, bitrate, fps);
  if (!h264Codec) {
    // Graceful fallback to WebM if WebCodecs H.264 isn't supported in this runtime
    return exportRealtimeWebm(elements, settings, options);
  }

  options.onProgress(5, 'Mixing timeline audio tracks offline...');
  const sampleRate = 48000;
  const audioBuffer = await renderOfflineAudioMix(elements, duration, sampleRate);
  const canEncodeAac = audioBuffer ? await detectAacAudioSupport(sampleRate) : false;

  if (options.isCancelled()) throw new Error('Export cancelled.');

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: 'avc',
      width,
      height,
    },
    ...(canEncodeAac
      ? {
          audio: {
            codec: 'aac',
            numberOfChannels: 2,
            sampleRate,
          },
        }
      : {}),
    fastStart: 'in-memory',
  });

  let encodeError: Error | null = null;
  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (err) => {
      encodeError = err instanceof Error ? err : new Error(String(err));
    },
  });

  videoEncoder.configure({
    codec: h264Codec,
    width,
    height,
    bitrate,
    framerate: fps,
    avc: { format: 'avc' },
  });

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: false });
  if (!ctx) throw new Error('Could not initialize 2D rendering context.');

  const videoClips = elements.filter((el): el is VideoElement => el.visible && el.type === 'video');

  for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
    if (options.isCancelled()) {
      try { videoEncoder.close(); } catch {}
      throw new Error('Export cancelled.');
    }
    if (encodeError) throw encodeError;

    const time = frameIdx / fps;

    // Deterministically seek any active video clips
    for (const vc of videoClips) {
      if (time >= vc.startTime - 0.01 && time <= vc.startTime + vc.duration + 0.01) {
        await seekVideoToTime(vc, time);
      }
    }

    renderCompositionFrame(ctx, elements, time, width, height, {
      theme: settings.theme,
      crtFilter: settings.crtFilter,
      showFreeBadge: options.showFreeBadge,
    });

    const timestampUs = Math.round((frameIdx * 1_000_000) / fps);
    const durationUs = Math.round(1_000_000 / fps);
    const frame = new VideoFrame(canvas, { timestamp: timestampUs, duration: durationUs });
    const keyFrame = frameIdx % (fps * 2) === 0;
    videoEncoder.encode(frame, { keyFrame });
    frame.close();

    // Backpressure + UI breathing room
    if (videoEncoder.encodeQueueSize > 8 || frameIdx % 5 === 0) {
      const pct = Math.min(88, 10 + Math.round((frameIdx / totalFrames) * 78));
      options.onProgress(pct, `Rendering MP4 frame ${frameIdx + 1} / ${totalFrames}...`);
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  options.onProgress(90, 'Flushing H.264 video encoder...');
  await videoEncoder.flush();
  videoEncoder.close();

  // Encode mixed AAC audio track
  if (audioBuffer && canEncodeAac) {
    options.onProgress(93, 'Encoding AAC stereo audio track...');
    const audioEncoder = new AudioEncoder({
      output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
      error: (err) => console.warn('AudioEncoder error:', err),
    });
    audioEncoder.configure({
      codec: 'mp4a.40.2',
      sampleRate,
      numberOfChannels: 2,
      bitrate: 128_000,
    });

    const left = audioBuffer.getChannelData(0);
    const right = audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : left;
    const chunkFrames = 1024;

    for (let offset = 0; offset < audioBuffer.length; offset += chunkFrames) {
      const count = Math.min(chunkFrames, audioBuffer.length - offset);
      const planar = new Float32Array(count * 2);
      planar.set(left.subarray(offset, offset + count), 0);
      planar.set(right.subarray(offset, offset + count), count);

      const audioData = new AudioData({
        format: 'f32-planar',
        sampleRate,
        numberOfFrames: count,
        numberOfChannels: 2,
        timestamp: Math.round((offset / sampleRate) * 1_000_000),
        data: planar,
      });
      audioEncoder.encode(audioData);
      audioData.close();
    }

    await audioEncoder.flush();
    audioEncoder.close();
  }

  options.onProgress(98, 'Finalizing MP4 container...');
  muxer.finalize();

  const blob = new Blob([target.buffer], { type: 'video/mp4' });
  return {
    blob,
    extension: 'mp4',
    mimeType: 'video/mp4',
    encoderUsed: canEncodeAac ? 'WebCodecs H.264 + AAC (Offline MP4)' : 'WebCodecs H.264 (Offline MP4)',
  };
}

/**
 * Deterministic Offline Animated GIF Export via gifenc.
 */
async function exportOfflineGif(
  elements: CanvasElement[],
  settings: CompositionSettings,
  options: ExportOptions
): Promise<ExportResult> {
  // Keep GIF dimensions snappy & shareable
  const scale = options.width > 720 ? 720 / options.width : 1;
  const width = Math.max(160, Math.round(options.width * scale));
  const height = Math.max(120, Math.round(options.height * scale));
  const gifFps = Math.min(18, Math.max(8, Math.round(options.fps / 2)));
  const duration = Math.max(0.5, settings.duration);
  const totalFrames = Math.max(1, Math.round(duration * gifFps));
  const delayMs = Math.round(1000 / gifFps);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Could not initialize 2D canvas for GIF export.');

  const gif = GIFEncoder();
  const videoClips = elements.filter((el): el is VideoElement => el.visible && el.type === 'video');

  for (let i = 0; i < totalFrames; i++) {
    if (options.isCancelled()) throw new Error('Export cancelled.');
    const time = i / gifFps;

    for (const vc of videoClips) {
      if (time >= vc.startTime - 0.01 && time <= vc.startTime + vc.duration + 0.01) {
        await seekVideoToTime(vc, time);
      }
    }

    renderCompositionFrame(ctx, elements, time, width, height, {
      theme: settings.theme,
      crtFilter: settings.crtFilter,
      showFreeBadge: options.showFreeBadge,
    });

    const { data } = ctx.getImageData(0, 0, width, height);
    const palette = quantize(data, 256);
    const index = applyPalette(data, palette);
    gif.writeFrame(index, width, height, { palette, delay: delayMs });

    if (i % 3 === 0) {
      const pct = Math.min(96, 8 + Math.round((i / totalFrames) * 88));
      options.onProgress(pct, `Encoding GIF frame ${i + 1} / ${totalFrames}...`);
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  gif.finish();
  const bytes = gif.bytes();
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'image/gif' });
  return {
    blob,
    extension: 'gif',
    mimeType: 'image/gif',
    encoderUsed: `Offline Animated GIF (${width}×${height} @ ${gifFps}fps)`,
  };
}

/**
 * WebM fallback exporter (MediaRecorder with offline audio buffer playback).
 */
async function exportRealtimeWebm(
  elements: CanvasElement[],
  settings: CompositionSettings,
  options: ExportOptions
): Promise<ExportResult> {
  const width = options.width;
  const height = options.height;
  const fps = options.fps;
  const duration = Math.max(0.5, settings.duration);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  const canvasStream = canvas.captureStream(fps);
  const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

  let liveAudioCtx: AudioContext | null = null;
  const mixedAudio = await renderOfflineAudioMix(elements, duration, 48000);
  if (mixedAudio) {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      liveAudioCtx = new AudioCtx();
      const dest = liveAudioCtx.createMediaStreamDestination();
      const src = liveAudioCtx.createBufferSource();
      src.buffer = mixedAudio;
      src.connect(dest);
      src.start();
      tracks.push(...dest.stream.getAudioTracks());
    } catch {}
  }

  const stream = new MediaStream(tracks);
  const mimeCandidates = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  const mimeType = mimeCandidates.find((c) => {
    try { return MediaRecorder.isTypeSupported(c); } catch { return false; }
  }) || 'video/webm';

  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: getBitrate(width, options.quality),
  });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
  const stopped = new Promise<void>((res) => { recorder.onstop = () => res(); });
  recorder.start(250);

  const t0 = performance.now();
  await new Promise<void>((resolve) => {
    const tick = () => {
      if (options.isCancelled()) { resolve(); return; }
      const elapsed = (performance.now() - t0) / 1000;
      const time = Math.min(elapsed, duration);
      renderCompositionFrame(ctx, elements, time, width, height, {
        theme: settings.theme,
        crtFilter: settings.crtFilter,
        showFreeBadge: options.showFreeBadge,
      });
      options.onProgress(Math.min(96, Math.round((time / duration) * 96)), `Capturing WebM ${time.toFixed(1)}s / ${duration}s...`);
      if (elapsed >= duration + 0.15) { resolve(); return; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  recorder.stop();
  await stopped;
  if (liveAudioCtx) {
    try { await liveAudioCtx.close(); } catch {}
  }
  if (options.isCancelled()) throw new Error('Export cancelled.');

  return {
    blob: new Blob(chunks, { type: mimeType }),
    extension: 'webm',
    mimeType,
    encoderUsed: 'VP9/VP8 WebM',
  };
}

/**
 * Main entry point: preloads assets and dispatches to the requested deterministic encoder.
 */
export async function exportComposition(
  elements: CanvasElement[],
  settings: CompositionSettings,
  options: ExportOptions
): Promise<ExportResult> {
  options.onProgress(2, 'Preloading composition graphics, video & audio...');
  await preloadCompositionAssets(elements);
  pruneMediaPools(new Set(elements.map((e) => e.id)));
  stopAllPooledMedia();
  if (options.isCancelled()) throw new Error('Export cancelled.');

  try {
    let result: ExportResult;
    if (options.format === 'gif') {
      result = await exportOfflineGif(elements, settings, options);
    } else if (options.format === 'webm') {
      result = await exportRealtimeWebm(elements, settings, options);
    } else {
      result = await exportOfflineMp4(elements, settings, options);
    }
    options.onProgress(100, 'Export complete!');
    return result;
  } finally {
    stopAllPooledMedia();
  }
}

/**
 * Saves an exported video/GIF via native Tauri Save dialog when on desktop,
 * or triggers a clean download in browser mode. Returns saved path (desktop) or null.
 */
export async function saveExportedBlob(
  blob: Blob,
  suggestedBaseName: string,
  extension: string
): Promise<{ savedPath: string | null; cancelled?: boolean }> {
  const safeName = `${suggestedBaseName.replace(/[^a-zA-Z0-9_-]/g, '_') || 'retrocut_video'}.${extension}`;
  const isTauri = typeof window !== 'undefined' && ('__TAURI_INTERNALS__' in window || '__TAURI__' in window);

  if (isTauri) {
    try {
      const dialog = await import('@tauri-apps/plugin-dialog');
      const fs = await import('@tauri-apps/plugin-fs');
      const filePath = await dialog.save({
        title: 'Save Exported Video',
        defaultPath: safeName,
        filters: [
          {
            name: extension.toUpperCase() + ' File',
            extensions: [extension],
          },
        ],
      });
      if (!filePath) return { savedPath: null, cancelled: true };
      const bytes = new Uint8Array(await blob.arrayBuffer());
      await fs.writeFile(filePath, bytes);
      return { savedPath: filePath };
    } catch (err) {
      console.warn('Tauri native save failed, falling back to browser download:', err);
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return { savedPath: null };
}
