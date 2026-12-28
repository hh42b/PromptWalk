import { CheckCircle2, RotateCcw } from 'lucide-react';
import { DISCIPLINE_MAP } from '../data';
import type { DisciplineId, PromptItem, ThemeMode } from '../types';

export type CompletionFilter = 'all' | 'todo' | 'done';

interface PromptListProps {
  prompts: PromptItem[];
  selectedDiscipline: DisciplineId | 'all';
  activePromptId: string;
  onSelectPrompt: (id: string) => void;
  completedIds: Set<string>;
  completionFilter: CompletionFilter;
  onCompletionFilterChange: (filter: CompletionFilter) => void;
  searchQuery: string;
  onClearSearch: () => void;
  theme: ThemeMode;
}

export function PromptList({
  prompts,
  selectedDiscipline,
  activePromptId,
  onSelectPrompt,
  completedIds,
  completionFilter,
  onCompletionFilterChange,
  searchQuery,
  onClearSearch,
  theme,
}: PromptListProps) {
  const activeDiscipline =
    selectedDiscipline === 'all' ? null : DISCIPLINE_MAP[selectedDiscipline];

  const headerTitle = activeDiscipline ? activeDiscipline.name : 'All 100 Prompts';
  const headerTagline = activeDiscipline
    ? activeDiscipline.tagline
    : 'Inspect structure, constraint guardrails, and live slot substitutions across ten disciplines.';

  return (
    <section className="prompt-list-pane" aria-label="Prompt index">
      <div className="list-header">
        <div className="list-header-top">
          <h2 className="list-title">{headerTitle}</h2>
          <span className="list-count">{prompts.length} shown</span>
        </div>
        <p className="list-tagline">{headerTagline}</p>

        <div className="filter-pills" role="tablist" aria-label="Filter prompts by review status">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'todo', label: 'Unreviewed' },
              { id: 'done', label: 'Reviewed' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={completionFilter === f.id}
              className={`filter-pill ${completionFilter === f.id ? 'active' : ''}`}
              onClick={() => onCompletionFilterChange(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="prompt-list-scroll">
        {prompts.length === 0 ? (
          <div className="empty-state">
            <p>
              No prompts match
              {searchQuery ? ` “${searchQuery}”` : ' this filter'}.
            </p>
            <button
              type="button"
              className="ghost-btn"
              onClick={() => {
                onClearSearch();
                onCompletionFilterChange('all');
              }}
            >
              <RotateCcw size={13} />
              Clear filters
            </button>
          </div>
        ) : (
          prompts.map((item) => {
            const disc = DISCIPLINE_MAP[item.disciplineId];
            const accent = theme === 'dark' ? disc.accentDark : disc.accentLight;
            const isActive = item.id === activePromptId;
            const isDone = completedIds.has(item.id);

            return (
              <button
                key={item.id}
                type="button"
                className={`prompt-row ${isActive ? 'active' : ''}`}
                onClick={() => onSelectPrompt(item.id)}
                style={{ ['--accent' as string]: accent }}
              >
                <div className="prompt-row-top">
                  <span className="prompt-num">
                    <span
                      className="row-discipline-dot"
                      style={{ background: accent }}
                      aria-hidden="true"
                    />
                    #{String(item.globalNumber).padStart(3, '0')} · {disc.shortName}
                  </span>
                  {isDone && (
                    <span className="row-check" title="Reviewed">
                      <CheckCircle2 size={14} />
                    </span>
                  )}
                </div>

                <span className="prompt-row-title">{item.title}</span>
                <span className="prompt-row-snippet">{item.template}</span>

                <div className="prompt-row-tags">
                  {item.slots.length > 0 ? (
                    item.slots.map((s) => (
                      <span key={s.key} className="mini-slot-tag">
                        [{s.key}]
                      </span>
                    ))
                  ) : (
                    <span className="mini-noslot-tag">No slots · ready</span>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}
