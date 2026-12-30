# content.js format

`<out>/site/content.js` sets one global, `window.SCHOOL`. The page (`template/index.html`) renders everything from it. `scripts/validate.mjs` enforces the required parts; run it after every edit. A complete small example: `template/sample-content.js`.

Text is plain unless noted. Lesson `idea` text supports a small markdown: blank line = new paragraph, lines starting `- ` = bullets, `**bold**`, and `<code>…</code>`. Tool `how` is raw HTML (use `<code>` for commands).

## Top level

| Key | Required | Shape |
| --- | --- | --- |
| `updated` | yes | Date text, `"15 Dec 2026"` style |
| `stats` | yes | From `data/stats.json`: `{ prompts, sessions, median, short, lateShare }` (numbers; `lateShare` is text like `"9%"`) |
| `modules` | yes | List of modules, at least one (below) |
| `quiz`, `tools`, `templates`, `weeks`, `nums`, `strengths`, `glossary`, `updates` | yes | Lists; each may be empty `[]` |
| `ui` | no | Page wording overrides (below) |
| `alert` | no | `{ id, title, text }`: a banner on Home until the learner taps Done. Change `id` to show a new one |
| `vague` | no | `[[word, what to say instead], ...]` for the prompt checker; the page has a sensible default list |

## Modules and lessons

Module: `{ id, icon, t, blurb, lessons: [...] }`
- `id`: lowercase letters, digits, hyphens; unique.
- `icon`: one of `prompting context verify agents cost auto safety think money star rhythm quiz builder checker templates features numbers plan glossary cap cloud device eye warn`. Missing or unknown falls back to a book.
- `t`: title. `blurb`: one line on what the module changes.

Every lesson: `{ id, t, min, short, ... }`
- `id`: lowercase letters, digits, hyphens; unique across the whole school. **Progress is stored by lesson id: never rename or reuse an id once published.**
- `min`: minutes, 3 to 7 (validator warns above 8; split longer lessons).
- `short`: one line shown in lists.

Two kinds:

**Rewrite lesson** (`kind: "rewrite"`): shows the learner's own weak prompts, then a better version.
`principle` (why it matters), `quotes: [["exact prompt text", "3 Jan · Codex"], ...]`, `cost` (what it cost them, concretely), `better` (the rewritten prompt), `win` (the one habit to take away), `task` (a weak prompt for the learner to rewrite themselves).

**Standard lesson** (no `kind`):
`idea` (the teaching, markdown as above), `do: { text, prompt? }` (one action to take next session; `prompt` is copyable), `check: [{ q, o: [2–4 options], a: index of correct option, why }]` (at least one), optional `ex: { q, w, note }` (a real example: `q` the prompt, `w` "date · tool", `note` what happened). Set `ex.plain: true` when `q` is a paraphrase rather than a quote.

## Quotes are checked

Every `quotes[i][0]` and every `ex.q` (unless `ex.plain`) must appear in `data/own.jsonl`, ignoring case, spacing and quote marks. Shorten with `…` between exact pieces; the pieces longer than 3 characters must appear in order in one prompt. The validator fails on anything else.

## Other lists

- `quiz`: `[{ a, b, good: "a"|"b", why, l? }]`: two prompts, pick the better. `l` links to a lesson id (must exist).
- `tools`: `[{ n, used, when, how, tr }]`: a feature or command. `used` is text: how many times they typed it (`"0"` gets a muted badge). `how` is HTML. `tr` is a concrete thing to try.
- `templates`: `[[title, text], ...]`: copyable prompt templates with `<placeholders>`.
- `weeks`: `[[label, title, [task, task, ...]], ...]`: a practice plan the learner ticks off.
- `nums`: `[[label, count, cls], ...]`: bars on the numbers page. `cls` `"y"` marks a good habit, `""` a costly one. Counts come from `stats.json`.
- `strengths`: `[[habit, evidence], ...]`: what they already do well.
- `glossary`: `[[term, plain definition], ...]`: every term a lesson uses that a newcomer might not know.
- `updates`: `[{ date, title, items: [...] }]`: newest first. Add one at the top on every update.

## `ui` overrides (all optional)

| Key | What |
| --- | --- |
| `title` | School name in the browser tab and the sidebar (up to 60 characters); unset shows "Working with AI" |
| `headline` | Home page heading |
| `startHint` | One line under it: where to start and why |
| `note` | `{ title, text }` shown on the Home page above "Keeping this current" |
| `anatomy` | 5 lines showing a well-built prompt (what/why, done means, don't touch, show me, stop when) |
| `builder` | `{ what, done, dont }`: prefilled example for the prompt builder |
| `tryChips` | Weak prompts offered in the prompt checker, ideally the learner's own vague words |
| `updateHint` | How to refresh the school |
| `numbersTitle`, `numbersLede`, `numbersNote` | Numbers page wording |
| `featuresNote` | Note on the tools page |
| `statTiles` | `[[value, label], ...]` replacing the default four stat tiles |

Prefer the learner's own project and words in `anatomy`, `builder` and `tryChips`; with no data they fall back to generic examples.
