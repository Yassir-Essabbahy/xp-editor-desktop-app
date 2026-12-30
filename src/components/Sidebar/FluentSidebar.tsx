import React from 'react';
import {
  LayoutGrid,
  Image as ImageIcon,
  Music,
  Palette,
  Tv,
  Layers,
  PanelLeftClose,
  Crown,
  Check,
} from 'lucide-react';
import { CanvasElement, CompositionSettings, ProjectAsset, RetroTheme } from '../../types/editor';
import { RETRO_THEMES, XP_WALLPAPERS } from '../../utils/xpAssets';
import { LicenseTier } from '../../utils/licensing';
import { AssetLibrary } from './AssetLibrary';
import { LayersPanel } from '../Layers/LayersPanel';

export type FluentRailTab = 'elements' | 'media' | 'audio' | 'themes' | 'crt' | 'layers';

interface FluentSidebarProps {
  activeTab: FluentRailTab;
  isDrawerOpen: boolean;
  onSelectTab: (tab: FluentRailTab) => void;
  onToggleDrawer: (open: boolean) => void;
  settings: CompositionSettings;
  onUpdateSettings: (updates: Partial<CompositionSettings>) => void;
  elements: CanvasElement[];
  selectedElementId: string | null;
  projectAssets: ProjectAsset[];
  licenseTier: LicenseTier;
  onOpenUpgrade: () => void;
  onAddElement: (element: Partial<CanvasElement>) => void;
  onImportAsset: (asset: ProjectAsset) => void;
  onSetWallpaper: (src: string) => void;
  onSelectElement: (id: string | null) => void;
  onUpdateElement: (id: string, updates: Partial<CanvasElement>) => void;
  onDeleteElement: (id: string) => void;
  onReorderLayer: (id: string, direction: 'up' | 'down') => void;
}

const RAIL_ITEMS: { id: FluentRailTab; label: string; title: string; icon: React.ReactNode }[] = [
  { id: 'elements', label: 'Elements', title: 'Retro OS Elements & Presets', icon: <LayoutGrid size={17} /> },
  { id: 'media', label: 'Media', title: 'Import Images, Video & Audio', icon: <ImageIcon size={17} /> },
  { id: 'audio', label: 'Audio', title: 'Royalty-Free Retro SFX', icon: <Music size={17} /> },
  { id: 'themes', label: 'Themes', title: 'OS Color Themes & Wallpapers', icon: <Palette size={17} /> },
  { id: 'crt', label: 'CRT FX', title: 'Analog Monitor Post-Processing', icon: <Tv size={17} /> },
  { id: 'layers', label: 'Layers', title: 'Scene Hierarchy & Z-Order', icon: <Layers size={17} /> },
];

const CRT_PRESETS = [
  { id: 'subtle', label: 'Subtle Monitor', scanlines: 0.25, vignette: 0.22, chromaticAberration: 0.12, noise: 0.08 },
  { id: 'trinitron', label: '2001 Trinitron', scanlines: 0.5, vignette: 0.42, chromaticAberration: 0.28, noise: 0.18 },
  { id: 'vhs', label: 'Heavy VHS', scanlines: 0.78, vignette: 0.65, chromaticAberration: 0.55, noise: 0.45 },
];

