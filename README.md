# AI school

A skill for Claude Code and Codex that builds you a personal AI school: one web page of short lessons, quizzes and a practice plan, written from **your own prompts**. It reads the sessions saved on your computer by Claude Code, Codex, Cursor and Grok, finds the habits that cost you the most redo rounds, and teaches the fixes with your own words as the examples. Every school is different; there is no fixed course.

Everything runs on your computer. Your prompts stay in `~/ai-school/data/` and are never uploaded by the kit. The AI tool you run the skill in reads them while writing your lessons, the same way it reads any file you work on.

Claude Code deletes its own session logs after 30 days by default. The kit keeps the prompts it has already read in `~/ai-school/data/own.jsonl`, so your counts and quotes stay right. Delete that file to start over.

## Needs

- Node.js 18 or newer (`node --version`). No other packages. If Node is missing or too old, the skill stops, shows the install command for your system and offers to run it with your OK. Codex sessions saved as `.zst` need Node 22.15+ or the `zstd` command; older ones are skipped with a note.
- Claude Code or Codex, with some past sessions on this computer (Cursor and Grok sessions are read too).
- Git, to install and update.

## Install

Clone into the skills folder of the tool you use (both is fine).

Claude Code (macOS, Linux, Git Bash):

```sh
git clone https://github.com/baba59p/ai-school-skill.git ~/.claude/skills/ai-school
```

Claude Code (Windows PowerShell):

```powershell
git clone https://github.com/baba59p/ai-school-skill.git "$HOME\.claude\skills\ai-school"
```

Codex (macOS, Linux, Git Bash):

```sh
git clone https://github.com/baba59p/ai-school-skill.git ~/.agents/skills/ai-school
```

Codex (Windows PowerShell):

```powershell
git clone https://github.com/baba59p/ai-school-skill.git "$HOME\.agents\skills\ai-school"
```

No git? Download the ZIP instead: https://github.com/baba59p/ai-school-skill/archive/refs/heads/main.zip
Unzip it, rename the folder `ai-school-skill-main` to `ai-school`, and move it into `~/.claude/skills/` (Claude Code) or `~/.agents/skills/` (Codex). Create the `skills` folder if it is not there.

Restart the tool so it sees the new skill.

## Use

- **Build:** say "build my AI school" (in Codex you can also type `$ai-school`). It takes 10 to 30 minutes of AI work. The page opens in your browser when it is done; it lives at `~/ai-school/site/index.html`.
- **Update:** every week or two, say "update my AI school". It reads only your newer sessions, adds lessons and fresher examples, and keeps your progress.
- **Somewhere else:** name a folder, e.g. "build my AI school in ~/Documents/my-school".

Progress (lessons done, quiz score, plan ticks) is saved in your browser on this computer.

## What is inside

| Path | What |
| --- | --- |
| `SKILL.md` | The steps the AI follows |
| `references/curriculum.md` | How lessons are chosen, ordered and written |
| `references/content-format.md` | The format of `content.js`, the file the AI writes |
| `scripts/analyze.mjs` | Collects your prompts, masks keys and emails, counts habits, writes `data/` |
| `scripts/validate.mjs` | Checks the lessons: structure, quiz answers, every quote really yours, nothing that looks secret |
| `scripts/build.mjs` | Puts the page together and opens it |
| `template/` | The page itself and an invented sample school |

Try the page with sample content before building your own:

```sh
node scripts/build.mjs --out ~/ai-school-sample --sample --open
```

## Update the kit

```sh
git -C ~/.claude/skills/ai-school pull
```

(or `~/.agents/skills/ai-school` for Codex). If you installed from the ZIP, download it again and replace the folder. Your school and its data are in `~/ai-school`, outside the kit, so updating the kit never touches them.

## License

Free to use and change, including at work. You may not sell it or offer a product that competes with it. Full terms: [PolyForm Shield 1.0.0](LICENSE.md). Copyright 2026 David Sab.
