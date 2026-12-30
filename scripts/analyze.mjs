#!/usr/bin/env node
// AI school, step 1: collect YOUR OWN prompts from the AI coding tools on this computer
// (Claude Code, Codex, Cursor, Grok) and summarize your habits. Everything stays on this machine.
//
// Usage: node scripts/analyze.mjs [--out ~/ai-school] [--tools claude,codex,cursor,grok] [--since YYYY-MM-DD]
// Writes <out>/data/:
//   own.jsonl     every prompt you typed (secrets masked), one JSON object per line. Prompts from an
//                 earlier run stay even after the tool deletes its log (Claude Code: 30 days by default)
//   stats.json    headline numbers (same keys the page's "Your numbers" view can use)
//   digest.md     a readable summary for the AI to study first: tools, projects, hours, habits with examples
//   new-since.txt prompts on or after --since (for updates)
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import zlib from 'node:zlib'; import { execFileSync } from 'node:child_process';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const H = os.homedir();
const expand = (p) => p.replace(/^~(?=$|[\\/])/, H);
const OUT = path.resolve(expand(arg('out', path.join(H, 'ai-school'))));
const DATA = path.join(OUT, 'data');
const TOOLS = new Set(arg('tools', 'claude,codex,cursor,grok').split(',').map((s) => s.trim().toLowerCase()));
const SINCE = arg('since', null);
if (SINCE !== null && !/^\d{4}-\d{2}-\d{2}$/.test(String(SINCE))) { console.error(`--since needs a date like 2026-12-15, got "${SINCE}".`); process.exit(1); }
const USER = os.userInfo().username;
const CLAUDE = expand(process.env.CLAUDE_CONFIG_DIR || path.join(H, '.claude'));
const CODEX = expand(process.env.CODEX_HOME || path.join(H, '.codex'));

