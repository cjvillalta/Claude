/* music.js: one tune at a time, faded into the next. want() decides what plays where.
   The tunes come out of tools/sound/tunes.py, which also writes data/tunes.js with their exact lengths. Every file holds a little of its own end before the start and a little of its start after the end,
   so the loop can begin anywhere in there and nobody hears where it goes round, however a phone pads an MP3. */
(() => {
  const LF = globalThis.LF,
    EDGE = 0.17,
    LOUD = 0.68,
    HOME = ['Vaka', 'A hill, a long way off'],
    ROAD = { fellsend: 'fells', keelroof: 'keel', brightholt: 'holt', silverdeep: 'deep' },
    files = new Map(),
    made = new Map(),
    spot = {};
  let bus = null,
    voice = null,
    asked = null,
    since = 0,
    next = 0,
    quiet = false,
    broken = 0;
  const bytes = async n => {
    if (!files.has(n)) {
      const r = await fetch(`assets/sound/${n}.mp3`);
      if (!r.ok) throw Error(n);
      files.set(n, await r.arrayBuffer());
    }
    return files.get(n).slice(0);
  };
  /* 32,000 steps a second are plenty for these instruments, and a third less memory than 48,000. Only the last two tunes stay unpacked, about 15 MB each */
  const unpack = async n => {
    const b = await bytes(n);
    let m;
    try {
      m = await new OfflineAudioContext(2, 32000, 32000).decodeAudioData(b);
    } catch {
      m = await LF.audio.ctx.decodeAudioData(await bytes(n));
    }
    made.delete(n);
    made.set(n, m);
    for (const k of made.keys()) if (made.size > 2 && k !== n && k !== voice?.n) made.delete(k);
    return m;
  };
  const ready = n => {
    const m = made.get(n);
    if (!m)
      made.set(
        n,
        unpack(n).catch(() => {
          made.delete(n);
          broken = performance.now() / 1000 + 20;
        }),
      );
    return m && !m.then ? m : null;
  };
  const M = (LF.music = {
    on: true,
    get now() {
      return voice?.n || null;
    },
    /* a boss, a giant at the gate: the drums. Home and the hall at Vaka: the lyre. Everywhere else the tune of the hall they are walking through */
    want() {
      const A = LF.app,
        S = A?.S;
      if (!S) return null;
      const road = ROAD[LF.cairn(S.stage).hall.id],
        t = LF.tale.on && LF.tale.now;
      if (t) return HOME.includes(t.s.where) ? 'vaka' : road;
      if (A.tale) return A.phase === 'place' ? 'vaka' : 'boss'; // they are sitting at home, until she gets to him
      if (
        A.atGate ||
        (!A.tales?.length && ['march', 'fight', 'place'].includes(A.phase) && A.battle?.units.some(u => u.boss))
      )
        return 'boss';
      return LF.ui.tab === 'hall' ? 'vaka' : road;
    },
    tick(now) {
      if (now < next) return;
      next = now + 0.2;
      const C = LF.audio.ctx;
      if (!C || C.state !== 'running') return;
      const w = this.on ? this.want() : null,
        hush = !!LF.tale.on;
      if (w !== asked) {
        asked = w;
        since = now;
      }
      if (hush !== quiet && bus) {
        quiet = hush;
        bus.gain.setTargetAtTime(LOUD * (hush ? 0.7 : 1), C.currentTime, 0.4);
      }
      if (w === (voice?.n || null)) {
        if (!voice || now < broken) return;
        const s = LF.cairn(LF.app.S.stage).step;
        if (s >= 9 && w !== 'boss') ready('boss');
        return;
      } // the drums are unpacked before the boss comes into sight
      if (!w) {
        this.stop(0.12);
        return;
      }
      if (now < broken || (voice && w !== 'boss' && now - since < 1.2)) return;
      const m = ready(w);
      if (m) this.play(w, m);
    },
    play(n, m) {
      const C = LF.audio.ctx,
        t = C.currentTime + 0.02,
        long = LF.tunes[n],
        from = n === 'boss' ? 0 : spot[n] || 0,
        src = C.createBufferSource(),
        g = C.createGain(),
        first = !voice;
      if (!bus) {
        bus = C.createGain();
        bus.gain.value = LOUD * (quiet ? 0.7 : 1);
        bus.connect(C.destination);
      }
      this.stop(n === 'boss' ? 0.35 : 0.7);
      src.buffer = m;
      src.loop = true;
      src.loopStart = EDGE;
      src.loopEnd = EDGE + long;
      g.gain.setValueAtTime(0, t);
      g.gain.setTargetAtTime(1, t, n === 'boss' ? 0.12 : first ? 0.9 : 0.6);
      src.connect(g).connect(bus);
      src.start(t, EDGE + from);
      voice = { n, src, g: g.gain, t, from };
    },
    /* it goes on from here the next time */
    stop(slow) {
      if (!voice) return;
      const C = LF.audio.ctx,
        t = C.currentTime,
        v = voice;
      voice = null;
      spot[v.n] = (v.from + Math.max(0, t - v.t)) % LF.tunes[v.n];
      v.g.cancelScheduledValues(t);
      v.g.setValueAtTime(v.g.value, t);
      v.g.setTargetAtTime(0, t, slow);
      v.src.stop(t + slow * 7);
    },
    set(v) {
      this.on = v;
      next = 0;
    },
  });
})();
