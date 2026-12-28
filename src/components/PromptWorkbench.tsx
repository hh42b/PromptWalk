import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { DISCIPLINE_MAP, renderPromptText } from '../data';
import type { PromptItem, ThemeMode } from '../types';
import { AnatomyPrompt } from './AnatomyPrompt';

interface PromptWorkbenchProps {
  prompt: PromptItem;
  theme: ThemeMode;
  slotValues: Record<string, string>;
  optionalContext: string;
  onSlotChange: (slotKey: string, value: string) => void;
  onApplyPresets: () => void;
  onClearSlots: () => void;
  onOptionalContextChange: (value: string) => void;
  isCompleted: boolean;
  onToggleComplete: () => void;
  onCopy: (text: string, label: string) => void;
  canPrev?: boolean;
  canNext?: boolean;
  onPrev?: () => void;
  onNext?: () => void;
  showInlineNav?: boolean;
}

const SLOT_SPLIT_REGEX = /(\[[A-Z0-9_]+\])/g;

export function PromptWorkbench({
  prompt,
  theme,
  slotValues,
  optionalContext,
  onSlotChange,
  onApplyPresets,
  onClearSlots,
  onOptionalContextChange,
  isCompleted,
  onToggleComplete,
  onCopy,
  canPrev,
  canNext,
  onPrev,
  onNext,
  showInlineNav = true,
}: PromptWorkbenchProps) {
  const discipline = DISCIPLINE_MAP[prompt.disciplineId];
  const inputRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});
  const [copiedMode, setCopiedMode] = useState<'rendered' | 'template' | null>(null);

  useEffect(() => {
    setCopiedMode(null);
  }, [prompt.id]);

  const renderedText = useMemo(
    () => renderPromptText(prompt, slotValues, optionalContext),
    [prompt, slotValues, optionalContext]
  );

  const filledCount = prompt.slots.filter((s) => slotValues[s.key]?.trim()).length;
  const allFilled = prompt.slots.length === 0 || filledCount === prompt.slots.length;

  const wordCount = useMemo(() => {
    const trimmed = renderedText.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [renderedText]);

  const handleFocusSlot = (slotKey: string) => {
    const el = inputRefs.current[slotKey];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.focus();
    }
  };

  const handleCopyRendered = () => {
    onCopy(renderedText, 'Prompt copied to clipboard');
    setCopiedMode('rendered');
    window.setTimeout(() => setCopiedMode((m) => (m === 'rendered' ? null : m)), 1800);
  };

  const handleCopyTemplate = () => {
    onCopy(prompt.template, 'Raw template copied');
    setCopiedMode('template');
    window.setTimeout(() => setCopiedMode((m) => (m === 'template' ? null : m)), 1800);
  };

  const accent = theme === 'dark' ? discipline.accentDark : discipline.accentLight;
  const accentSoft = theme === 'dark' ? discipline.accentSoftDark : discipline.accentSoftLight;

  const previewParts = useMemo(() => prompt.template.split(SLOT_SPLIT_REGEX), [prompt.template]);

  return (
    <div
      className="workbench-inner"
      style={{
        ['--accent' as string]: accent,
        ['--accent-soft' as string]: accentSoft,
      }}
    >
      {/* Top Meta & Controls */}
      <div className="wb-meta-bar">
        <div className="wb-badges">
          <span className="discipline-badge">
            <span
              className="row-discipline-dot"
              style={{ background: accent }}
              aria-hidden="true"
            />
            {discipline.name}
          </span>
          <span className="index-badge">
            #{String(prompt.globalNumber).padStart(3, '0')} · {prompt.indexInDiscipline}/10
          </span>
        </div>

        <div className="wb-nav-controls">
          <button
            type="button"
            className={`complete-btn ${isCompleted ? 'done' : ''}`}
            onClick={onToggleComplete}
            aria-pressed={isCompleted}
            title="Toggle reviewed status (shortcut: M)"
          >
            <CheckCircle2 size={15} />
            {isCompleted ? 'Reviewed' : 'Mark reviewed'}
          </button>

          {showInlineNav && (
            <>
              <button
                type="button"
                className="nav-step-btn"
                onClick={onPrev}
                disabled={!canPrev}
                aria-label="Previous prompt"
                title="Previous prompt (←)"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                className="nav-step-btn"
                onClick={onNext}
                disabled={!canNext}
                aria-label="Next prompt"
                title="Next prompt (→)"
              >
                <ChevronRight size={16} />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Editorial Heading */}
      <header className="wb-header">
        <h1 className="wb-title">{prompt.title}</h1>
        <p className="wb-pattern">
          Pattern: <strong>{prompt.anatomy.pattern}</strong>
        </p>
      </header>

      {/* Interactive Anatomy Breakdown */}
      <AnatomyPrompt prompt={prompt} onFocusSlot={handleFocusSlot} />

      {/* Live Slot Substitution Workbench */}
      <section className="card" aria-label="Live slot substitution workbench">
        <div className="card-header">
          <span className="card-label">
            <SlidersHorizontal size={14} />
            {prompt.slots.length > 0 ? 'Live Slot Substitution' : 'Optional Context & Preview'}
          </span>

          <div className="slot-controls-header">
            {(prompt.slots.length > 0 || prompt.optionalContextPresets) && (
              <button
                type="button"
                className="ghost-btn"
                onClick={onApplyPresets}
                title="Populate with realistic example inputs"
              >
                <Sparkles size={13} />
                Fill sample
              </button>
            )}
            {(filledCount > 0 || optionalContext.trim().length > 0) && (
              <button
                type="button"
                className="ghost-btn"
                onClick={onClearSlots}
                title="Reset inputs to blank"
              >
                <RotateCcw size={13} />
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="workbench-body">
          {prompt.slots.length > 0 ? (
            prompt.slots.map((slot) => {
              const currentValue = slotValues[slot.key] ?? '';
              return (
                <div key={slot.key} className="slot-editor">
                  <div className="slot-editor-top">
                    <label className="slot-key-label" htmlFor={`slot-${prompt.id}-${slot.key}`}>
                      <span className="slot-key-pill">[{slot.key}]</span>
                      {slot.label}
                    </label>
                    {currentValue.trim() && (
                      <button
                        type="button"
                        className="text-link-btn"
                        onClick={() => onSlotChange(slot.key, '')}
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  <textarea
                    id={`slot-${prompt.id}-${slot.key}`}
                    ref={(el) => {
                      inputRefs.current[slot.key] = el;
                    }}
                    className="slot-input"
                    rows={currentValue.length > 80 ? 3 : 2}
                    placeholder={slot.placeholder}
                    value={currentValue}
                    onChange={(e) => onSlotChange(slot.key, e.target.value)}
                  />

                  <div className="preset-row">
                    <span className="preset-prefix">Try:</span>
                    {slot.presets.map((preset) => {
                      const isSelected = currentValue === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          className={`preset-chip ${isSelected ? 'selected' : ''}`}
                          onClick={() => onSlotChange(slot.key, preset)}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="slot-editor">
              <div className="slot-editor-top">
                <label className="slot-key-label" htmlFor={`ctx-${prompt.id}`}>
                  <span className="slot-key-pill">OPTIONAL</span>
                  Ready-to-run prompt — add optional context below
                </label>
                {optionalContext.trim() && (
                  <button
                    type="button"
                    className="text-link-btn"
                    onClick={() => onOptionalContextChange('')}
                  >
                    Clear
                  </button>
                )}
              </div>
              <textarea
                id={`ctx-${prompt.id}`}
                className="slot-input"
                rows={2}
                placeholder="Optional: append domain, audience, format, or constraint details…"
                value={optionalContext}
                onChange={(e) => onOptionalContextChange(e.target.value)}
              />
              {prompt.optionalContextPresets && (
                <div className="preset-row">
                  <span className="preset-prefix">Try:</span>
                  {prompt.optionalContextPresets.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className={`preset-chip ${optionalContext === preset ? 'selected' : ''}`}
                      onClick={() => onOptionalContextChange(preset)}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Live Copy-Ready Preview */}
          <div className="preview-box">
            <div className="preview-header">
              <div className="preview-stats">
                <span className={`preview-status ${allFilled ? 'ready' : 'incomplete'}`}>
                  {allFilled
                    ? prompt.slots.length === 0
                      ? 'Ready to copy'
                      : 'All slots filled'
                    : `${filledCount}/${prompt.slots.length} slots filled`}
                </span>
                <span>·</span>
                <span>{wordCount} words</span>
                <span>·</span>
                <span>{renderedText.length} chars</span>
              </div>

              <div className="copy-bar">
                <button
                  type="button"
                  className="ghost-btn"
                  onClick={handleCopyTemplate}
                  title="Copy original template with [SLOTS]"
                >
                  {copiedMode === 'template' ? <Check size={13} /> : <Copy size={13} />}
                  {copiedMode === 'template' ? 'Copied' : 'Template'}
                </button>
                <button
                  type="button"
                  className={`primary-copy-btn ${copiedMode === 'rendered' ? 'copied' : ''}`}
                  onClick={handleCopyRendered}
                  title="Copy rendered prompt (shortcut: C)"
                >
                  {copiedMode === 'rendered' ? <Check size={14} /> : <Copy size={14} />}
                  {copiedMode === 'rendered' ? 'Copied!' : 'Copy Prompt'}
                </button>
              </div>
            </div>

            <p className="preview-text" aria-live="polite">
              {previewParts.map((part, idx) => {
                if (/^\[[A-Z0-9_]+\]$/.test(part)) {
                  const key = part.slice(1, -1);
                  const val = slotValues[key]?.trim();
                  if (val) {
                    return (
                      <span key={idx} className="preview-filled">
                        {val}
                      </span>
                    );
                  }
                  return (
                    <span key={idx} className="preview-unfilled">
                      {part}
                    </span>
                  );
                }
                return <span key={idx}>{part}</span>;
              })}
              {optionalContext.trim() && (
                <span className="preview-context-sep">{optionalContext.trim()}</span>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* Weak vs Strong Editorial Comparison */}
      <section className="comparison-grid" aria-label="Prompt comparison">
        <div className="compare-box weak">
          <span className="compare-label">Weak alternative</span>
          <p className="compare-quote">“{prompt.anatomy.weakAlternative}”</p>
        </div>
        <div className="compare-box strong">
          <span className="compare-label">Why this structure works</span>
          <p className="compare-why">{prompt.anatomy.whyItWorks}</p>
        </div>
      </section>
    </div>
  );
}
