# Writing the curriculum

The school teaches one person from their own prompts. Every module exists because their data shows a habit worth changing or a tool worth using. Nothing here is a fixed syllabus: the topic areas below are a menu, and the learner's evidence decides what is on the page, in what order, and how deep.

## Evidence first

Before writing anything, know the learner:
- `data/digest.md`: tools, projects, hours, prompt lengths, habit counts with examples, corrections right after an AI reply, longest and newest prompts.
- `data/stats.json`: the same counts as numbers.
- `data/own.jsonl`: every prompt, one JSON object per line (`id, src, project, session, ts, day, len, text, prev`). It can be tens of MB: search it (`grep -i`, `rg -i`, or a short Node filter) for a habit's wording; never load it whole.
  - `ts` is an ISO time in UTC; `day` is the learner's local date (use it for labels). `approx: true` means `day` is the session's last day and the hour is unknown (Cursor and Grok logs keep no time per message); a prompt from a session that ran several days may be older. `ts: null` means no time at all (sessions Codex imported from another tool).
  - `prev` is the end of the AI's reply just before the prompt. Read it before calling a prompt a habit: "try again" or "keep going" right after an error, a usage-limit notice or an interruption is the sensible reply, not a costly habit. Count only the ones that follow a finished AI answer.

For each candidate topic, find 3+ real prompts that show it, and what it cost (a redo round, a correction, a repeated ask, a "try again"). A topic with no evidence in their data does not get a module. A topic with strong evidence gets a rewrite lesson built on their own words.

## Topic areas (the menu)

Pick the 4 to 8 that the evidence supports; name them in the learner's terms.

| Area | Evidence that calls for it | Icon |
| --- | --- | --- |
| Prompting: define done, limits, stop conditions | high `vague`, `broken`, `retry`, `continue`; low `doneMeans`, `limits`, `stop` | `prompting` |
| Context: giving the AI what it needs | corrections like "no, I meant…", missing file/screen names, `picture` low on visual work | `context` |
| Checking AI work | `areYouSure` high, "it's still broken" after "done", no `showMe` | `verify` |
| Working with agents and sub-tasks | long sessions, `multi` high, handoffs between tools | `agents` |
| Cost and usage | many sessions, long pastes (`paste`), usage-limit mentions | `cost` |
| Automation: rules files, commands, repeatable work | the same instruction typed again and again; few slash commands | `auto` |
| Safety: secrets, destructive commands, reviewing before shipping | pasted keys (masked as `[secret]`/`[token]`), deploy or delete requests | `safety` |
| Thinking with AI: plans, tradeoffs, second opinions | big decisions asked in one line, no `/plan` or "options first" | `think` |
| Using AI for the business | `money` high: clients, pricing, selling | `money` |
| Rhythm: sessions, breaks, late nights | high `lateShare`, frustration clusters at night | `rhythm` |

Teach skills that hold across tools. Name a tool's command or feature only when the learner uses that tool, and only what its `--help` or official documentation confirms (when the command is not on this computer, use the docs).

## Order

1. Rank habits by cost: count × rework each causes. Frustration, retries and corrections after a reply are the clearest cost signals.
2. The costliest habit's module comes first; its first lesson is a rewrite lesson with their own quotes.
3. Modules that build on others follow them (define done before checking work).
4. A strength becomes a `strengths` entry, not a lesson.

Size: 2 to 5 lessons per module, 3 to 7 minutes each, 12 to 30 lessons in all. Fewer, sharper lessons beat coverage.

## Lesson quality

- **One habit per lesson.** The `do` step is one action they can take in their next session.
- **Their words, their projects.** Examples come from their prompts and their project names; the `better` rewrite keeps their task and adds what was missing.
- **Concrete cost.** "Four rounds on the same screen" beats "wastes time".
- **Kind and direct.** Name the habit, show the cost, give the fix. No scolding, no praise padding.
- **Plain words.** Any term a newcomer may not know gets a `glossary` entry.
- **Check questions test the habit**, not recall of the text: a realistic choice between prompts or next steps, with a `why` that teaches.
- **Facts only.** Counts come from `stats.json`; tool facts from the tool's docs. When unsure, leave it out.

## Quotes

- Copy prompt text exactly from `own.jsonl`. Shorten with `…` between exact pieces; keep under about 25 words.
- Label each `"<D Mon> · <Tool>"` from the row's `day` and `src`, e.g. `"3 Jan · Codex"`. With `day: null`, the label is the tool alone.
- A paraphrase goes in `ex.q` with `ex.plain: true`, never in `quotes`.
- `scripts/validate.mjs` rejects any quote it cannot find.

## Privacy

The page holds the learner's words, so keep it safe to show a friend:
- No names of people, street addresses, emails, phone numbers, account or order numbers, keys or tokens (the analyzer masks keys and emails; check anyway).
- Client and company names become "a client", "the shop".
- Skip prompts about health, family, money troubles or anything personal; pick another example of the same habit.
- Swearing and insults: cut them out with `…`, or pick another example. The habit (frustration, repeating yourself) can still be named.
- `data/` never leaves the computer: it is not part of the page and is never committed or uploaded.

## Update mode

When the school already exists, read `data/new-since.txt` (prompts since the last update) and change only what the new evidence supports:
- A habit that improved: say so in `updates` with the numbers before and after; move it to `strengths` if it is now solid.
- A fresher, clearer example of a habit a lesson covers: swap it in.
- A new costly habit or a tool they started using: at most 2 new lessons per update, in the right module, with new ids.
- Refresh everything counted from the data: `stats`, `nums`, `ui.statTiles` if set, `tools[].used` (count the command in `own.jsonl`), and any count written into lesson text. Set `updated` to today. Add one `updates` entry at the top (if one already has today's date, extend it).
- Counts can fall as well as rise: a newer kit may filter more machine-written text. Compare habits as shares of all prompts, and say in `updates` when a drop comes from counting rather than from the learner.
- Keep every existing lesson id. Rewrite outdated text in place; never delete a lesson the learner may have completed.
