// Progress sync for the AI school.
// The page keeps progress in localStorage (instant, works offline) and, when the viewer is
// signed in to Claude, mirrors it to the artifact's private per-person db document
// data/users/<id>/progress, so the same progress shows on every device.
// Merge rule: the newest change wins for each lesson tick, plan tick and draft (times in S.t);
// entries with no time (saved by an older page) are kept from either side. Best quiz = max.
// Usage: schoolSync.start({get: () => S, set: merged => {...}, status: text => {...}})
//        schoolSync.push()  // call after every local save
{
  const merge = (a, b) => {
    const out = Object.assign({}, b, a);
    const ta = a.t || {}, tb = b.t || {};
    out.t = Object.assign({}, tb); for (const [k, v] of Object.entries(ta)) out.t[k] = Math.max(v, tb[k] || 0);
    const last = k => !ta[k] && !tb[k] ? null : (ta[k] || 0) >= (tb[k] || 0) ? a : b; // side that changed k last
    out.done = [...new Set([...(a.done || []), ...(b.done || [])])].filter(id => { const s = last('l-' + id); return !s || (s.done || []).includes(id); });
    out.quiz = Math.max(a.quiz ?? -1, b.quiz ?? -1); if (out.quiz < 0) out.quiz = null;
    out.weeks = {}; for (const k of Object.keys(Object.assign({}, b.weeks, a.weeks))) { const s = last('w-' + k); if (s ? (s.weeks || {})[k] : (a.weeks || {})[k] || (b.weeks || {})[k]) out.weeks[k] = true; }
    out.alert = (typeof a.alert === "string" ? a.alert : null) || (typeof b.alert === "string" ? b.alert : null) || !!(a.alert || b.alert);
    out.draft = Object.assign({}, b.draft, a.draft); for (const k of Object.keys(out.draft)) { const s = last('d-' + k); if (s && (s.draft || {})[k] !== undefined) out.draft[k] = s.draft[k]; }
    out.at = Math.max(a.at || 0, b.at || 0);
    return out;
  };
  let ref = null, remote = {}, opts = null, timer = null, writing = false, again = false;
  const clean = s => JSON.parse(JSON.stringify(s));
  async function write() {
    if (!ref) return;
    if (writing) { again = true; return; }
    writing = true;
    try {
      const merged = merge(opts.get(), remote);
      await ref.set(clean(merged));
      remote = merged;
      opts.status && opts.status('Synced');
    } catch (e) { opts.status && opts.status('Saved on this device'); }
    writing = false;
    if (again) { again = false; write(); }
  }
  window.schoolSync = {
    async start(o) {
      opts = o;
      try {
        if (!window.claude || !window.claude.use) return o.status && o.status('Saved on this device');
        const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
        if (!db || !user) return o.status && o.status('Saved on this device');
        const id = await user.id();
        if (!id) return o.status && o.status('Saved on this device');
        ref = db.doc('data/users/' + id + '/progress');
        let first = true;
        ref.onSnapshot(snap => {
          if (snap.metadata && snap.metadata.fromCache && !snap.exists) return; // not an answer yet
          remote = snap.exists ? clean(snap.data()) : {};
          const merged = merge(o.get(), remote);
          o.set(merged);
          if (first) { first = false; if (JSON.stringify(merged) !== JSON.stringify(remote)) write(); else o.status && o.status('Synced'); }
        }, () => o.status && o.status('Saved on this device'));
      } catch (e) { o.status && o.status('Saved on this device'); }
    },
    push() { if (!ref) return; clearTimeout(timer); timer = setTimeout(write, 800); },
    merge
  };
}
