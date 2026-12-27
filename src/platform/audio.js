/* audio.js: the short sounds, the wind and the fires. The sounds lie one after the other in assets/sound/noises.mp3, made by tools/sound/noises.py, which also writes data/noises.js.
   The tunes are in music.js. Nothing here matters to the fight: with the sound off, or the file missing, the game goes on as it is. */
(() => {
  const LF = globalThis.LF,
    LOUD = 0.46,
    LEAST = { hit: 0.05, hurt: 0.08, crit: 0.1, shot: 0.06, fall: 0.08, coin: 0.05, heavy: 0.15, step: 0.15 };
  /* how the air sounds in each hall: around which height, how wide, how strong, how often it swells. Wind over the fells, slow surf, wind in branches, a deep mine */
  const AIR = {
    fellsend: [430, 0.8, 0.1, 0.07],
    keelroof: [250, 0.7, 0.16, 0.11],
    brightholt: [1150, 0.6, 0.05, 0.09],
    silverdeep: [120, 0.8, 0.22, 0.05],
  };
  let A = null,
    out = null,
    main = null,
    pack = null,
    shift = 0,
    on = true,
    asleep = false,
    hall = 'fellsend',
    wind = null;
  const last = {},
    had = {};
  /* the sound rests while the game is in the background, or when both switches in Settings are off */
  const rest = () => {
    if (!A) return;
    if (!asleep && (on || LF.music?.on)) {
      if (A.state !== 'running') A.resume()?.catch?.(() => {});
    } else if (A.state === 'running') A.suspend();
  };
  const gain = v => {
    const g = A.createGain();
    g.gain.value = v;
    return g;
  };
  /* the file begins with a click at .05 seconds. Some phones put a little silence in front of an MP3, and the click tells how much */
  const fetchPack = async () => {
    const r = await fetch('assets/sound/noises.mp3');
    if (!r.ok) return;
    const b = await A.decodeAudioData(await r.arrayBuffer()),
      d = b.getChannelData(0);
    let top = 0,
      at = 0;
    for (let i = 0; i < b.sampleRate * 0.15; i++)
      if (Math.abs(d[i]) > top) {
        top = Math.abs(d[i]);
        at = i;
      }
    shift = at / b.sampleRate - 0.05;
    pack = b;
    const [from, long] = LF.noises.fire.at[0],
      s = A.createBufferSource();
    s.buffer = b;
    s.loop = true;
    s.loopStart = from + shift;
    s.loopEnd = s.loopStart + long;
    s.connect(gain(LF.noises.fire.loud)).connect(out);
    s.start(0, s.loopStart);
  };
  const blow = () => {
    const n = A.createBuffer(1, A.sampleRate * 3, A.sampleRate),
      d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = A.createBufferSource(),
      f = A.createBiquadFilter(),
      g = gain(0),
      slow = A.createOscillator(),
      up = gain(0),
      more = gain(0);
    s.buffer = n;
    s.loop = true;
    f.type = 'bandpass';
    s.connect(f).connect(g).connect(out);
    slow.connect(up).connect(f.frequency);
    slow.connect(more).connect(g.gain);
    s.start();
    slow.start();
    wind = { f, g, slow, up, more };
    air();
  };
  const air = () => {
    if (!wind) return;
    const [f, q, v, often] = AIR[hall],
      t = A.currentTime,
      to = (p, x) => p.setTargetAtTime(x, t, 1.2);
    to(wind.f.frequency, f);
    to(wind.f.Q, q);
    to(wind.g.gain, v * 0.5);
    to(wind.slow.frequency, often);
    to(wind.up.gain, f * 0.35);
    to(wind.more.gain, v * 0.22);
  };
  LF.audio = {
    get ctx() {
      return A;
    },
    /* a browser only lets a page make a sound after a tap, and a phone may take it away again, after a call for example. So every tap asks */
    start() {
      if (A) {
        rest();
        return;
      }
      if (!on && !LF.music?.on) return;
      try {
        if (navigator.audioSession) navigator.audioSession.type = 'ambient';
        A = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        return;
      }
      out = A.createDynamicsCompressor();
      out.threshold.value = -16;
      out.knee.value = 12;
      out.ratio.value = 4;
      out.attack.value = 0.004;
      out.release.value = 0.16;
      main = gain(on ? LOUD : 0);
      out.connect(main).connect(A.destination);
      blow();
      fetchPack().catch(() => {});
      rest();
    },
    /* n: which sound. Every hero has one of their own, called like them. side: where on the screen it comes from, -1 left to 1 right. soft: less than 1 makes it quieter */
    play(n, side = 0, soft = 1) {
      const q = LF.noises[n];
      if (!pack || !on || !q || A.state !== 'running') return;
      const t = A.currentTime;
      if (t - (last[n] ?? -1) < (LEAST[n] || (LF.heroes[n] ? 0.25 : 0.03))) return;
      last[n] = t;
      let i = Math.floor(Math.random() * q.at.length);
      if (i === had[n]) i = (i + 1) % q.at.length;
      had[n] = i;
      const s = A.createBufferSource(),
        g = gain(q.loud * soft * (q.vary ? 0.85 + Math.random() * 0.3 : 1));
      s.buffer = pack;
      if (q.vary) s.playbackRate.value = 0.94 + Math.random() * 0.12;
      s.connect(g);
      if (side && A.createStereoPanner) {
        const p = A.createStereoPanner();
        p.pan.value = Math.max(-1, Math.min(1, side)) * 0.55;
        g.connect(p).connect(out);
      } else g.connect(out);
      s.start(t, q.at[i][0] + shift, q.at[i][1]);
    },
    air(h) {
      if (h === hall || !AIR[h]) return;
      hall = h;
      if (A) air();
    },
    set(v) {
      on = v;
      if (main) main.gain.setTargetAtTime(v ? LOUD : 0, A.currentTime, 0.03);
      rest();
    },
    sleep(v) {
      asleep = v;
      rest();
    },
  };
})();
