# Docs site build spec

The public documentation for concept-forge, built with Astro Starlight and served by GitHub Pages at `https://obelaiquality.github.io/concept-forge/`. Every writer of a page reads this file first.

## Audience and job

Readers are game developers, technical artists and engineers who look at the repo from a portfolio link. In about five minutes they must understand what the tool does, see the art, and trust the numbers. A second group wants to run it: they need exact commands and exact formats.

## Voice

- Plain, short sentences. Active voice. Say what a thing does, then how.
- One term for one idea, the same term as the code: `concept.json`, page, scene, gate, critic, round, track (cartoon, realism), pack.
- No marketing words: robust, seamless, powerful, cutting-edge, revolutionary, effortless, leverage, unlock, supercharge, delve, comprehensive, magic, game-changing.
- No emoji. No exclamation marks. No "In this guide we will". No closing summary that repeats the page.
- Second person for instructions ("Run `check.mjs`"). Third person for the tool ("The solver searches...").
- British spelling to match the repo (colour, licence as a noun, behaviour).

## Claims policy (strict)

1. Every fact, number, flag, file name and rule must come from a file in this repo. Read the source before you write the claim. When code and README disagree, the code wins; say nothing you cannot check.
2. Numbers: use the measured ones (README "Results" table, `examples/saltline/EVIDENCE.md`, `critique.jsonl` reports). Never round a failing result up. Saltline: 0 of 8 pages pass; mean 3.05 to 3.43; 13 of 13 gates.
3. The realism results are a failure to reach the bar, and the docs say so plainly. That honesty is the point of the project.
4. Do not promise what is not there: no npm package, no installer, no `sandbox/` folder (it is git-ignored), no CI.
5. Never name a company, a studio, an employer or a person, other than the drawing-mcp author as credited in `vendor/drawing-mcp/LICENSE` (gogoymh). No e-mail addresses. No absolute paths such as `/Users/...`.
6. Do not write "built with Claude" or similar credits. It is fine, and needed, to say that the skill is a Claude Code skill.
7. Do not name or describe the author's private local skills that appear in `research/01-existing-skills.md`.

## Format

- Files are Markdown (`.md`) or MDX (`.mdx`) in `src/content/docs/<section>/`. Frontmatter: `title` and a one-sentence `description` (under 160 characters). No H1 in the body: Starlight renders the title.
- Start each page with 1 to 3 sentences that say what the page is for. Then H2 sections. Use H3 only inside long H2 sections.
- Code blocks: a language tag (`bash`, `json`, `js`, `text`) and, where it helps, a `title="..."`. Commands run from the repo root unless the block says otherwise.
- Tables for flags, fields, gates and criteria. Keep cells short.
- Asides (`:::note`, `:::tip`, `:::caution`) at most twice per page, for real warnings only.
- Internal links are absolute, with the base path and a trailing slash: `[Image gates](/concept-forge/reference/image-gates/)`. Links to repo files go to GitHub: `https://github.com/obelaiquality/concept-forge/blob/main/<path>`.
- Length: as long as the content needs, no padding. Reference pages may be long; start pages should be short.
- Images: use the components below in `.mdx` pages. Do not hand-write `<img>` tags with paths.

## Components (MDX only)

Import paths are relative to the page, for example `../../../components/PanelViewer.astro` from `src/content/docs/examples/x.mdx`.

| Component | Props | Shows |
|---|---|---|
| `ConceptHeader` | `id` | logline, track and tone tags, palette, facts |
| `PanelViewer` | `id`, `title?` | storyboard panels one by one, with buttons, thumbnails, keys and swipe |
| `PageGallery` | `id`, `kinds?` (`Storyboard`, `Character`, `Set`, `Story`, `Level`), `columns?` (1 or 2) | composed pages, linked to the full PNG |
| `CritiqueChart` | `id` | blind-critic scores per page, first to latest round |
| `ConceptCards` | none | one card per example |
| `ResultsTable` | none | gates and critic passes per example |
| `Figures` | none | headline counts |

Starlight built-ins: `Aside`, `Card`, `CardGrid`, `LinkCard`, `Steps`, `Tabs`, `TabItem`, `FileTree`, `Badge` from `@astrojs/starlight/components`.

## File ownership

| Owner | Files |
|---|---|
| orchestrator | `astro.config.mjs`, `src/components/*`, `src/lib/*`, `src/styles/*`, `scripts/*`, `src/content/docs/index.mdx`, `src/content/docs/examples/*` |
| writer A | `src/content/docs/start/*.md`, `src/content/docs/guides/write-a-concept.md`, `src/content/docs/guides/drawing-scripts.md` |
| writer B | `src/content/docs/reference/*.md` |
| writer C | `src/content/docs/guides/review-loop.md`, `src/content/docs/guides/realism-track.md`, `src/content/docs/about/*.md` |

Writers edit only their own files. Writers do not run `npm run build`, `npm run sync` or `npm run dev` (the orchestrator builds once, after all pages are in). Writers do not commit.

## Done means

- Each owned page replaces its placeholder, follows this spec, and every claim traces to a file you read.
- You return a list of the pages, and for each page the source files you used and any claim you could not verify (left out).
