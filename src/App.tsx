import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Menu,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { DISCIPLINE_MAP, DISCIPLINES, PROMPTS, renderPromptText } from './data';
import { DisciplineSidebar } from './components/DisciplineSidebar';
import { type CompletionFilter, PromptList } from './components/PromptList';
import { PromptWorkbench } from './components/PromptWorkbench';
import type { DisciplineId, ThemeMode, ViewMode } from './types';

const STORAGE_KEYS = {
  theme: 'promptwalk:theme',
  completed: 'promptwalk:completed',
  slots: 'promptwalk:slots',
  context: 'promptwalk:context',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() =>
    readStorage<ThemeMode>(STORAGE_KEYS.theme, 'light')
  );
  const [viewMode, setViewMode] = useState<ViewMode>('explorer');
  const [selectedDiscipline, setSelectedDiscipline] = useState<DisciplineId | 'all'>('all');
  const [activePromptId, setActivePromptId] = useState<string>(PROMPTS[0].id);
  const [searchQuery, setSearchQuery] = useState('');
  const [completionFilter, setCompletionFilter] = useState<CompletionFilter>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [completedIds, setCompletedIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.completed, [])
  );
  const [slotMap, setSlotMap] = useState<Record<string, Record<string, string>>>(() =>
    readStorage<Record<string, Record<string, string>>>(STORAGE_KEYS.slots, {})
  );
  const [contextMap, setContextMap] = useState<Record<string, string>>(() =>
    readStorage<Record<string, string>>(STORAGE_KEYS.context, {})
  );

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const workbenchScrollRef = useRef<HTMLDivElement | null>(null);
  const walkthroughScrollRef = useRef<HTMLDivElement | null>(null);

  // Sync theme attribute on root element
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(theme));
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.completed, JSON.stringify(completedIds));
    } catch {
      // ignore storage errors
    }
  }, [completedIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.slots, JSON.stringify(slotMap));
    } catch {
      // ignore storage errors
    }
  }, [slotMap]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.context, JSON.stringify(contextMap));
    } catch {
      // ignore storage errors
    }
  }, [contextMap]);

  const completedSet = useMemo(() => new Set(completedIds), [completedIds]);

  const completedByDiscipline = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of PROMPTS) {
      if (completedSet.has(p.id)) {
        counts[p.disciplineId] = (counts[p.disciplineId] ?? 0) + 1;
      }
    }
    return counts;
  }, [completedSet]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2000);
  }, []);

  const handleCopy = useCallback(
    async (text: string, label: string) => {
      try {
        await navigator.clipboard.writeText(text);
        showToast(label);
      } catch {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        showToast(label);
      }
    },
    [showToast]
  );

  // Filtered list for Explorer pane
  const explorerPrompts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PROMPTS.filter((p) => {
      if (selectedDiscipline !== 'all' && p.disciplineId !== selectedDiscipline) {
        return false;
      }
      if (completionFilter === 'done' && !completedSet.has(p.id)) {
        return false;
      }
      if (completionFilter === 'todo' && completedSet.has(p.id)) {
        return false;
      }
      if (!q) return true;
      const disc = DISCIPLINE_MAP[p.disciplineId];
      const haystack = [
        p.title,
        p.template,
        p.anatomy.pattern,
        p.anatomy.guardrailNote,
        p.anatomy.deliverable,
        disc.name,
        ...p.slots.map((s) => `${s.key} ${s.label}`),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [selectedDiscipline, completionFilter, searchQuery, completedSet]);

  // Guided Walkthrough uses the active discipline scope (all 100 or a chosen discipline)
  const walkthroughPrompts = useMemo(() => {
    if (selectedDiscipline === 'all') return PROMPTS;
    return PROMPTS.filter((p) => p.disciplineId === selectedDiscipline);
  }, [selectedDiscipline]);

  const activeSequence = viewMode === 'walkthrough' ? walkthroughPrompts : explorerPrompts;

  // Keep activePromptId inside visible sequence when discipline changes
  const activePrompt = useMemo(() => {
    const found = PROMPTS.find((p) => p.id === activePromptId);
    if (found && (selectedDiscipline === 'all' || found.disciplineId === selectedDiscipline)) {
      return found;
    }
    return activeSequence[0] ?? PROMPTS[0];
  }, [activePromptId, selectedDiscipline, activeSequence]);

  const currentIdx = useMemo(
    () => activeSequence.findIndex((p) => p.id === activePrompt.id),
    [activeSequence, activePrompt.id]
  );

  const canPrev = currentIdx > 0;
  const canNext = currentIdx !== -1 && currentIdx < activeSequence.length - 1;

  const scrollDetailTop = useCallback(() => {
    if (viewMode === 'walkthrough') {
      walkthroughScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      workbenchScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [viewMode]);

  const goPrev = useCallback(() => {
    if (!canPrev) return;
    setActivePromptId(activeSequence[currentIdx - 1].id);
    scrollDetailTop();
  }, [canPrev, activeSequence, currentIdx, scrollDetailTop]);

  const goNext = useCallback(() => {
    if (!canNext) return;
    setActivePromptId(activeSequence[currentIdx + 1].id);
    scrollDetailTop();
  }, [canNext, activeSequence, currentIdx, scrollDetailTop]);

  const handleToggleComplete = useCallback(
    (id: string) => {
      setCompletedIds((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      );
    },
    []
  );

  const handleSlotChange = useCallback(
    (promptId: string, slotKey: string, value: string) => {
      setSlotMap((prev) => ({
        ...prev,
        [promptId]: {
          ...(prev[promptId] ?? {}),
          [slotKey]: value,
        },
      }));
    },
    []
  );

  const handleApplyPresets = useCallback(() => {
    if (activePrompt.slots.length > 0) {
      const nextSlots: Record<string, string> = {};
      for (const slot of activePrompt.slots) {
        nextSlots[slot.key] = slot.presets[0];
      }
      setSlotMap((prev) => ({ ...prev, [activePrompt.id]: nextSlots }));
    } else if (activePrompt.optionalContextPresets) {
      setContextMap((prev) => ({
        ...prev,
        [activePrompt.id]: activePrompt.optionalContextPresets![0],
      }));
    }
    showToast('Sample inputs filled');
  }, [activePrompt, showToast]);

  const handleClearSlots = useCallback(() => {
    setSlotMap((prev) => {
      const copy = { ...prev };
      delete copy[activePrompt.id];
      return copy;
    });
    setContextMap((prev) => {
      const copy = { ...prev };
      delete copy[activePrompt.id];
      return copy;
    });
  }, [activePrompt.id]);

  const handleSelectDiscipline = useCallback((id: DisciplineId | 'all') => {
    setSelectedDiscipline(id);
    const first = id === 'all' ? PROMPTS[0] : PROMPTS.find((p) => p.disciplineId === id);
    if (first) setActivePromptId(first.id);
    scrollDetailTop();
  }, [scrollDetailTop]);

  const handleResetProgress = useCallback(() => {
    setCompletedIds([]);
    showToast('Review progress reset');
  }, [showToast]);

  // Global keyboard shortcuts (disabled while typing inside inputs/textareas)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;

      if (e.key === '/' && !isTyping) {
        e.preventDefault();
        if (viewMode === 'walkthrough') setViewMode('explorer');
        window.setTimeout(() => searchInputRef.current?.focus(), 0);
        return;
      }

      if (isTyping || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'ArrowRight' || e.key === 'j') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'k') {
        e.preventDefault();
        goPrev();
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        handleToggleComplete(activePrompt.id);
      } else if (e.key.toLowerCase() === 'c') {
        e.preventDefault();
        const text = renderPromptText(
          activePrompt,
          slotMap[activePrompt.id] ?? {},
          contextMap[activePrompt.id] ?? ''
        );
        handleCopy(text, 'Prompt copied to clipboard');
      } else if (e.key.toLowerCase() === 'w') {
        e.preventDefault();
        setViewMode((m) => (m === 'explorer' ? 'walkthrough' : 'explorer'));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePrompt, contextMap, goNext, goPrev, handleCopy, handleToggleComplete, slotMap, viewMode]);

  const activeDiscipline = DISCIPLINE_MAP[activePrompt.disciplineId];
  const activeAccent =
    theme === 'dark' ? activeDiscipline.accentDark : activeDiscipline.accentLight;
  const walkthroughPct =
    walkthroughPrompts.length > 0 && currentIdx >= 0
      ? Math.round(((currentIdx + 1) / walkthroughPrompts.length) * 100)
      : 0;

  return (
    <div className="app-shell" style={{ ['--accent' as string]: activeAccent }}>
      {/* Top Bar */}
      <header className="topbar">
        <div className="brand-group">
          {viewMode === 'explorer' && (
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open discipline menu"
            >
              <Menu size={18} />
            </button>
          )}
          <div className="brand-mark" aria-hidden="true">
            P
          </div>
          <div className="brand-text">
            <span className="brand-title">PromptWalk</span>
            <span className="brand-subtitle">Ten-Discipline Prompt Walkthrough · 100 Templates</span>
          </div>
        </div>

        {viewMode === 'explorer' && (
          <div className="topbar-search">
            <Search size={15} className="topbar-search-icon" aria-hidden="true" />
            <input
              ref={searchInputRef}
              type="search"
              placeholder="Search prompts, slots, guardrails, patterns…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search prompts"
            />
            {searchQuery ? (
              <button
                type="button"
                className="search-clear"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            ) : (
              <span className="kbd-hint" aria-hidden="true">
                /
              </span>
            )}
          </div>
        )}

        <div className="topbar-actions">
          <div className="progress-pill" title="Overall walkthrough progress">
            <span>{completedIds.length}/100</span>
            <div className="progress-ring-bar">
              <div
                className="progress-ring-fill"
                style={{ width: `${completedIds.length}%`, background: activeAccent }}
              />
            </div>
          </div>

          <div className="mode-switch" role="group" aria-label="Workspace mode">
            <button
              type="button"
              className={`mode-btn ${viewMode === 'explorer' ? 'active' : ''}`}
              onClick={() => setViewMode('explorer')}
            >
              <BookOpen size={14} />
              Explorer
            </button>
            <button
              type="button"
              className={`mode-btn ${viewMode === 'walkthrough' ? 'active' : ''}`}
              onClick={() => setViewMode('walkthrough')}
            >
              <Compass size={14} />
              Walkthrough
            </button>
          </div>

          <button
            type="button"
            className="icon-btn"
            onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          >
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      {viewMode === 'explorer' ? (
        <main className="workspace">
          <DisciplineSidebar
            selectedDiscipline={selectedDiscipline}
            onSelect={handleSelectDiscipline}
            completedByDiscipline={completedByDiscipline}
            totalCompleted={completedIds.length}
            theme={theme}
            onStartWalkthrough={() => setViewMode('walkthrough')}
            onResetProgress={handleResetProgress}
            mobileOpen={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
          />

          <PromptList
            prompts={explorerPrompts}
            selectedDiscipline={selectedDiscipline}
            activePromptId={activePrompt.id}
            onSelectPrompt={(id) => {
              setActivePromptId(id);
              scrollDetailTop();
            }}
            completedIds={completedSet}
            completionFilter={completionFilter}
            onCompletionFilterChange={setCompletionFilter}
            searchQuery={searchQuery}
            onClearSearch={() => setSearchQuery('')}
            theme={theme}
          />

          <div className="workbench-pane" ref={workbenchScrollRef}>
            <PromptWorkbench
              prompt={activePrompt}
              theme={theme}
              slotValues={slotMap[activePrompt.id] ?? {}}
              optionalContext={contextMap[activePrompt.id] ?? ''}
              onSlotChange={(key, value) => handleSlotChange(activePrompt.id, key, value)}
              onApplyPresets={handleApplyPresets}
              onClearSlots={handleClearSlots}
              onOptionalContextChange={(value) =>
                setContextMap((prev) => ({ ...prev, [activePrompt.id]: value }))
              }
              isCompleted={completedSet.has(activePrompt.id)}
              onToggleComplete={() => handleToggleComplete(activePrompt.id)}
              onCopy={handleCopy}
              canPrev={canPrev}
              canNext={canNext}
              onPrev={goPrev}
              onNext={goNext}
            />
          </div>
        </main>
      ) : (
        <main className="walkthrough-stage">
          <div className="wt-progress-strip">
            <div className="wt-scope-select" role="group" aria-label="Walkthrough scope">
              <button
                type="button"
                className={`wt-scope-pill ${selectedDiscipline === 'all' ? 'active' : ''}`}
                onClick={() => handleSelectDiscipline('all')}
              >
                All (100)
              </button>
              {DISCIPLINES.map((disc) => (
                <button
                  key={disc.id}
                  type="button"
                  className={`wt-scope-pill ${selectedDiscipline === disc.id ? 'active' : ''}`}
                  onClick={() => handleSelectDiscipline(disc.id)}
                >
                  {disc.shortName} ({completedByDiscipline[disc.id] ?? 0}/10)
                </button>
              ))}
            </div>

            <div className="wt-step-info">
              <span>
                Step {currentIdx >= 0 ? currentIdx + 1 : 1} of {walkthroughPrompts.length}
              </span>
              <span>·</span>
              <span>{walkthroughPct}%</span>
            </div>
          </div>

          <div className="wt-track" aria-hidden="true">
            <div
              className="wt-track-fill"
              style={{ width: `${walkthroughPct}%`, background: activeAccent }}
            />
          </div>

          <div className="wt-scroll" ref={walkthroughScrollRef}>
            <PromptWorkbench
              prompt={activePrompt}
              theme={theme}
              slotValues={slotMap[activePrompt.id] ?? {}}
              optionalContext={contextMap[activePrompt.id] ?? ''}
              onSlotChange={(key, value) => handleSlotChange(activePrompt.id, key, value)}
              onApplyPresets={handleApplyPresets}
              onClearSlots={handleClearSlots}
              onOptionalContextChange={(value) =>
                setContextMap((prev) => ({ ...prev, [activePrompt.id]: value }))
              }
              isCompleted={completedSet.has(activePrompt.id)}
              onToggleComplete={() => handleToggleComplete(activePrompt.id)}
              onCopy={handleCopy}
              showInlineNav={false}
            />
          </div>

          <footer className="wt-footer">
            <button
              type="button"
              className="wt-nav-btn"
              onClick={goPrev}
              disabled={!canPrev}
            >
              <ChevronLeft size={16} />
              Previous
            </button>

            <div className="wt-shortcuts" aria-label="Keyboard shortcuts">
              <span>
                <kbd>←</kbd> <kbd>→</kbd> step
              </span>
              <span>
                <kbd>M</kbd> mark reviewed
              </span>
              <span>
                <kbd>C</kbd> copy prompt
              </span>
              <span>
                <kbd>W</kbd> explorer
              </span>
            </div>

            <button
              type="button"
              className="wt-nav-btn primary"
              onClick={() => {
                if (!completedSet.has(activePrompt.id)) {
                  handleToggleComplete(activePrompt.id);
                }
                if (canNext) {
                  goNext();
                } else {
                  showToast('Walkthrough complete!');
                }
              }}
            >
              {canNext ? (
                <>
                  Mark &amp; Next
                  <ChevronRight size={16} />
                </>
              ) : (
                <>
                  <Check size={16} />
                  Finish Walkthrough
                </>
              )}
            </button>
          </footer>
        </main>
      )}

      {/* Copy / Action Toast */}
      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <Check size={15} />
          {toast}
        </div>
      )}
    </div>
  );
}
