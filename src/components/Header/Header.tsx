import React from 'react';
import {
  Download,
  RotateCcw,
  RotateCw,
  Save,
  FolderOpen,
  LayoutGrid,
  Crown,
} from 'lucide-react';
import { CompositionSettings } from '../../types/editor';
import { SAMPLE_ART } from '../../utils/xpAssets';
import { LicenseTier } from '../../utils/licensing';

interface HeaderProps {
  projectName: string;
  isDirty?: boolean;
  onUpdateProjectName: (name: string) => void;
  settings?: CompositionSettings;
  onUpdateSettings?: (newSettings: Partial<CompositionSettings>) => void;
  onExportClick: () => void;
  onSaveProject: () => void;
  onOpenProject: () => void;
  onSaveProjectAs?: () => void;
  onOpenTemplates: () => void;
  onOpenUpgrade: () => void;
  licenseTier: LicenseTier;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  projectName,
  isDirty,
  onUpdateProjectName,
  onExportClick,
  onSaveProject,
  onOpenProject,
  onOpenTemplates,
  onOpenUpgrade,
  licenseTier,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}) => {
  const isPro = licenseTier === 'pro';

  return (
    <header className="editor-header">
      <div className="header-left">
        <div
          className="brand-badge"
          style={{ cursor: 'pointer' }}
          onClick={onOpenTemplates}
          title="Open Project Hub & Templates"
        >
          <img
            src={SAMPLE_ART.logo}
            alt="RetroCut"
            style={{ width: '22px', height: '22px', borderRadius: '5px', boxShadow: '0 0 0 1px rgba(255,255,255,0.12)' }}
          />
          <span>RetroCut</span>
        </div>

        <span style={{ color: 'var(--text-dim)', fontSize: '13px', margin: '0 2px' }}>/</span>

        {/* Breadcrumb Editable Project Title + Status Pill */}
        <div className="project-title">
          <input
            type="text"
            value={projectName}
            onChange={(e) => onUpdateProjectName(e.target.value)}
            style={{
              background: 'transparent',
              border: '1px solid transparent',
              color: '#f1f5f9',
              fontSize: '12px',
              fontWeight: 500,
              padding: '2px 6px',
              outline: 'none',
              width: '138px',
              borderRadius: '5px',
            }}
            onFocus={(e) => {
              e.currentTarget.style.borderColor = 'rgba(96, 205, 255, 0.5)';
              e.currentTarget.style.background = 'var(--bg-input)';
            }}
            onBlur={(e) => {
              e.currentTarget.style.borderColor = 'transparent';
              e.currentTarget.style.background = 'transparent';
            }}
            title="Click to rename project"
          />
          <span className={`status-pill ${isDirty ? 'dirty' : ''}`}>
            <span
              style={{
                width: '5px',
                height: '5px',
                borderRadius: '50%',
                background: isDirty ? '#fbbf24' : '#34d399',
              }}
            />
            {isDirty ? 'Unsaved' : 'Saved'}
          </span>
        </div>

        {/* Compact File Icons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '2px', marginLeft: '4px' }}>
          <button
            className="editor-btn ghost"
            style={{ padding: '4px 6px' }}
            onClick={onSaveProject}
            title="Save Project Bundle (.rcproj) — Ctrl+S"
          >
            <Save size={13} color="#60cdff" />
          </button>
          <button
            className="editor-btn ghost"
            style={{ padding: '4px 6px' }}
            onClick={onOpenProject}
            title="Open Project (.rcproj / .xpproj)"
          >
            <FolderOpen size={13} color="#fbbf24" />
          </button>
        </div>
      </div>

      <div className="header-right">
        <button
          className="editor-btn"
          style={{ padding: '4px 9px', fontSize: '11px' }}
          onClick={onOpenTemplates}
          title="New Project / Templates Hub"
        >
          <LayoutGrid size={13} color="#60cdff" />
          <span>Templates</span>
        </button>

        {/* Segmented Undo / Redo Pair */}
        <div className="editor-btn-group">
          <button
            className="editor-btn"
            title="Undo (Ctrl+Z)"
            onClick={onUndo}
            disabled={!canUndo}
            style={{ opacity: canUndo ? 1 : 0.35, cursor: canUndo ? 'pointer' : 'not-allowed' }}
          >
            <RotateCcw size={13} />
          </button>
          <span style={{ width: '1px', height: '14px', background: 'var(--border-color)' }} />
          <button
            className="editor-btn"
            title="Redo (Ctrl+Shift+Z / Ctrl+Y)"
            onClick={onRedo}
            disabled={!canRedo}
            style={{ opacity: canRedo ? 1 : 0.35, cursor: canRedo ? 'pointer' : 'not-allowed' }}
          >
            <RotateCw size={13} />
          </button>
        </div>

        {/* Monetization Pro Badge / Upgrade */}
        <button
          className="editor-btn"
          onClick={onOpenUpgrade}
          style={{
            padding: '4px 9px',
            fontSize: '11px',
            borderColor: isPro ? 'rgba(16, 185, 129, 0.45)' : 'rgba(245, 158, 11, 0.45)',
            color: isPro ? '#34d399' : '#fcd34d',
            background: isPro ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
          }}
          title={isPro ? 'RetroCut Pro Active' : 'Upgrade to RetroCut Pro ($7.99 one-time)'}
        >
          <Crown size={12} />
          <span>{isPro ? 'PRO' : 'Go Pro'}</span>
        </button>

        <button
          className="editor-btn primary"
          style={{ padding: '4px 11px', fontSize: '11px', fontWeight: 600 }}
          onClick={onExportClick}
          title="Export MP4 / Animated GIF / WebM"
        >
          <Download size={13} />
          <span>Export MP4</span>
        </button>
      </div>
    </header>
  );
};
