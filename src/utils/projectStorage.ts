import JSZip from 'jszip';
import { CanvasElement, ProjectAsset, ProjectData } from '../types/editor';
import { migrateLegacyAssetPath, XP_WALLPAPERS } from './xpAssets';

const RECENT_PROJECTS_KEY = 'retrocut_recent_projects_v1';
const AUTOSAVE_KEY = 'retrocut_autosave_v1';
const LOCAL_PROJECTS_INDEX_KEY = 'retrocut_projects_index_v1';
const IDB_NAME = 'retrocut_projects_db';
const IDB_STORE = 'projects';

export interface RecentProjectEntry {
  name: string;
  savedAt: string;
  path?: string;
  aspectRatio: string;
  duration: number;
}

export interface SavedProjectSummary {
  id: string;
  name: string;
  aspectRatio: string;
  duration: number;
  updatedAt: string;
  thumbnail: string;
  filePath?: string | null;
}

interface StoredProjectRecord {
  summary: SavedProjectSummary;
  data: ProjectData;
}

function openProjectsDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: 'summary.id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function getLocalIndexFallback(): StoredProjectRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_PROJECTS_INDEX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function setLocalIndexFallback(records: StoredProjectRecord[]) {
  try {
    localStorage.setItem(LOCAL_PROJECTS_INDEX_KEY, JSON.stringify(records));
  } catch {}
}

export function getProjectThumbnail(project: ProjectData): string {
  const wp = project.elements?.find((el) => el.type === 'wallpaper') as (CanvasElement & { imageSrc?: string }) | undefined;
  if (wp?.imageSrc && !wp.imageSrc.startsWith('blob:')) return wp.imageSrc;
  const imgEl = project.elements?.find(
    (el) => (el as any).imageSrc && !(el as any).imageSrc.startsWith('blob:')
  ) as (CanvasElement & { imageSrc?: string }) | undefined;
  if (imgEl?.imageSrc) return imgEl.imageSrc;
  return XP_WALLPAPERS[0].src;
}

export function compactProjectForStorage(project: ProjectData): ProjectData {
  return {
    ...project,
    assets: (project.assets || []).filter((a) => !a.src.startsWith('data:') || a.src.length < 250_000),
  };
}

export async function listSavedProjects(): Promise<SavedProjectSummary[]> {
  const db = await openProjectsDb();
  if (db) {
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).getAll();
        req.onsuccess = () => {
          const rows = (req.result as StoredProjectRecord[]) || [];
          rows.sort((a, b) => (b.summary.updatedAt || '').localeCompare(a.summary.updatedAt || ''));
          resolve(rows.map((r) => r.summary));
        };
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
  }
  const rows = getLocalIndexFallback();
  rows.sort((a, b) => (b.summary.updatedAt || '').localeCompare(a.summary.updatedAt || ''));
  return rows.map((r) => r.summary);
}