const rows = []; const found = {}; const skipped = [];
const mask = (s) => s
  .replace(/\b(?:(?:sk|pk|rk|gsk|glpat|gh[oprsu]|github_pat|xox[a-z]|GOCSPX)[-_][A-Za-z0-9_\-.]{12,}|(?:hf|npm)_[A-Za-z0-9]{20,}|(?:AKIA|AIza|eyJ|AQ\.)[A-Za-z0-9_\-.]{12,})/g, '[secret]')
  .replace(/\b[A-Za-z0-9+/_-]{40,}={0,2}\b/g, '[token]')
  .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]')
  .replace(/\b(password|passwd|passcode|pwd)(\s*[:=]\s*)\S+/gi, '$1$2[password]')
  .replace(/(?<!\d)(?:\+?1[-. ]?)?(?:\(\d{3}\) ?|\d{3}[-. ])\d{3}[-. ]\d{4}(?!\d)/g, '[phone]');
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const projName = (s) => String(s || '').replace(new RegExp('^.*?' + reEsc(USER) + '[-\\\\/]?', 'i'), '').replace(/^Documents[-\\/]/i, '') || 'home';
function clean(t) {
  return String(t)
    .replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, '')
    .replace(/<pasted_content[^>]*>[\s\S]*?<\/pasted_content[^>]*>/g, ' [PASTE] ')
    .replace(/<timestamp>[\s\S]*?<\/timestamp>/g, '')
    .replace(/<\/?(user_query|command-[a-z]+|local-command-[a-z]+)>/g, '')
    .trim();
}
// Messages the tools insert on your behalf, not things you typed.
const NOISE = /^(\s*<[a-z][a-z_-]*[\s>\[/]|Background \(from the session|I hit my usage limit while you were working|\[external_agent|\s*<(environment_context|user_instructions|permissions instructions|side-sessions-event|ci-monitor-event|task-notification|local-command|command-name|scheduled|bash-|turn_aborted|subagent)|# AGENTS\.md instructions|Caveat: The messages below|This session is being continued|\[Request interrupted|<<autonomous|Base directory for this skill|Stop hook|SessionStart|You are a sub-?agent|Briefly inform the user about the task result|Perform any necessary follow-up actions|\[external unsupported block)/i;
// Prompts written by another agent (handoff briefs, sub-agent tasks), not by you.
const BRIEF = /^(you are (cursor|codex|claude|grok|an? )|context:|## |# )/i;
// approx: the log has no time per message, so ts is the file's last-modified time (the session's last day, wrong hour).
function push(src, project, session, ts, raw, prev, approx) {
  let text = clean(raw);
  if (!text || NOISE.test(text) || BRIEF.test(text)) return;
  if (text.length > 6000) text = text.slice(0, 6000) + ' …[cut]';
  found[src] = (found[src] || 0) + 1;
  const d = ts ? new Date(ts) : null; const day = d && !isNaN(d) ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : null;
  rows.push({ id: rows.length, src, project: projName(project), session, ts: ts || null, day, ...(approx ? { approx: true } : {}), len: text.length, text: mask(text), prev: prev ? mask(prev.slice(-400)) : '' });
}
function lines(file) {
  let buf = fs.readFileSync(file);
  if (file.endsWith('.zst')) {
    if (zlib.zstdDecompressSync) buf = zlib.zstdDecompressSync(buf);
    else { try { buf = execFileSync('zstd', ['-dc', file], { maxBuffer: 1 << 30 }); } catch { skipped.push(file); return []; } }
  }
  return buf.toString('utf8').split('\n');
}
const walk = (dir, fn) => { if (!fs.existsSync(dir)) return; for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); e.isDirectory() ? walk(p, fn) : fn(p); } };
const texts = (c) => typeof c === 'string' ? c : Array.isArray(c) ? c.filter((x) => x && x.type !== 'tool_result' && typeof x.text === 'string').map((x) => x.text).join(' ') : '';

// Claude Code: <config>/projects/<project>/<session>.jsonl
if (TOOLS.has('claude')) {
  const root = path.join(CLAUDE, 'projects');
  if (fs.existsSync(root)) for (const d of fs.readdirSync(root)) {
    const dir = path.join(root, d); if (!fs.statSync(dir).isDirectory()) continue;
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.jsonl'))) {
      let prev = '';
      for (const l of lines(path.join(dir, f))) {
        let o; try { o = JSON.parse(l); } catch { continue; }
        if (o.isSidechain || o.isMeta) continue;
        const c = o.message?.content;
        if (o.type === 'assistant') { const t = texts(c); if (t) prev = t; continue; }
        if (o.type !== 'user' || o.toolUseResult) continue;
        if (Array.isArray(c) && c.some((x) => x.type === 'tool_result')) continue;
        push('claude', d, f.slice(0, 8), o.timestamp, texts(c), prev);
      }
    }
  }
}
// Codex: <CODEX_HOME>/sessions/**/rollout-*.jsonl(.zst) and archived_sessions
// Codex can import sessions from other tools; they carry the import time, not when you typed them.
// Skip an import when its source tool is read directly; otherwise keep the words without a time.
const imported = new Map();
try { for (const r of JSON.parse(fs.readFileSync(path.join(CODEX, 'external_agent_session_imports.json'), 'utf8')).records || []) {
  const sp = String(r.source_path || '').toLowerCase();
  imported.set(r.imported_thread_id, /[\\/]\.claude[\\/]/.test(sp) ? 'claude' : /[\\/]\.cursor[\\/]/.test(sp) ? 'cursor' : /[\\/]\.grok[\\/]/.test(sp) ? 'grok' : 'other');
} } catch {}
let importsSkipped = 0, importsKept = 0;
if (TOOLS.has('codex')) for (const sub of ['sessions', 'archived_sessions']) walk(path.join(CODEX, sub), (p) => {
  if (!/\.jsonl(\.zst)?$/.test(p)) return;
  const tid = (path.basename(p).match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.jsonl/) || [])[1];
  const from = tid && imported.get(tid);
  if (from && TOOLS.has(from)) { importsSkipped++; return; }
  if (from) importsKept++;
  let L; try { L = lines(p); } catch { return; }
  let cwd = '', prev = '';
  try { const m = JSON.parse(L[0]); cwd = m.payload?.cwd || ''; if (m.payload?.source?.subagent) return; } catch {}
  for (const l of L) {
    let o; try { o = JSON.parse(l); } catch { continue; }
    if (o.type !== 'response_item' || o.payload?.type !== 'message') continue;
    const t = texts(o.payload.content);
    if (o.payload.role === 'assistant') { if (t) prev = t; continue; }
    if (o.payload.role === 'user') push('codex', cwd, path.basename(p).replace(/\.jsonl(\.zst)?$/, '').slice(-8), from ? null : o.timestamp, t, prev);
  }
});
// Cursor: ~/.cursor/projects/<project>/agent-transcripts/**.jsonl
if (TOOLS.has('cursor')) {
  const cp = path.join(H, '.cursor', 'projects');
  if (fs.existsSync(cp)) for (const d of fs.readdirSync(cp)) walk(path.join(cp, d, 'agent-transcripts'), (p) => {
    if (!p.endsWith('.jsonl') || /subagent/i.test(p)) return;
    const mt = fs.statSync(p).mtime.toISOString(); let prev = '';
    for (const l of lines(p)) {
      let o; try { o = JSON.parse(l); } catch { continue; }
      const role = o.role || o.type; const txt = texts(o.message?.content ?? o.content);
      if (role === 'assistant') { if (txt) prev = txt; continue; }
      if (role === 'user') push('cursor', d, path.basename(p).slice(0, 8), o.timestamp || mt, txt, prev, !o.timestamp);
    }
  });
}
// Grok CLI: ~/.grok/sessions/**/chat_history.jsonl
if (TOOLS.has('grok')) walk(path.join(H, '.grok', 'sessions'), (p) => {
  if (!p.endsWith('chat_history.jsonl')) return;
  const mt = fs.statSync(p).mtime.toISOString(); let prev = '';
  const proj = decodeURIComponent(path.basename(path.dirname(path.dirname(p))));
  for (const l of lines(p)) {
    let o; try { o = JSON.parse(l); } catch { continue; }
    const txt = texts(o.content);
    if (o.type === 'assistant') { if (txt) prev = txt; continue; }
    if (o.type === 'user') push('grok', proj, path.basename(path.dirname(p)).slice(0, 8), o.timestamp || mt, txt, prev, !o.timestamp);
  }
});

// Drop copies, keep order. With an exact time, the same tool, time and length is one prompt saved twice
// (a resumed or forked session); the same words at another time are a real repeat and count.
const keyOf = (r) => r.ts && !r.approx ? [r.src, r.ts, r.len].join('|') : [r.src, r.session, r.text].join('|');
const seen = new Set();
let own = rows.filter((r) => { const k = keyOf(r); if (seen.has(k)) return false; seen.add(k); return true; });
// Keep prompts from earlier runs whose logs are gone, so counts and quotes in the school stay true.
let keptFromBefore = 0;
try { const old = fs.readFileSync(path.join(DATA, 'own.jsonl'), 'utf8').split('\n').flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } })
  .filter((r) => TOOLS.has(r.src) && r.text && !NOISE.test(r.text) && !BRIEF.test(r.text) && !seen.has(keyOf(r)) && seen.add(keyOf(r)));
  old.forEach((r) => { r.text = mask(r.text); r.prev = mask(r.prev || ''); }); keptFromBefore = old.length; own = [...old, ...own]; } catch {}
