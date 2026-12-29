/**
 * Asks models one after another, but does not sit and wait for a silent one: after `patience` ms
 * the next model is asked as well, and the first good answer wins. When that one is silent too, a third
 * is asked. At most three run at a time.
 *   next()                 the next model, or undefined when there are none left
 *   ask(model, signal)     resolves to an answer or throws
 *   failed(model, err)     called after an error; return true to give up at once
 *   silent(model)          called when another model answered while this one kept silent
 */
export async function firstAnswer({ next, ask, failed, silent, patience }) {
  const running = new Map();
  const wake = Symbol('wake');
  let lastErr;
  let empty = false;
  const start = async () => {
    const model = await next();
    if (!model) { empty = true; return; }
    const stop = new AbortController();
    const answer = ask(model, stop.signal).then(out => ({ model, out }), err => ({ model, err }));
    running.set(model, { answer, stop, since: Date.now() });
  };
  try {
    for (;;) {
      if (!running.size) {
        empty = false;
        await start();
        if (!running.size) return { err: lastErr };
      }
      let timer;
      const races = [...running.values()].map(r => r.answer);
      if (running.size < 3 && !empty) {
        // Counted from the newest one. If it failed, the time already spent on the others still counts.
        const newest = Math.max(...[...running.values()].map(r => r.since));
        races.push(new Promise(r => { timer = setTimeout(r, Math.max(0, newest + patience - Date.now()), wake); }));
      }
      const first = await Promise.race(races);
      clearTimeout(timer);
      if (first === wake) { await start(); continue; }
      running.delete(first.model);
      if (!first.err) {
        for (const [model, r] of running) if (Date.now() - r.since >= patience) silent?.(model);
        return first;
      }
      lastErr = first.err;
      if (await failed(first.model, first.err)) return { err: lastErr };
    }
  } finally {
    for (const r of running.values()) r.stop.abort();
  }
}