export async function saveLocalProject(
  project: ProjectData,
  existingId?: string | null,
  filePath?: string | null
): Promise<SavedProjectSummary> {
  const id = existingId || `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date().toISOString();
  const compact = compactProjectForStorage({ ...project, savedAt: now });
  const summary: SavedProjectSummary = {
    id,
    name: project.name.trim() || 'Untitled Project',
    aspectRatio: project.settings.aspectRatio,
    duration: Math.round(project.settings.duration * 10) / 10,
    updatedAt: now,
    thumbnail: getProjectThumbnail(compact),
    filePath: filePath ?? null,
  };
  const record: StoredProjectRecord = { summary, data: compact };

  const db = await openProjectsDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
    return summary;
  }

  const rows = getLocalIndexFallback().filter((r) => r.summary.id !== id);
  rows.unshift(record);
  setLocalIndexFallback(rows.slice(0, 40));
  return summary;
}

export async function loadLocalProject(
  id: string
): Promise<{ project: ProjectData; filePath: string | null; summary: SavedProjectSummary } | null> {
  const db = await openProjectsDb();
  let rec: StoredProjectRecord | undefined;
  if (db) {
    rec = await new Promise<StoredProjectRecord | undefined>((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(id);
        req.onsuccess = () => resolve(req.result as StoredProjectRecord | undefined);
        req.onerror = () => resolve(undefined);
      } catch {
        resolve(undefined);
      }
    });
  } else {
    rec = getLocalIndexFallback().find((r) => r.summary.id === id);
  }
  if (!rec?.data) return null;
  return {
    project: migrateProjectData(rec.data),
    filePath: rec.summary.filePath ?? null,
    summary: rec.summary,
  };
}

export async function renameLocalProject(id: string, nextName: string): Promise<void> {
  const trimmed = nextName.trim();
  if (!trimmed) return;
  const loaded = await loadLocalProject(id);
  if (!loaded) return;
  await saveLocalProject({ ...loaded.project, name: trimmed }, id, loaded.filePath);
}

export async function duplicateLocalProject(id: string): Promise<SavedProjectSummary | null> {
  const loaded = await loadLocalProject(id);
  if (!loaded) return null;
  const cloned = JSON.parse(JSON.stringify(loaded.project)) as ProjectData;
  cloned.name = `${loaded.project.name} Copy`;
  return await saveLocalProject(cloned, null, null);
}

export async function deleteLocalProject(id: string): Promise<void> {
  const db = await openProjectsDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
    return;
  }
  setLocalIndexFallback(getLocalIndexFallback().filter((r) => r.summary.id !== id));
}

function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && ('__TAURI_INTERNALS__' in window || '__TAURI__' in window);
}

export function getRecentProjects(): RecentProjectEntry[] {
  try {
    const raw = localStorage.getItem(RECENT_PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordRecentProject(entry: RecentProjectEntry) {
  try {
    const existing = getRecentProjects().filter((r) => r.name !== entry.name);
    const updated = [entry, ...existing].slice(0, 8);
    localStorage.setItem(RECENT_PROJECTS_KEY, JSON.stringify(updated));
  } catch {}
}

/**
 * Lightweight auto-save that strips giant blob/base64 payloads so localStorage never overflows.
 */
export function saveAutoRecovery(project: ProjectData) {
  try {
    const compact: ProjectData = {
      ...project,
      assets: (project.assets || []).filter((a) => !a.src.startsWith('data:') || a.src.length < 150_000),
    };
    const serialized = JSON.stringify(compact);
    if (serialized.length < 2_500_000) {
      localStorage.setItem(AUTOSAVE_KEY, serialized);
    }
  } catch {}
}

export function loadAutoRecovery(): ProjectData | null {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as ProjectData;
    if (data && Array.isArray(data.elements) && data.settings) {
      return migrateProjectData(data);
    }
  } catch {}
  return null;
}

/**
 * Migrates any legacy .xpproj asset paths onto RetroCut's clean original asset pack.
 */
export function migrateProjectData(data: ProjectData): ProjectData {
  const migratedElements: CanvasElement[] = (data.elements || []).map((el) => {
    const clone: any = { ...el };
    if (clone.imageSrc) clone.imageSrc = migrateLegacyAssetPath(clone.imageSrc);
    if (clone.contentImageSrc) clone.contentImageSrc = migrateLegacyAssetPath(clone.contentImageSrc);
    if (clone.audioSrc && !clone.audioSrc.startsWith('builtin:')) {
      clone.audioSrc = migrateLegacyAssetPath(clone.audioSrc);
    }
    if (clone.type === 'assistant' && clone.character === 'clippy') {
      clone.character = 'byte';
    }
    return clone as CanvasElement;
  });

  const migratedAssets: ProjectAsset[] = (data.assets || []).map((a) => ({
    ...a,
    src: migrateLegacyAssetPath(a.src),
  }));

  return {
    ...data,
    elements: migratedElements,
    assets: migratedAssets,
  };
}

/**
 * Packs a ProjectData + any user-imported media (blob: or data: URLs) into a portable
 * self-contained .rcproj ZIP archive so video/audio/image clips NEVER break on reload!
 */
export async function packProjectToZip(project: ProjectData): Promise<Uint8Array> {
  const zip = new JSZip();
  const mediaFolder = zip.folder('media');
  const urlToArchivePath = new Map<string, string>();
  let mediaCounter = 0;

  async function bundleSource(src: string | undefined, hintExt = 'bin'): Promise<string | undefined> {
    if (!src) return src;
    if (!src.startsWith('blob:') && !src.startsWith('data:')) return src;
    if (urlToArchivePath.has(src)) return urlToArchivePath.get(src)!;

    try {
      const resp = await fetch(src);
      const blob = await resp.blob();
      const mime = blob.type || '';
      const ext =
        mime.includes('png') ? 'png'
        : mime.includes('jpeg') || mime.includes('jpg') ? 'jpg'
        : mime.includes('webp') ? 'webp'
        : mime.includes('mp4') ? 'mp4'
        : mime.includes('webm') ? 'webm'
        : mime.includes('wav') ? 'wav'
        : mime.includes('mpeg') || mime.includes('mp3') ? 'mp3'
        : mime.includes('ogg') ? 'ogg'
        : hintExt;
      mediaCounter += 1;
      const archivePath = `media/asset_${mediaCounter}.${ext}`;
      mediaFolder?.file(`asset_${mediaCounter}.${ext}`, await blob.arrayBuffer());
      urlToArchivePath.set(src, `rcmedia://${archivePath}`);
      return `rcmedia://${archivePath}`;
    } catch {
      return src;
    }
  }

  const elementsCopy: CanvasElement[] = [];
  for (const el of project.elements) {
    const clone: any = JSON.parse(JSON.stringify(el));
    if (clone.imageSrc) clone.imageSrc = await bundleSource(clone.imageSrc, 'png');
    if (clone.contentImageSrc) clone.contentImageSrc = await bundleSource(clone.contentImageSrc, 'png');
    if (clone.videoSrc) clone.videoSrc = await bundleSource(clone.videoSrc, 'mp4');
    if (clone.audioSrc && !clone.audioSrc.startsWith('builtin:')) {
      clone.audioSrc = await bundleSource(clone.audioSrc, 'wav');
    }
    elementsCopy.push(clone);
  }

  const assetsCopy: ProjectAsset[] = [];
  for (const a of project.assets || []) {
    assetsCopy.push({
      ...a,
      src: (await bundleSource(a.src, a.type === 'video' ? 'mp4' : a.type === 'audio' ? 'wav' : 'png')) || a.src,
    });
  }

  const manifest: ProjectData = {
    ...project,
    version: '2.0',
    elements: elementsCopy,
    assets: assetsCopy,
    savedAt: new Date().toISOString(),
  };

  zip.file('project.json', JSON.stringify(manifest, null, 2));
  return await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE', compressionOptions: { level: 5 } });
}