// Backup for the import record above: a Codex session whose words nearly all appear in another tool is an import.
{ const others = new Set(own.filter((r) => r.src !== 'codex').map((r) => r.text)); const bySes = {};
  own.forEach((r) => { if (r.src === 'codex') (bySes[r.session] ||= []).push(r); });
  const isCopy = (v) => { const long = v.filter((r) => r.len > 15); return long.length >= 3 && long.filter((r) => others.has(r.text)).length / long.length >= 0.8; }; // short replies like "yes" match by chance
  const copies = new Set(Object.entries(bySes).filter(([, v]) => isCopy(v)).map(([k]) => k));
  importsSkipped += copies.size; if (copies.size) own = own.filter((r) => r.src !== 'codex' || !copies.has(r.session)); }
if (!own.length) { console.error('No prompts found. Check that Claude Code, Codex, Cursor or Grok has saved sessions on this computer, or pass --tools.'); process.exit(2); }
own.forEach((r, i) => (r.id = i));
for (const k of TOOLS) { const n = own.filter((r) => r.src === k).length; if (n) found[k] = n; else delete found[k]; }
fs.mkdirSync(DATA, { recursive: true });
fs.writeFileSync(path.join(DATA, 'own.jsonl'), own.map((r) => JSON.stringify(r)).join('\n'));

