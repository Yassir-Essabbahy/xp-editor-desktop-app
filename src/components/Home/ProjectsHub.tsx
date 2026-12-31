import React, { useMemo, useState, useRef, useEffect } from 'react';
import {
  Plus,
  FolderOpen,
  Search,
  MoreHorizontal,
  Trash2,
  Copy,
  Pencil,
  Crown,
  Film,
  Sparkles,
  Check,
  X,
} from 'lucide-react';
import { AspectRatio } from '../../types/editor';
import { PROJECT_TEMPLATES, ProjectTemplate } from '../../utils/templates';
import { SavedProjectSummary } from '../../utils/projectStorage';
import { SAMPLE_ART } from '../../utils/xpAssets';
import { LicenseTier } from '../../utils/licensing';

interface ProjectsHubProps {
  projects: SavedProjectSummary[];
  licenseTier: LicenseTier;
  priceDisplay: string | null;
  onCreateBlank: (ratio: AspectRatio) => void;
  onOpenSavedProject: (id: string) => void;
  onOpenFromDisk: () => void;
  onSelectTemplate: (template: ProjectTemplate) => void;
  onRenameProject: (id: string, name: string) => void;
  onDuplicateProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
  onOpenUpgrade: () => void;
}

const RATIOS: { id: AspectRatio; label: string }[] = [
  { id: '16:9', label: '16:9' },
  { id: '9:16', label: '9:16' },
  { id: '1:1', label: '1:1' },
  { id: '4:3', label: '4:3' },
];

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const diffMin = Math.floor((Date.now() - d.getTime()) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return d.toLocaleDateString();
}