/**
 * Unpacks either a .rcproj ZIP bundle OR a legacy .xpproj JSON file.
 */
export async function unpackProjectBytes(bytes: Uint8Array): Promise<ProjectData> {
  // ZIP magic bytes: PK\x03\x04
  const isZip = bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b;
  if (!isZip) {
    const text = new TextDecoder('utf-8').decode(bytes);
    const parsed = JSON.parse(text) as ProjectData;
    return migrateProjectData(parsed);
  }

  const zip = await JSZip.loadAsync(bytes);
  const manifestFile = zip.file('project.json');
  if (!manifestFile) throw new Error('Invalid .rcproj archive: missing project.json');

  const manifest = JSON.parse(await manifestFile.async('string')) as ProjectData;
  const resolvedUrls = new Map<string, string>();

  async function resolveArchiveRef(ref?: string): Promise<string | undefined> {
    if (!ref || !ref.startsWith('rcmedia://')) return ref;
    if (resolvedUrls.has(ref)) return resolvedUrls.get(ref)!;
    const innerPath = ref.replace('rcmedia://', '');
    const file = zip.file(innerPath);
    if (!file) return ref;
    const buf = await file.async('arraybuffer');
    const ext = innerPath.split('.').pop()?.toLowerCase() || '';
    const mime =
      ext === 'png' ? 'image/png'
      : ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg'
      : ext === 'webp' ? 'image/webp'
      : ext === 'mp4' ? 'video/mp4'
      : ext === 'webm' ? 'video/webm'
      : ext === 'wav' ? 'audio/wav'
      : ext === 'mp3' ? 'audio/mpeg'
      : ext === 'ogg' ? 'audio/ogg'
      : 'application/octet-stream';
    const url = URL.createObjectURL(new Blob([buf], { type: mime }));
    resolvedUrls.set(ref, url);
    return url;
  }

  for (const el of manifest.elements as any[]) {
    if (el.imageSrc) el.imageSrc = await resolveArchiveRef(el.imageSrc);
    if (el.contentImageSrc) el.contentImageSrc = await resolveArchiveRef(el.contentImageSrc);
    if (el.videoSrc) el.videoSrc = await resolveArchiveRef(el.videoSrc);
    if (el.audioSrc) el.audioSrc = await resolveArchiveRef(el.audioSrc);
  }

  if (manifest.assets) {
    for (const a of manifest.assets) {
      a.src = (await resolveArchiveRef(a.src)) || a.src;
    }
  }

  return migrateProjectData(manifest);
}

