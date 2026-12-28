# PromptWalk

An interactive **Ten-Discipline Prompt Walkthrough** featuring 100 structured prompt templates across software engineering, reasoning, SQL & data, writing, learning, product, marketing & SEO, research, creative worldbuilding, and operations.

**Live demo:** [https://hh42b.github.io/PromptWalk/](https://hh42b.github.io/PromptWalk/)

## Features

- **100 annotated prompts across 10 disciplines** — 10 templates each with pattern name, expected deliverable, guardrail rationale, and a weak-vs-strong comparison.
- **Interactive prompt anatomy** — toggleable color-coded highlights for **Action**, **`[SLOTS]`**, and **Constraint Guardrail** directly inside each prompt.
- **Live `[SLOT]` substitution workbench** — type your own values or pick from 3 realistic sample presets per slot (plus optional context presets for slot-free prompts), inspect word/character counts, and copy the rendered prompt or raw template in one click.
- **Explorer & Guided Walkthrough modes** — switch between a 3-pane searchable Explorer and a distraction-free step-by-step Walkthrough scoped to all 100 prompts or a single discipline, with `localStorage` progress tracking.
- **Editorial notebook studio UI** — warm-paper light mode, dark mode toggle, discipline accents, and responsive mobile drawer.

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `←` / `→` or `J` / `K` | Previous / Next prompt |
| `M` | Mark current prompt reviewed |
| `C` | Copy rendered prompt |
| `/` | Focus search |
| `W` | Toggle Explorer / Walkthrough |

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## License

MIT