// ---------- habits: each signal counts prompts and keeps a few examples ----------
const T = (r) => r.text.trim();
const SIGNALS = [
  ['doneMeans', 'States what “done” looks like', /(acceptance|done means|done when|success (looks|means)|should look like|expected (result|output)|it'?s done when)/i],
  ['why', 'Explains why', /\b(because|so that|the reason|in order to)\b/i],
  ['limits', 'Sets limits (don’t touch / never)', /(don'?t (touch|change|break)|do not (touch|change)|leave .{1,30} alone|off limits|only change)/i],
  ['stop', 'Gives a stop condition', /(stop (when|if|after)|at most|no more than|until (it|you)|then wait|wait for my)/i],
  ['showMe', 'Asks to see the result (screenshot, summary, plan)', /(show me|screenshot|before and after|side by side|mockup|summary|plan first|\/plan)/i],
  ['picture', 'Attaches a picture or reference', /(\[image|image #|attached|screenshot|photo|like this|reference)/i],
  ['vague', 'Uses words the AI can’t check (perfect, clean, professional…)', /\b(perfect|perfectly|everything|professional|sleek|clean( it)? up|make it better|nicer|modern|polished|beautiful|ugly|amateur|janky|all of it|every single)\b|100%/i],
  ['broken', 'Reports “broken” without details', /^(it'?s |still |this is )?(not working|broken|doesn'?t work|didn'?t work|still broken|same (issue|error|problem))[.!?]*$/i],
  ['frustration', 'Frustration or repeating yourself', /(\bi (already )?told you|again\?|\bwhy (did|do|would) you|\bwtf\b|\bffs\b|seriously|for the \w+ time|!!!|stop doing)/i],
  ['continue', 'Bare “keep going / continue / yes”', /^(keep going|continue|go on|go ahead|proceed|yes|yep|ok|okay|do it|next|go)[.! ]*$/i],
  ['retry', 'Bare “try again”', /^(try again|retry|again)[.! ]*$/i],
  ['areYouSure', 'Asks “are you sure?”', /\b(are you sure|you sure|double.?check)\b/i],
  ['multi', 'Several separate asks in one message', /(\balso\b.*\balso\b|\band also\b.*\band\b|^\s*\d[.)].*\n\s*\d[.)].*\n\s*\d[.)])/ism],
  ['paste', 'Pastes logs or long text', /\[PASTE\]|```/],
  ['money', 'Mentions money, clients, pricing or selling', /\b(money|revenue|price|pricing|client|customer|sell|sales|income|profit|subscription|invoice)\b/i],
];
const sig = {};
for (const [k, label, re] of SIGNALS) {
  const hits = own.filter((r) => re.test(T(r)));
  sig[k] = { label, count: hits.length, examples: hits.filter((r) => r.len > 8).sort((a, b) => a.len - b.len).filter((_, i, a) => i % Math.max(1, Math.floor(a.length / 5)) === 0).slice(0, 5).map((r) => ({ id: r.id, src: r.src, ts: r.day, text: T(r).slice(0, 260) })) };
}
const L = own.map((r) => r.len).sort((a, b) => a - b);
const sessions = new Set(own.map((r) => r.src + r.session));
const dated = own.filter((r) => r.ts && !isNaN(new Date(r.ts)));
const timed = dated.filter((r) => !r.approx);
const hours = Array(24).fill(0); timed.forEach((r) => hours[new Date(r.ts).getHours()]++);
const late = hours.slice(0, 5).reduce((a, b) => a + b, 0);
const slash = {}; own.forEach((r) => (T(r).match(/(^|\s)\/[a-z][a-z0-9:-]{1,30}\b/g) || []).forEach((m) => { m = m.trim(); slash[m] = (slash[m] || 0) + 1; }));
const byProj = {}; own.forEach((r) => { const k = r.src + ' · ' + r.project; byProj[k] = (byProj[k] || 0) + 1; });
const byMonth = {}; dated.forEach((r) => { const m = String(r.ts).slice(0, 7); byMonth[m] = (byMonth[m] || 0) + 1; });
const stats = {
  prompts: own.length, sessions: sessions.size, median: L[L.length >> 1] || 0,
  short: L.filter((x) => x <= 20).length, lateShare: Math.round(late / Math.max(1, timed.length) * 100) + '%',
  tools: found, ...Object.fromEntries(Object.entries(sig).map(([k, v]) => [k, v.count])),
};
fs.writeFileSync(path.join(DATA, 'stats.json'), JSON.stringify(stats, null, 1));

// ---------- digest.md: what the AI reads first ----------
const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n);
const pct = (n) => Math.round(n / Math.max(1, own.length) * 100) + '%';
const corrections = own.filter((r) => r.prev && /^(no[,. ]|nope|that'?s (not|wrong)|wrong|not what i|you (missed|forgot|broke)|undo|revert)/i.test(T(r))).slice(-12);
let md = `# Prompt digest\n\nGenerated ${new Date().toLocaleDateString('en-CA')} from ${own.length} prompts in ${sessions.size} sessions. Tools: ${Object.entries(found).map(([k, v]) => k + ' ' + v).join(', ') || 'none found'}.\n`;
if (importsKept) md += `\nCodex sessions imported from another tool: ${importsKept}. Their prompts are kept without a time (the log holds only the import time).\n`;
if (keptFromBefore) md += `\nKept from earlier runs because their logs are gone: ${keptFromBefore} prompts.\n`;
if (skipped.length) md += `\nSkipped ${skipped.length} compressed Codex files (needs Node 22.15+ or the zstd command).\n`;
md += `\nPrompt length: median ${stats.median} characters; ${stats.short} prompts (${pct(stats.short)}) are 20 characters or less; longest ${L[L.length - 1] || 0}.\n`;
md += `\nActivity by hour (local time, from the ${timed.length} prompts with an exact time; ${own.length - timed.length} have only a day or no time): ${hours.map((h, i) => i + 'h:' + h).filter((x) => !x.endsWith(':0')).join(' ')}. Midnight to 5 AM: ${stats.lateShare}.\n`;
md += `\nBy month: ${Object.entries(byMonth).sort().map(([m, n]) => m + ' ' + n).join(', ')}.\n`;
md += `\n## Projects (tool · folder: prompts)\n\n${top(byProj, 25).map(([k, v]) => `- ${k}: ${v}`).join('\n')}\n`;
md += `\n## Slash commands typed\n\n${top(slash, 30).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'}\n`;
md += `\n## Habits (share of all prompts, with examples; ids point into own.jsonl)\n`;
for (const [k, v] of Object.entries(sig)) md += `\n### ${v.label}: ${v.count} (${pct(v.count)})\n\n${v.examples.map((e) => `- [#${e.id} ${e.src} ${e.ts || ''}] ${e.text.replace(/\s+/g, ' ')}`).join('\n') || '- none'}\n`;
md += `\n## Corrections right after an AI reply (latest)\n\n${corrections.map((r) => `- [#${r.id} ${r.src} ${r.day || ''}] ${T(r).slice(0, 220).replace(/\s+/g, ' ')}\n  AI had said: ${r.prev.slice(-200).replace(/\s+/g, ' ')}`).join('\n') || '- none'}\n`;
const longest = [...own].sort((a, b) => b.len - a.len).slice(0, 8);
md += `\n## Your longest prompts (first 300 characters)\n\n${longest.map((r) => `- [#${r.id} ${r.src} ${r.day || ''} ${r.project}] ${T(r).slice(0, 300).replace(/\s+/g, ' ')}`).join('\n')}\n`;
const recent = dated.sort((a, b) => String(a.ts).localeCompare(String(b.ts))).slice(-30);
md += `\n## Most recent 30 prompts\n\n${recent.map((r) => `- [#${r.id} ${r.src} ${r.day || ''} ${r.project}] ${T(r).slice(0, 200).replace(/\s+/g, ' ')}`).join('\n')}\n`;
fs.writeFileSync(path.join(DATA, 'digest.md'), md);

// --since is a local date and inclusive: prompts typed on that day or later.
const fresh = SINCE ? own.filter((r) => r.day && r.day >= SINCE) : [];
{ const st = path.join(OUT, 'school.json'); let o = {}; try { o = JSON.parse(fs.readFileSync(st, 'utf8')); } catch {} o.tools = [...TOOLS].join(','); fs.writeFileSync(st, JSON.stringify(o, null, 1)); }
fs.writeFileSync(path.join(DATA, 'new-since.txt'), fresh.map((r) => `[#${r.id} ${r.src} ${r.day}${r.approx ? '' : ' ' + new Date(r.ts).toTimeString().slice(0, 5)} ${r.project.slice(0, 30)}] ${r.text.slice(0, 700)}${r.prev ? `\n   (AI before: ${r.prev.slice(-200)})` : ''}`).join('\n\n'));
console.log(JSON.stringify({ out: OUT, prompts: own.length, sessions: sessions.size, tools: found, codexImports: { skipped: importsSkipped, keptWithoutTime: importsKept }, keptFromBefore, skippedCompressed: skipped.length, since: SINCE, newPrompts: fresh.length }));
