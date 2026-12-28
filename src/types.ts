export type DisciplineId =
  | 'coding'
  | 'reasoning'
  | 'data'
  | 'writing'
  | 'learning'
  | 'product'
  | 'marketing'
  | 'research'
  | 'creative'
  | 'operations';

export interface Discipline {
  id: DisciplineId;
  index: number;
  name: string;
  shortName: string;
  tagline: string;
  accentLight: string;
  accentDark: string;
  accentSoftLight: string;
  accentSoftDark: string;
}

export interface SlotSpec {
  key: string;
  label: string;
  placeholder: string;
  presets: [string, string, string];
}

export interface PromptAnatomy {
  actionPhrase: string;
  pattern: string;
  deliverable: string;
  guardrailPhrase: string;
  guardrailNote: string;
  whyItWorks: string;
  weakAlternative: string;
}

export interface PromptSeed {
  id: string;
  disciplineId: DisciplineId;
  indexInDiscipline: number;
  title: string;
  template: string;
  anatomy: PromptAnatomy;
  slots: SlotSpec[];
  optionalContextPresets?: [string, string, string];
}

export interface PromptItem extends PromptSeed {
  globalNumber: number;
}

export type AnatomyKind = 'text' | 'action' | 'slot' | 'guardrail';

export interface AnnotatedToken {
  kind: AnatomyKind;
  text: string;
  slotKey?: string;
}

export type ViewMode = 'explorer' | 'walkthrough';
export type ThemeMode = 'light' | 'dark';