export const ProjectsHub: React.FC<ProjectsHubProps> = ({
  projects,
  licenseTier,
  priceDisplay,
  onCreateBlank,
  onOpenSavedProject,
  onOpenFromDisk,
  onSelectTemplate,
  onRenameProject,
  onDuplicateProject,
  onDeleteProject,
  onOpenUpgrade,
}) => {
  const [query, setQuery] = useState('');
  const [ratio, setRatio] = useState<AspectRatio>('16:9');
  const [activeTab, setActiveTab] = useState<'projects' | 'templates'>('projects');
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const renameInputRef = useRef<HTMLInputElement>(null);

  const isPro = licenseTier === 'pro';

  useEffect(() => {
    if (renamingId && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [renamingId]);

  useEffect(() => {
    const close = () => setMenuOpenId(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, []);

  const filteredProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter((p) => p.name.toLowerCase().includes(q));
  }, [projects, query]);

  const commitRename = () => {
    if (renamingId && renameValue.trim()) {
      onRenameProject(renamingId, renameValue.trim());
    }
    setRenamingId(null);
  };

  return (
    <div className="projects-hub-root">
      {/* Top Bar */}
      <header className="projects-hub-header">
        <div className="header-left" style={{ gap: '14px' }}>
          <div className="brand-badge">
            <img
              src={SAMPLE_ART.logo}
              alt="RetroCut"
              style={{ width: '24px', height: '24px', borderRadius: '6px', boxShadow: '0 0 0 1px rgba(255,255,255,0.12)' }}
            />
            <span style={{ fontSize: '14px' }}>RetroCut</span>
          </div>

          <nav className="projects-hub-nav">
            <button
              type="button"
              className={`projects-hub-tab ${activeTab === 'projects' ? 'active' : ''}`}
              onClick={() => setActiveTab('projects')}
            >
              Projects
            </button>
            <button
              type="button"
              className={`projects-hub-tab ${activeTab === 'templates' ? 'active' : ''}`}
              onClick={() => setActiveTab('templates')}
            >
              Templates
            </button>
          </nav>
        </div>

        <div className="header-right">
          <button
            type="button"
            className="editor-btn"
            style={{ fontSize: '12px', padding: '5px 11px' }}
            onClick={onOpenFromDisk}
          >
            <FolderOpen size={14} color="#fbbf24" />
            <span>Import</span>
          </button>

          <button
            type="button"
            className="editor-btn"
            onClick={onOpenUpgrade}
            style={{
              padding: '5px 11px',
              fontSize: '12px',
              borderColor: isPro ? 'rgba(16, 185, 129, 0.45)' : 'rgba(245, 158, 11, 0.45)',
              color: isPro ? '#34d399' : '#fcd34d',
              background: isPro ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
            }}
          >
            <Crown size={13} />
            <span>{isPro ? 'PRO' : priceDisplay ? `Pro ${priceDisplay}` : 'Go Pro'}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="projects-hub-main">
        {/* Hero Create Banner */}
        <section className="projects-hub-hero">
          <button
            type="button"
            className="projects-hub-create-btn"
            onClick={() => onCreateBlank(ratio)}
          >
            <span className="projects-hub-create-icon">
              <Plus size={22} strokeWidth={2.4} />
            </span>
            <span>Create project</span>
          </button>

          <div className="projects-hub-ratios">
            {RATIOS.map((r) => (
              <button
                key={r.id}
                type="button"
                className={`pill-btn ${ratio === r.id ? 'active' : ''}`}
                style={{
                  padding: '6px 12px',
                  fontSize: '11px',
                  border: ratio === r.id ? '1px solid rgba(96,205,255,0.55)' : '1px solid var(--border-color)',
                }}
                onClick={() => setRatio(r.id)}
              >
                {r.label}
              </button>
            ))}
          </div>
        </section>

        {activeTab === 'projects' && (
          <>
            {/* Projects Toolbar */}
            <section className="projects-hub-section-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h2>Projects</h2>
                <span className="projects-hub-count">{projects.length}</span>
              </div>

              {projects.length > 0 && (
                <div className="projects-hub-search">
                  <Search size={13} color="var(--text-dim)" />
                  <input
                    type="text"
                    placeholder="Search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </div>
              )}
            </section>

            {/* Saved Projects Grid */}
            {filteredProjects.length > 0 ? (
              <div className="projects-hub-grid">
                {filteredProjects.map((proj) => (
                  <div
                    key={proj.id}
                    className="project-card"
                    onClick={() => {
                      if (renamingId !== proj.id) onOpenSavedProject(proj.id);
                    }}
                  >
                    <div
                      className="project-card-thumb"
                      style={{ backgroundImage: `url(${proj.thumbnail})` }}
                    >
                      <span className="project-card-badge">{proj.aspectRatio}</span>
                      <span className="project-card-duration">{proj.duration}s</span>
                      <button
                        type="button"
                        className="project-card-more"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuOpenId(menuOpenId === proj.id ? null : proj.id);
                        }}
                        title="Actions"
                      >
                        <MoreHorizontal size={15} />
                      </button>

                      {menuOpenId === proj.id && (
                        <div
                          className="project-card-menu"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setMenuOpenId(null);
                              setRenamingId(proj.id);
                              setRenameValue(proj.name);
                            }}
                          >
                            <Pencil size={12} /> Rename
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setMenuOpenId(null);
                              onDuplicateProject(proj.id);
                            }}
                          >
                            <Copy size={12} /> Duplicate
                          </button>
                          <button
                            type="button"
                            className="danger"
                            onClick={() => {
                              setMenuOpenId(null);
                              onDeleteProject(proj.id);
                            }}
                          >
                            <Trash2 size={12} /> Delete
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="project-card-meta">
                      {renamingId === proj.id ? (
                        <div
                          style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            ref={renameInputRef}
                            className="editor-select"
                            style={{ flex: 1, padding: '2px 6px', fontSize: '12px', minWidth: 0 }}
                            value={renameValue}
                            onChange={(e) => setRenameValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitRename();
                              if (e.key === 'Escape') setRenamingId(null);
                            }}
                          />
                          <button
                            type="button"
                            className="editor-btn ghost"
                            style={{ padding: '2px' }}
                            onClick={commitRename}
                          >
                            <Check size={12} color="#34d399" />
                          </button>
                          <button
                            type="button"
                            className="editor-btn ghost"
                            style={{ padding: '2px' }}
                            onClick={() => setRenamingId(null)}
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="project-card-title">{proj.name}</div>
                          <div className="project-card-date">{formatShortDate(proj.updatedAt)}</div>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="projects-hub-empty">
                <Film size={28} color="var(--text-dim)" />
                <span>{query ? 'No matching projects' : 'No projects yet'}</span>
              </div>
            )}

            {/* Quick Templates Row */}
            <section className="projects-hub-section-head" style={{ marginTop: '28px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                <Sparkles size={14} color="var(--accent-cyan)" />
                <h2>Templates</h2>
              </div>
              <button
                type="button"
                className="editor-btn ghost"
                style={{ fontSize: '11px' }}
                onClick={() => setActiveTab('templates')}
              >
                View all
              </button>
            </section>

            <div className="projects-hub-grid">
              {PROJECT_TEMPLATES.slice(0, 4).map((tpl) => (
                <div
                  key={tpl.id}
                  className="project-card"
                  onClick={() => onSelectTemplate(tpl)}
                >
                  <div
                    className="project-card-thumb"
                    style={{ backgroundImage: `url(${tpl.previewImage})` }}
                  >
                    <span className="project-card-badge">{tpl.badge}</span>
                    <span className="project-card-duration">{tpl.settings.duration}s</span>
                  </div>
                  <div className="project-card-meta">
                    <div className="project-card-title">{tpl.name}</div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {activeTab === 'templates' && (
          <>
            <section className="projects-hub-section-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                <Sparkles size={14} color="var(--accent-cyan)" />
                <h2>Templates</h2>
                <span className="projects-hub-count">{PROJECT_TEMPLATES.length}</span>
              </div>
            </section>

            <div className="projects-hub-grid">
              {PROJECT_TEMPLATES.map((tpl) => (
                <div
                  key={tpl.id}
                  className="project-card"
                  onClick={() => onSelectTemplate(tpl)}
                >
                  <div
                    className="project-card-thumb"
                    style={{ backgroundImage: `url(${tpl.previewImage})` }}
                  >
                    <span className="project-card-badge">{tpl.badge}</span>
                    <span className="project-card-duration">{tpl.settings.duration}s</span>
                  </div>
                  <div className="project-card-meta">
                    <div className="project-card-title">{tpl.name}</div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
};
