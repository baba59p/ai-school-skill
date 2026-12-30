#!/usr/bin/env node
// AI school: check <out>/site/content.js before building or publishing.
// Usage: node scripts/validate.mjs [--out ~/ai-school] [--file path/to/content.js]
// Fails (exit 1) on: bad structure, duplicate ids, broken quiz links, wrong answer indexes,
// quotes that are not really in your prompts, and anything that looks like a secret or an email.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import vm from 'node:vm';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const H = os.homedir();
const OUT = path.resolve(arg('out', path.join(H, 'ai-school')).replace(/^~(?=$|[\\/])/, H));
const FILE = arg('file', path.join(OUT, 'site', 'content.js'));
const src = fs.readFileSync(FILE, 'utf8');
const errors = [], warns = [];
const ctx = { window: {} }; try { vm.runInNewContext(src, ctx, { timeout: 2000 }); } catch (e) { console.error('content.js does not run: ' + e.message); process.exit(1); }
const D = ctx.window.SCHOOL; if (!D) { console.error('content.js must set window.SCHOOL'); process.exit(1); }
const need = (cond, msg) => { if (!cond) errors.push(msg); };
const str = (v) => typeof v === 'string' && v.trim().length > 0;
need(str(D.updated), 'updated: missing date text');
need(D.stats && Number.isFinite(D.stats.prompts), 'stats.prompts: missing number');
need(Array.isArray(D.modules) && D.modules.length > 0, 'modules: need at least one');
const ids = new Set(), mids = new Set(); let lessons = 0;
for (const m of D.modules || []) {
  need(str(m.id) && /^[a-z0-9-]+$/.test(m.id), `module id "${m.id}": use lowercase letters, digits, hyphens`);
  need(!mids.has(m.id), `module id "${m.id}" used twice`); mids.add(m.id);
  need(str(m.t) && str(m.blurb), `module ${m.id}: needs t and blurb`);
  need(Array.isArray(m.lessons) && m.lessons.length > 0, `module ${m.id}: no lessons`);
  for (const l of m.lessons || []) {
    lessons++; const at = `lesson ${l.id}`;
    need(str(l.id) && /^[a-z0-9-]+$/.test(l.id), `${at}: id must be lowercase letters, digits, hyphens`);
    need(!ids.has(l.id), `${at}: id used twice`); ids.add(l.id);
    need(str(l.t) && str(l.short) && Number.isFinite(l.min), `${at}: needs t, short and min`);
    if (l.min > 8) warns.push(`${at}: ${l.min} minutes; split lessons longer than 7`);
    if (l.kind === 'rewrite') {
      for (const k of ['principle', 'cost', 'better', 'win', 'task']) need(str(l[k]), `${at}: rewrite lesson needs ${k}`);
      need(Array.isArray(l.quotes) && l.quotes.length > 0 && l.quotes.every((q) => Array.isArray(q) && str(q[0]) && str(q[1])), `${at}: quotes must be [[text, "date · tool"], ...]`);
    } else {
      need(str(l.idea), `${at}: needs idea`);
      need(l.do && str(l.do.text), `${at}: needs do.text`);
      need(Array.isArray(l.check) && l.check.length > 0, `${at}: needs at least one check question`);
      for (const c of l.check || []) need(str(c.q) && Array.isArray(c.o) && c.o.length >= 2 && c.o.length <= 4 && Number.isInteger(c.a) && c.a >= 0 && c.a < c.o.length && str(c.why), `${at}: check "${c.q}" needs q, 2–4 options, a valid answer index a, and why`);
      if (l.ex) need(str(l.ex.q) && str(l.ex.w) && str(l.ex.note), `${at}: ex needs q, w and note`);
    }
  }
}
for (const [i, q] of (D.quiz || []).entries()) need(str(q.a) && str(q.b) && (q.good === 'a' || q.good === 'b') && str(q.why), `quiz ${i + 1}: needs a, b, good ("a" or "b") and why`);
for (const [i, q] of (D.quiz || []).entries()) if (q.l) need(ids.has(q.l), `quiz ${i + 1}: links to missing lesson "${q.l}"`);
for (const k of ['quiz', 'tools', 'templates', 'weeks', 'nums', 'strengths', 'glossary', 'updates']) need(Array.isArray(D[k]), `${k}: must be a list (can be empty)`);
// Quotes must be real: the pieces between … have to appear, in order, in one prompt in own.jsonl
// (ignoring case, spacing and quote marks).
const own = path.join(OUT, 'data', 'own.jsonl');
const norm = (s) => String(s).toLowerCase().replace(/[“”"‘’'`]/g, '').replace(/\s+/g, ' ').trim();
const quotes = [];
for (const m of D.modules || []) for (const l of m.lessons || []) {
  for (const q of l.quotes || []) quotes.push([l.id, q[0]]);
  if (l.ex && !l.ex.plain) quotes.push([l.id, l.ex.q]);
}
if (fs.existsSync(own)) {
  const corpus = fs.readFileSync(own, 'utf8').split('\n').map((x) => { try { return norm(JSON.parse(x).text); } catch { return ''; } });
  const inOrder = (t, parts) => { let at = 0; return parts.every((p) => { const i = t.indexOf(p, at); at = i + p.length; return i >= 0; }); };
  for (const [id, q] of quotes) {
    const all = String(q).split(/\[?(?:…|\.{3})\]?|\[cut\]/).map(norm).filter(Boolean); const long = all.filter((p) => p.length > 3); const parts = long.length ? long : all;
    if (!parts.length || !corpus.some((t) => inOrder(t, parts))) errors.push(`lesson ${id}: quote not found in your prompts: "${String(q).slice(0, 80)}" (quote exactly, or set ex.plain: true for a paraphrase)`);
  }
} else warns.push(`No ${own}: quotes were not checked against your prompts`);
// Privacy: nothing secret in the page.
const SECRET = [[/\b(?:(?:sk|pk|rk|gsk|glpat|gh[oprsu]|github_pat|xox[a-z]|GOCSPX)[-_][A-Za-z0-9_\-.]{12,}|(?:hf|npm)_[A-Za-z0-9]{20,}|(?:AKIA|AIza|eyJ|AQ\.)[A-Za-z0-9_\-.]{12,})/, 'an API key or token'], [/(?<!\d)(?:\+?1[-. ]?)?(?:\(\d{3}\) ?|\d{3}[-. ])\d{3}[-. ]\d{4}(?!\d)/, 'a phone number'], [/[\w.+-]+@[\w-]+\.[a-z]{2,}/i, 'an email address'], [/\b\d{1,5}\s+[A-Z][a-z]+\s+(Street|St|Avenue|Ave|Road|Rd|Drive|Dr|Lane|Ln|Court|Ct|Boulevard|Blvd)\b/, 'a street address'], [/\b(password|passwd)\s*[:=]\s*\S+/i, 'a password']];
for (const [re, what] of SECRET) { const m = src.match(re); if (m) errors.push(`privacy: content.js contains what looks like ${what}: "${m[0].slice(0, 12)}…" Remove or mask it.`); }
console.log(JSON.stringify({ file: FILE, modules: (D.modules || []).length, lessons, quiz: (D.quiz || []).length, quotesChecked: quotes.length, errors: errors.length, warnings: warns.length }));
warns.forEach((w) => console.log('WARN ' + w)); errors.forEach((e) => console.log('FAIL ' + e));
process.exit(errors.length ? 1 : 0);
