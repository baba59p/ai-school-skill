// Progress sync for the AI school.
// The page keeps progress in localStorage (instant, works offline) and, when the viewer is
// signed in to Claude, mirrors it to the artifact's private per-person db document
// data/users/<id>/progress, so the same progress shows on every device.
// Merge rule: lessons done = union, best quiz = max, plan ticks = either, drafts = newest non-empty.
// Usage: schoolSync.start({get: () => S, set: merged => {...}, status: text => {...}})
//        schoolSync.push()  // call after every local save
{
  const merge = (a, b) => {
    const out = Object.assign({}, b, a);
    out.done = [...new Set([...(a.done || []), ...(b.done || [])])];
    out.quiz = Math.max(a.quiz ?? -1, b.quiz ?? -1); if (out.quiz < 0) out.quiz = null;
    out.weeks = Object.assign({}, b.weeks || {}); for (const [k, v] of Object.entries(a.weeks || {})) if (v) out.weeks[k] = true;
    out.alert = (typeof a.alert === "string" ? a.alert : null) || (typeof b.alert === "string" ? b.alert : null) || !!(a.alert || b.alert);
    out.draft = Object.assign({}, b.draft || {}, a.draft || {});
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