export const FluentSidebar: React.FC<FluentSidebarProps> = ({
  activeTab,
  isDrawerOpen,
  onSelectTab,
  onToggleDrawer,
  settings,
  onUpdateSettings,
  elements,
  selectedElementId,
  projectAssets,
  licenseTier,
  onOpenUpgrade,
  onAddElement,
  onImportAsset,
  onSetWallpaper,
  onSelectElement,
  onUpdateElement,
  onDeleteElement,
  onReorderLayer,
}) => {
  const isPro = licenseTier === 'pro';
  const currentTheme = settings.theme || 'luna-blue';
  const crt = settings.crtFilter || {
    enabled: false,
    scanlines: 0.45,
    vignette: 0.38,
    chromaticAberration: 0.25,
    noise: 0.2,
  };

  const activeWallpaper = elements.find((el) => el.type === 'wallpaper') as (CanvasElement & { imageSrc?: string }) | undefined;

  const handleRailClick = (tab: FluentRailTab) => {
    if (tab === activeTab) {
      onToggleDrawer(!isDrawerOpen);
    } else {
      onSelectTab(tab);
      onToggleDrawer(true);
    }
  };

  const handleThemeSelect = (themeId: RetroTheme) => {
    const pal = RETRO_THEMES[themeId];
    if (pal?.proOnly && !isPro) {
      onOpenUpgrade();
      return;
    }
    onUpdateSettings({ theme: themeId });
  };

  const updateCrt = (patch: Partial<typeof crt>) => {
    if (patch.enabled === true && !isPro) {
      onOpenUpgrade();
      return;
    }
    onUpdateSettings({ crtFilter: { ...crt, ...patch } });
  };

  const activeLabel = RAIL_ITEMS.find((r) => r.id === activeTab)?.title || 'Panel';

  return (
    <aside className="fluent-sidebar-shell" onClick={(e) => e.stopPropagation()}>
      {/* 56px Vertical Icon Rail */}
      <nav className="fluent-icon-rail" aria-label="Workspace Tools">
        {RAIL_ITEMS.map((item) => {
          const isActive = isDrawerOpen && activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`fluent-rail-btn ${isActive ? 'active' : ''}`}
              title={item.title}
              aria-label={item.label}
              onClick={() => handleRailClick(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Collapsible 228px Drawer */}
      {isDrawerOpen && (
        <div className="fluent-drawer">
          <div className="fluent-drawer-header">
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {RAIL_ITEMS.find((r) => r.id === activeTab)?.label || activeLabel}
            </span>
            <button
              type="button"
              className="editor-btn ghost"
              style={{ padding: '3px' }}
              title="Collapse Sidebar"
              onClick={() => onToggleDrawer(false)}
            >
              <PanelLeftClose size={14} />
            </button>
          </div>

          <div className="sidebar-content">
            {(activeTab === 'elements' || activeTab === 'media' || activeTab === 'audio') && (
              <AssetLibrary
                mode={activeTab === 'elements' ? 'presets' : activeTab}
                onAddElement={onAddElement}
                projectAssets={projectAssets}
                onImportAsset={onImportAsset}
                onSetWallpaper={onSetWallpaper}
                licenseTier={licenseTier}
                onOpenUpgrade={onOpenUpgrade}
              />
            )}

            {activeTab === 'themes' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <span style={{ fontSize: '10px', fontWeight: 600, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    OS Window Themes
                  </span>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '6px' }}>
                    {Object.values(RETRO_THEMES).map((t) => {
                      const locked = Boolean(t.proOnly && !isPro);
                      const selected = currentTheme === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => handleThemeSelect(t.id)}
                          style={{
                            width: '100%',
                            padding: '8px',
                            borderRadius: '8px',
                            border: selected ? '1px solid rgba(96, 205, 255, 0.7)' : '1px solid var(--border-color)',
                            background: selected ? 'rgba(96, 205, 255, 0.1)' : 'rgba(255, 255, 255, 0.03)',
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '6px',
                            textAlign: 'left',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                            <span style={{ fontSize: '11px', fontWeight: 600, color: '#f1f5f9' }}>{t.name}</span>
                            {locked ? (
                              <span style={{ fontSize: '9px', fontWeight: 700, color: '#111', background: '#f59e0b', borderRadius: '4px', padding: '1px 4px', display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                                <Crown size={9} /> PRO
                              </span>
                            ) : selected ? (
                              <Check size={13} color="#60cdff" />
                            ) : null}
                          </div>
                          {/* Mini Titlebar + Taskbar Swatch */}
                          <div style={{ height: '18px', borderRadius: '4px', overflow: 'hidden', display: 'flex', border: `1px solid ${t.borderColor}` }}>
                            <div style={{ flex: 2, background: `linear-gradient(180deg, ${t.titleActiveTop}, ${t.titleActiveBottom})` }} />
                            <div style={{ flex: 1, background: `linear-gradient(180deg, ${t.startTop}, ${t.startBottom})` }} />
                            <div style={{ flex: 1, background: t.windowBg }} />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <span style={{ fontSize: '10px', fontWeight: 600, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Original Wallpapers ({XP_WALLPAPERS.length})
                  </span>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px' }}>
                    {XP_WALLPAPERS.map((wp) => {
                      const locked = Boolean(wp.proOnly && !isPro);
                      const isCurrent = activeWallpaper?.imageSrc === wp.src;
                      return (
                        <button
                          key={wp.id}
                          type="button"
                          onClick={() => {
                            if (locked) {
                              onOpenUpgrade();
                              return;
                            }
                            onSetWallpaper(wp.src);
                          }}
                          style={{
                            position: 'relative',
                            border: isCurrent ? '2px solid var(--accent-cyan)' : '1px solid var(--border-color)',
                            borderRadius: '6px',
                            overflow: 'hidden',
                            padding: 0,
                            background: '#000',
                            cursor: 'pointer',
                            textAlign: 'left',
                          }}
                          title={wp.name}
                        >
                          <img src={wp.src} alt={wp.name} style={{ width: '100%', height: '54px', objectFit: 'cover', display: 'block' }} />
                          {locked && (
                            <span style={{ position: 'absolute', top: '3px', right: '3px', background: 'rgba(245,158,11,0.92)', color: '#111', borderRadius: '3px', padding: '1px 3px', fontSize: '8px', fontWeight: 700 }}>
                              PRO
                            </span>
                          )}
                          <div style={{ fontSize: '9px', fontWeight: 500, color: '#e2e8f0', padding: '3px 4px', background: 'rgba(20,22,27,0.9)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {wp.name}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'crt' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div className="fluent-card">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontSize: '12px', fontWeight: 600, color: '#f1f5f9', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <span>CRT Post-FX</span>
                        {!isPro && (
                          <span style={{ fontSize: '9px', fontWeight: 700, color: '#111', background: '#f59e0b', borderRadius: '4px', padding: '1px 4px', display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                            <Crown size={8} /> PRO
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Live preview & MP4 export parity</div>
                    </div>
                    <button
                      type="button"
                      className={`pill-btn ${crt.enabled ? 'active' : ''}`}
                      style={{
                        border: crt.enabled ? '1px solid rgba(96,205,255,0.6)' : '1px solid var(--border-color-light)',
                        padding: '4px 10px',
                      }}
                      onClick={() => updateCrt({ enabled: !crt.enabled })}
                    >
                      {crt.enabled ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>

                <div className="fluent-card" style={{ opacity: crt.enabled ? 1 : 0.65 }}>
                  {[
                    { key: 'scanlines' as const, label: 'Scanlines' },
                    { key: 'vignette' as const, label: 'CRT Vignette' },
                    { key: 'chromaticAberration' as const, label: 'Chromatic Fringe' },
                    { key: 'noise' as const, label: 'Analog Flicker' },
                  ].map((item) => (
                    <div key={item.key} style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'var(--text-muted)' }}>
                        <span>{item.label}</span>
                        <span style={{ fontFamily: 'JetBrains Mono, monospace', color: '#e2e8f0' }}>
                          {Math.round((crt[item.key] ?? 0) * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.02"
                        value={crt[item.key] ?? 0}
                        onChange={(e) => {
                          if (!isPro) {
                            onOpenUpgrade();
                            return;
                          }
                          updateCrt({ [item.key]: Number(e.target.value), enabled: true });
                        }}
                        style={{ width: '100%', accentColor: '#60cdff' }}
                      />
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <span style={{ fontSize: '10px', fontWeight: 600, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Quick Presets
                  </span>
                  {CRT_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className="editor-btn"
                      style={{ width: '100%', justifyContent: 'space-between', fontSize: '11px', padding: '7px 10px' }}
                      onClick={() => {
                        if (!isPro) {
                          onOpenUpgrade();
                          return;
                        }
                        onUpdateSettings({
                          crtFilter: {
                            enabled: true,
                            scanlines: p.scanlines,
                            vignette: p.vignette,
                            chromaticAberration: p.chromaticAberration,
                            noise: p.noise,
                          },
                        });
                      }}
                    >
                      <span>{p.label}</span>
                      <span style={{ fontSize: '9px', color: 'var(--accent-cyan)', fontFamily: 'JetBrains Mono, monospace' }}>
                        {Math.round(p.scanlines * 100)}%
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'layers' && (
              <LayersPanel
                elements={elements}
                selectedElementId={selectedElementId}
                onSelectElement={onSelectElement}
                onUpdateElement={onUpdateElement}
                onDeleteElement={onDeleteElement}
                onReorderLayer={onReorderLayer}
              />
            )}
          </div>
        </div>
      )}
    </aside>
  );
};
