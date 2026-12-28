import { Compass, X } from 'lucide-react';
import { DISCIPLINES } from '../data';
import type { DisciplineId, ThemeMode } from '../types';

interface DisciplineSidebarProps {
  selectedDiscipline: DisciplineId | 'all';
  onSelect: (id: DisciplineId | 'all') => void;
  completedByDiscipline: Record<string, number>;
  totalCompleted: number;
  theme: ThemeMode;
  onStartWalkthrough: () => void;
  onResetProgress: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function DisciplineSidebar({
  selectedDiscipline,
  onSelect,
  completedByDiscipline,
  totalCompleted,
  theme,
  onStartWalkthrough,
  onResetProgress,
  mobileOpen,
  onCloseMobile,
}: DisciplineSidebarProps) {
  const handlePick = (id: DisciplineId | 'all') => {
    onSelect(id);
    onCloseMobile();
  };

  return (
    <>
      <div
        className={`drawer-backdrop ${mobileOpen ? 'open' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />
      <aside
        className={`discipline-rail ${mobileOpen ? 'open' : ''}`}
        aria-label="Disciplines navigation"
      >
        <div className="rail-header">
          <span>Ten Disciplines</span>
          {mobileOpen && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close discipline menu"
              className="icon-btn"
              style={{ width: 28, height: 28 }}
            >
              <X size={14} />
            </button>
          )}
        </div>

        <nav className="rail-scroll">
          <button
            type="button"
            className={`discipline-btn ${selectedDiscipline === 'all' ? 'active' : ''}`}
            onClick={() => handlePick('all')}
          >
            <span className="discipline-dot" style={{ ['--d-accent' as string]: 'var(--ink)' }} />
            <span className="discipline-btn-body">
              <span className="discipline-btn-name">All Disciplines</span>
              <span className="discipline-btn-meta">{totalCompleted}/100 reviewed</span>
            </span>
            <span className="discipline-count">100</span>
          </button>

          {DISCIPLINES.map((disc) => {
            const done = completedByDiscipline[disc.id] ?? 0;
            const accent = theme === 'dark' ? disc.accentDark : disc.accentLight;
            const accentSoft = theme === 'dark' ? disc.accentSoftDark : disc.accentSoftLight;
            const isActive = selectedDiscipline === disc.id;
            return (
              <button
                key={disc.id}
                type="button"
                className={`discipline-btn ${isActive ? 'active' : ''}`}
                onClick={() => handlePick(disc.id)}
                style={{
                  ['--d-accent' as string]: accent,
                  ['--accent' as string]: accent,
                  ['--accent-soft' as string]: accentSoft,
                }}
              >
                <span className="discipline-dot" />
                <span className="discipline-btn-body">
                  <span className="discipline-btn-name">{disc.name}</span>
                  <span className="discipline-btn-meta">
                    {String(disc.index).padStart(2, '0')} · {done}/10 done
                  </span>
                </span>
                <span className="discipline-count">10</span>
              </button>
            );
          })}
        </nav>

        <div className="rail-footer">
          <button
            type="button"
            className="rail-cta"
            onClick={() => {
              onStartWalkthrough();
              onCloseMobile();
            }}
          >
            <Compass size={15} />
            Start Guided Walkthrough
          </button>
          <div className="rail-secondary-row">
            <span>{totalCompleted}% mastered</span>
            {totalCompleted > 0 && (
              <button type="button" className="text-link-btn" onClick={onResetProgress}>
                Reset progress
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
