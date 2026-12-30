---
name: ai-school
description: Build or update a personal AI school, a private web page of lessons written from the user's own prompts in Claude Code, Codex, Cursor and Grok. Use when the user asks to build, make or start their AI school, or to update or refresh it.
---

# AI school

The school is one local web page that teaches this user to work better with AI, using their own prompts as the examples. You write every lesson from their data; nothing is a fixed course.

Paths: `<kit>` is the folder holding this file. `<out>` is where the school lives: `~/ai-school` unless the user names another folder. Run scripts with Node 18+ from any folder; pass `--out <out>` to each.

Privacy holds throughout: `<out>/data/` holds the user's raw prompts and stays on this computer. Read it, quote from it, never upload, commit or paste it anywhere else.

**Check Node first.** Run `node --version`. Version 18 or newer: continue. Missing or older: stop and tell the user the kit needs Node 18 or newer, with the install for their system:

- Windows: `winget install --id OpenJS.NodeJS.LTS --exact`, or the LTS installer from https://nodejs.org if `winget` is missing.
- macOS: `brew install node`, or the LTS installer from https://nodejs.org.
- Linux: the LTS from https://nodejs.org or its package-manager page; distribution packages are often older than 18.

Offer to run the command, and run it only after they say yes; never install without their yes. A new install often is not on this shell's PATH yet: if `node --version` still fails after it, ask them to open a new terminal or session and say "build my AI school" again.

Pick the branch: `<out>/site/content.js` exists → **Update**. Otherwise → **Build**.

## Build

1. **Collect.** `node <kit>/scripts/analyze.mjs --out <out>`. Add `--tools codex` (comma list of `claude,codex,cursor,grok`) only if the user limits it. Done when it prints a JSON summary with `prompts` above 0. Exit 2 means no sessions were found: tell the user which tools were searched and stop. If `skippedCompressed` is above 0, tell the user those sessions need Node 22.15+ or the `zstd` command, then continue.
2. **Study.** Read `<out>/data/digest.md` in full and `<out>/data/stats.json`. Read [`references/curriculum.md`](references/curriculum.md). Then search `<out>/data/own.jsonl` (grep or a short Node filter; it can be tens of MB, never load it whole) for each habit worth teaching. Read each candidate's `prev` (the AI reply before it) before counting it as a habit. Done when you have a ranked list of 4 to 8 modules, each backed by at least 3 real prompts and a concrete cost.
3. **Write.** Read [`references/content-format.md`](references/content-format.md) and `<kit>/template/sample-content.js`. Write `<out>/site/content.js` (create `site/`). Fill every list: `quiz` 8 to 12 items from their own weak prompts, `tools` for features of the tools they actually use, `templates`, a 3 to 4 week `weeks` plan, `nums` from `stats.json`, `strengths`, `glossary` for every term a lesson uses, and one `updates` entry. Set `ui.title`, `ui.headline`, `ui.startHint`, `ui.tryChips` and `ui.builder` from their own work. Done when every module from step 2 is written.
4. **Validate.** `node <kit>/scripts/validate.mjs --out <out>`. Fix every `FAIL` and re-run until it exits 0; read each `WARN` and fix it unless it is deliberate. A failed quote means it is not their exact words: copy it exactly from `own.jsonl` or mark the example `ex.plain: true`.
5. **Build.** `node <kit>/scripts/build.mjs --out <out> --open`. It copies the page next to `content.js`, records today in `<out>/school.json`, and opens it.
6. **Report** in a few lines: prompts analyzed, the modules in order with the one-line reason each is there, the lesson to start with, the `open` link the build printed, and that saying "update my AI school" in a week or two adds lessons from new sessions while keeping their progress.

## Update

1. **Collect.** Read `lastUpdate` and `tools` from `<out>/school.json` (no `lastUpdate`: use the `updated` date in `content.js`, rewritten as `YYYY-MM-DD`). `node <kit>/scripts/analyze.mjs --out <out> --tools <tools> --since <lastUpdate>`. `--since` is a local date and includes that day, so a few prompts may already be in the school. Prompts whose logs the tool has since deleted are kept from the last run (`keptFromBefore`). `newPrompts` 0: tell the user there is nothing new since that date and stop.
2. **Study.** Read `<out>/data/new-since.txt` (newest 300 prompts if it is long), the new `stats.json`, the current `content.js`, and the "Update mode" section of [`references/curriculum.md`](references/curriculum.md).
3. **Edit** `content.js` in place, following "Update mode" in `curriculum.md`: refresh every count, add improvements and fresher examples, at most 2 new lessons, one `updates` entry at the top. Every existing lesson id stays exactly as it is: the learner's progress is stored by id.
4. **Validate** and **Build** as in Build steps 4 and 5.
5. **Report**: what changed, any habit that improved (with before and after counts), and one lesson to do this week.

## Testing the page

`node <kit>/scripts/build.mjs --out <some empty folder> --sample` builds the page with invented sample content. It refuses to overwrite an existing `content.js` unless given `--force`; keep sample builds out of the real `<out>`.
