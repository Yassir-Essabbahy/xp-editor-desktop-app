import React from 'react';
import { X, FolderOpen, Sparkles, Clock, Film } from 'lucide-react';
import { PROJECT_TEMPLATES, ProjectTemplate } from '../../utils/templates';
import { RecentProjectEntry } from '../../utils/projectStorage';
import { SAMPLE_ART } from '../../utils/xpAssets';

interface StartScreenModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTemplate: (template: ProjectTemplate) => void;
  onOpenProject: () => void;
  recentProjects: RecentProjectEntry[];
}

export const StartScreenModal: React.FC<StartScreenModalProps> = ({
  isOpen,
  onClose,
  onSelectTemplate,
  onOpenProject,
  recentProjects,
}) => {
  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(6, 8, 12, 0.82)',
        backdropFilter: 'blur(8px)',
        zIndex: 110,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-color)',
          borderRadius: '14px',
          width: '100%',
          maxWidth: '860px',
          maxHeight: '88vh',
          overflowY: 'auto',
          padding: '24px',
          boxShadow: '0 28px 70px rgba(0,0,0,0.85)',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <img src={SAMPLE_ART.logo} alt="RetroCut" style={{ width: '40px', height: '40px', borderRadius: '9px' }} />
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#fff', letterSpacing: '-0.3px' }}>
                RetroCut Project Hub
              </h2>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                Start from a nostalgic 2000s template or open an existing .rcproj / .xpproj bundle
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="editor-btn" onClick={() => { onClose(); onOpenProject(); }}>
              <FolderOpen size={14} color="#f59e0b" />
              <span>Open Project File...</span>
            </button>
            <button className="editor-btn" style={{ padding: '6px' }} onClick={onClose}>
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Starter Templates Grid */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px', fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            <Sparkles size={13} color="var(--accent)" />
            <span>Starter Templates</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
            {PROJECT_TEMPLATES.map((tpl) => (
              <div
                key={tpl.id}
                onClick={() => {
                  onSelectTemplate(tpl);
                  onClose();
                }}
                style={{
                  background: 'var(--bg-panel)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '10px',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  display: 'flex',
                  flexDirection: 'column',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--accent)';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border-color)';
                  e.currentTarget.style.transform = 'none';
                }}
              >
                <div
                  style={{
                    height: '104px',
                    background: `linear-gradient(180deg, rgba(0,0,0,0.12), rgba(0,0,0,0.55)), url(${tpl.previewImage}) center/cover no-repeat`,
                    padding: '8px',
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ fontSize: '10px', fontWeight: 600, background: 'rgba(13,15,22,0.75)', color: '#fff', padding: '2px 7px', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.15)' }}>
                    {tpl.badge}
                  </span>
                  <span style={{ fontSize: '10px', color: '#e2e8f0', background: 'rgba(59,130,246,0.85)', padding: '2px 7px', borderRadius: '4px', fontWeight: 600 }}>
                    {tpl.settings.duration}s
                  </span>
                </div>
                <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: '#fff' }}>{tpl.name}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', lineHeight: 1.4 }}>{tpl.tagline}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Projects */}
        {recentProjects.length > 0 && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px', fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              <Clock size={13} />
              <span>Recently Saved</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
              {recentProjects.slice(0, 4).map((rp, i) => (
                <div
                  key={`${rp.name}-${i}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    background: 'var(--bg-panel)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '8px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                    <Film size={14} color="var(--accent)" />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '12px', fontWeight: 600, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {rp.name}
                      </div>
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                        {rp.aspectRatio} • {rp.duration}s
                      </div>
                    </div>
                  </div>
                  <span style={{ fontSize: '10px', color: 'var(--text-dim)' }}>
                    {new Date(rp.savedAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