export async function saveProjectToDisk(
  project: ProjectData,
  existingPath?: string | null
): Promise<{ savedPath: string | null; cancelled?: boolean }> {
  const bytes = await packProjectToZip(project);
  const safeName = `${project.name.replace(/[^a-zA-Z0-9_-]/g, '_') || 'retrocut_project'}.rcproj`;

  if (isTauriRuntime()) {
    try {
      const dialog = await import('@tauri-apps/plugin-dialog');
      const fs = await import('@tauri-apps/plugin-fs');
      const targetPath =
        existingPath ||
        (await dialog.save({
          title: 'Save RetroCut Project',
          defaultPath: safeName,
          filters: [{ name: 'RetroCut Project', extensions: ['rcproj'] }],
        }));
      if (!targetPath) return { savedPath: null, cancelled: true };
      await fs.writeFile(targetPath, bytes);
      recordRecentProject({
        name: project.name,
        savedAt: new Date().toISOString(),
        path: targetPath,
        aspectRatio: project.settings.aspectRatio,
        duration: project.settings.duration,
      });
      return { savedPath: targetPath };
    } catch (err) {
      console.warn('Tauri save failed, falling back to browser download:', err);
    }
  }

  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/zip' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  recordRecentProject({
    name: project.name,
    savedAt: new Date().toISOString(),
    aspectRatio: project.settings.aspectRatio,
    duration: project.settings.duration,
  });
  return { savedPath: null };
}

export async function openProjectFromDisk(): Promise<{ project: ProjectData; path: string | null } | null> {
  if (isTauriRuntime()) {
    try {
      const dialog = await import('@tauri-apps/plugin-dialog');
      const fs = await import('@tauri-apps/plugin-fs');
      const selected = await dialog.open({
        title: 'Open RetroCut Project',
        multiple: false,
        filters: [{ name: 'RetroCut Projects', extensions: ['rcproj', 'xpproj', 'json'] }],
      });
      if (!selected || typeof selected !== 'string') return null;
      const bytes = await fs.readFile(selected);
      const project = await unpackProjectBytes(bytes);
      return { project, path: selected };
    } catch (err) {
      console.warn('Tauri open failed, falling back to browser file input:', err);
    }
  }

  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.rcproj,.xpproj,application/json,application/zip';
    input.style.display = 'none';
    document.body.appendChild(input);
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      document.body.removeChild(input);
      if (!file) { resolve(null); return; }
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const project = await unpackProjectBytes(bytes);
        resolve({ project, path: null });
      } catch (err) {
        console.error('Failed to open project:', err);
        resolve(null);
      }
    };
    input.oncancel = () => {
      document.body.removeChild(input);
      resolve(null);
    };
    input.click();
  });
}
