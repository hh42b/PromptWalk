import { useMemo, useState } from 'react';
import { Layers } from 'lucide-react';
import { annotateTemplate } from '../data';
import type { PromptItem } from '../types';

type LayerFilter = 'all' | 'action' | 'slot' | 'guardrail';

interface AnatomyPromptProps {
  prompt: PromptItem;
  onFocusSlot?: (slotKey: string) => void;
}

export function AnatomyPrompt({ prompt, onFocusSlot }: AnatomyPromptProps) {
  const [layer, setLayer] = useState<LayerFilter>('all');

  const tokens = useMemo(() => annotateTemplate(prompt), [prompt]);

  const toggleLayer = (target: Exclude<LayerFilter, 'all'>) => {
    setLayer((prev) => (prev === target ? 'all' : target));
  };

  return (
    <section className="card" aria-label="Prompt anatomy breakdown">
      <div className="card-header">
        <span className="card-label">
          <Layers size={14} />
          Prompt Anatomy
        </span>

        <div className="legend-group" role="group" aria-label="Highlight layer filter">
          <button
            type="button"
            className={`legend-chip action ${layer === 'all' || layer === 'action' ? 'active' : 'dimmed'}`}
            onClick={() => toggleLayer('action')}
            title="Toggle Action Verb highlight"
          >
            <span className="swatch" />
            Action
          </button>
          <button
            type="button"
            className={`legend-chip slot ${layer === 'all' || layer === 'slot' ? 'active' : 'dimmed'}`}
            onClick={() => toggleLayer('slot')}
            title="Toggle Live Slot highlight"
          >
            <span className="swatch" />
            Slots ({prompt.slots.length})
          </button>
          <button
            type="button"
            className={`legend-chip guardrail ${layer === 'all' || layer === 'guardrail' ? 'active' : 'dimmed'}`}
            onClick={() => toggleLayer('guardrail')}
            title="Toggle Constraint Guardrail highlight"
          >
            <span className="swatch" />
            Guardrail
          </button>
        </div>
      </div>

      <div className="anatomy-body">
        <p className="annotated-sentence">
          {tokens.map((tok, i) => {
            if (tok.kind === 'text') {
              return <span key={i}>{tok.text}</span>;
            }
            const dimmed = layer !== 'all' && layer !== tok.kind;
            if (tok.kind === 'action') {
              return (
                <span
                  key={i}
                  className={`tok-action ${dimmed ? 'tok-muted' : ''}`}
                  title={`Action verb: ${tok.text}`}
                >
                  {tok.text}
                </span>
              );
            }
            if (tok.kind === 'slot') {
              return (
                <button
                  key={i}
                  type="button"
                  className={`tok-slot ${dimmed ? 'tok-muted' : ''}`}
                  onClick={() => tok.slotKey && onFocusSlot?.(tok.slotKey)}
                  title={`Click to edit ${tok.text}`}
                >
                  {tok.text}
                </button>
              );
            }
            return (
              <span
                key={i}
                className={`tok-guardrail ${dimmed ? 'tok-muted' : ''}`}
                title="Constraint guardrail"
              >
                {tok.text}
              </span>
            );
          })}
        </p>
      </div>

      <div className="anatomy-grid">
        <div className="anatomy-cell">
          <span className="anatomy-cell-tag action">Action &amp; Pattern</span>
          <p className="anatomy-cell-text">
            <strong>{prompt.anatomy.actionPhrase}</strong> — {prompt.anatomy.pattern}
          </p>
        </div>
        <div className="anatomy-cell">
          <span className="anatomy-cell-tag slot">Expected Deliverable</span>
          <p className="anatomy-cell-text">{prompt.anatomy.deliverable}</p>
        </div>
        <div className="anatomy-cell">
          <span className="anatomy-cell-tag guardrail">Constraint Guardrail</span>
          <p className="anatomy-cell-text">{prompt.anatomy.guardrailNote}</p>
        </div>
      </div>
    </section>
  );
}
