import type { AnnotatedToken, PromptItem } from '../types';
import { PROMPTS_PART_1 } from './promptsPart1';
import { PROMPTS_PART_2 } from './promptsPart2';

export { DISCIPLINES, DISCIPLINE_MAP } from './disciplines';

export const PROMPTS: PromptItem[] = [...PROMPTS_PART_1, ...PROMPTS_PART_2].map(
  (seed, idx) => ({
    ...seed,
    globalNumber: idx + 1,
  })
);

export const PROMPT_MAP = Object.fromEntries(
  PROMPTS.map((p) => [p.id, p])
) as Record<string, PromptItem>;

const SLOT_REGEX = /\[([A-Z0-9_]+)\]/g;

/**
 * Splits a prompt template into annotated anatomy tokens:
 * action phrase, live [SLOT] markers, constraint guardrail phrase, and plain text.
 */
export function annotateTemplate(prompt: PromptItem): AnnotatedToken[] {
  const { template, anatomy } = prompt;
  const tokens: AnnotatedToken[] = [];

  // Identify character ranges for action and guardrail (first non-overlapping match)
  const ranges: Array<{ start: number; end: number; kind: 'action' | 'guardrail' }> = [];

  if (anatomy.actionPhrase) {
    const idx = template.indexOf(anatomy.actionPhrase);
    if (idx === 0) {
      ranges.push({ start: 0, end: anatomy.actionPhrase.length, kind: 'action' });
    }
  }

  // Guardrail phrase may contain "..." indicating split highlights; match each part
  if (anatomy.guardrailPhrase) {
    const parts = anatomy.guardrailPhrase
      .split('...')
      .map((s) => s.trim())
      .filter(Boolean);
    let searchFrom = ranges.length > 0 ? ranges[0].end : 0;
    for (const part of parts) {
      const idx = template.indexOf(part, searchFrom);
      if (idx !== -1) {
        ranges.push({ start: idx, end: idx + part.length, kind: 'guardrail' });
        searchFrom = idx + part.length;
      }
    }
  }

  // First pass: split by slots, while tagging slices with action / guardrail
  let cursor = 0;
  const pushSlice = (start: number, end: number) => {
    if (end <= start) return;
    let pos = start;
    for (const r of ranges) {
      if (r.end <= pos || r.start >= end) continue;
      if (r.start > pos) {
        tokens.push({ kind: 'text', text: template.slice(pos, r.start) });
      }
      const hiStart = Math.max(pos, r.start);
      const hiEnd = Math.min(end, r.end);
      if (hiEnd > hiStart) {
        tokens.push({ kind: r.kind, text: template.slice(hiStart, hiEnd) });
      }
      pos = hiEnd;
    }
    if (pos < end) {
      tokens.push({ kind: 'text', text: template.slice(pos, end) });
    }
  };

  let match: RegExpExecArray | null;
  SLOT_REGEX.lastIndex = 0;
  while ((match = SLOT_REGEX.exec(template)) !== null) {
    pushSlice(cursor, match.index);
    tokens.push({
      kind: 'slot',
      text: match[0],
      slotKey: match[1],
    });
    cursor = match.index + match[0].length;
  }
  pushSlice(cursor, template.length);

  return tokens;
}

/**
 * Renders the final copy-ready prompt with live slot substitutions and optional context.
 */
export function renderPromptText(
  prompt: PromptItem,
  slotValues: Record<string, string>,
  optionalContext?: string
): string {
  const filled = prompt.template.replace(SLOT_REGEX, (raw, key: string) => {
    const value = slotValues[key]?.trim();
    return value ? value : raw;
  });

  const extra = optionalContext?.trim();
  if (extra) {
    return `${filled}\n\n${extra}`;
  }
  return filled;
}
