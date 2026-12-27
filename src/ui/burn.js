/* burn.js: a feather goes into the fire at Vaka and somebody sees the light. Whoever is new walks up the jetty to the door. Then they stand behind the flames, in the colour of their rank. Whoever joins on the road stands there the same way, in front of the place where they were met. */
(() => {
  const LF = globalThis.LF,
    G = LF.game,
    H = LF.heroes,
    U = LF.ui,
    { num, colours, stars } = U,
    { clamp, lerp, ease } = LF.sums,
    S = Math.sin;
  const LIGHT = {
    sworn: { spark: '#ecd0a0', glow: '255,172,104' },
    storied: { spark: '#a5dcec', glow: '92,184,255' },
    godbound: { spark: '#ffd97a', glow: '255,206,92' },
  };
  /* how many seconds each part takes. Only somebody new comes to the door */
  const TAKES = { fall: 1.5, flare: 0.75, come: 3 };
  /* assets/scenes/walk-<id>.webp: six steps side by side, with the ground under the figure at x, y in each. size: hall units for one pixel, in the door */
  const STEPS = { w: 232, h: 360, x: 126, y: 336, size: 0.54 };
  /* the jetty in the painting of the hall. far: how much farther its end is than the door. Somebody at 1/z of their size stands at y = 349 + 79/z */
  const JETTY = { x: 586, y: 349, run: 79, far: 3.3, near: 0.94 };
  /* the feather falls through the hall down to here, in the painting */
  const COALS = 560;
  let shade = null;

  /* somebody on the jetty. k: 0 at its far end, 1 in the door. At first they are only an outline, and the firelight finds them as they come */
  const comes = (c, im, k, t, [ox, oy, s]) => {
    const { w, h, x, y, size } = STEPS,
      z = lerp(JETTY.far, JETTY.near, k),
      u = (size * s) / z,
      X = ox + JETTY.x * s,
      Y = oy + (JETTY.y + JETTY.run / z) * s;
    shade ??= Object.assign(document.createElement('canvas'), { width: w, height: h });
    const d = shade.getContext('2d');
    d.globalCompositeOperation = 'source-over';
    d.clearRect(0, 0, w, h);
    d.drawImage(im, (Math.floor((t * 6) / 0.95) % 6) * w, 0, w, h, 0, 0, w, h);
    d.globalCompositeOperation = 'source-atop';
    d.fillStyle = `rgba(16,10,36,${lerp(0.97, 0.42, k ** 3)})`;
    d.fillRect(0, 0, w, h);
    c.save();
    c.globalAlpha = clamp(k * 9, 0, 1);
    c.fillStyle = 'rgba(10,6,24,.4)';
    c.beginPath();
    c.ellipse(X, Y, 42 * u, 9 * u, 0, 0, 7);
    c.fill();
    c.drawImage(shade, X - x * u, Y - y * u, w * u, h * u);
    c.restore();
  };

  /* somebody joins on the road, without a feather */
  U.meets = function (id, done) {
    this.burning([{ id, n: 1, fresh: true, star: 0, marks: 0 }], done, LF.text.joins[id] || '');
  };
  /* got: what the draws gave, already booked in the save. The show can be skipped at any point without losing anything.
     met: a line about somebody who joins on the road. Then there is no hall, and what lies behind them is the board */
  U.burning = function (got, done, met = null) {
    const many = got.length > 1,
      road = met !== null,
      calm = LF.scene.calm,
      d = this.sheet(
        `<div class="burn${road ? ' road' : ''}"><canvas></canvas><div class="got" hidden></div><p class="tap"></p>${many ? '<button class="skip">Show all</button>' : ''}</div>`,
        { full: true, hold: true, quiet: true, solid: !road },
      ),
      cv = d.querySelector('canvas'),
      box = d.querySelector('.got'),
      tap = d.querySelector('.tap'),
      x = cv.getContext('2d'),
      folk = {};
    if (!road) ['vaka', 'feather'].forEach(U.pic);
    for (const r of got) {
      folk[r.id] ??= Object.assign(new Image(), { src: `assets/people/${r.id}.webp` });
      if (r.fresh && !road && !calm) U.pic('walk-' + r.id);
    }
    const size = () => {
      const b = cv.getBoundingClientRect(),
        q = Math.min(2, devicePixelRatio || 1);
      cv.width = b.width * q;
      cv.height = b.height * q;
      return [b.width, b.height, q];
    };
    let [w, h, q] = size(),
      i = -1,
      t = 0,
      state = 'fall',
      last = performance.now(),
      live = true,
      flare = 0, // how high the fire still leaps after a feather
      near = 1,
      dark = 0.4,
      veil = 0, // over everything, while the faces of all who came are shown
      up = 0, // how far somebody has risen behind the flames
      flash = 0,
      foot = 0,
      turn = 0,
      at = road ? [0, h * 0.8 - COALS, 1] : [0, 0, 1];
    /* once somebody stands there, hardly anything moves behind the flames. That part is painted for every third picture and kept here in between */
    const still = document.createElement('canvas');
    const sparks = [];
    /* sparks. Out of the fire in the hall when the feather lands. When somebody stands there, up both sides of the screen, so that none cross the face */
    const fly = (n, c, v = 1, sides = false) => {
      for (let k = 0; k < (calm ? 0 : n); k++) {
        const edge = Math.random() ** 1.4 * 0.27;
        sparks.push({
          x: sides ? w * (k % 2 ? edge : 1 - edge) : w / 2 + (Math.random() - 0.5) * 70,
          y: sides ? h * 0.8 : at[1] + COALS * at[2],
          vx: (Math.random() - 0.5) * (sides ? 60 : 240) * v,
          vy: (-170 - Math.random() * 300) * v,
          t: 0,
          l: 0.7 + Math.random() * 0.9,
          r: 1.6 + Math.random() * 1.8,
          c,
        });
      }
    };
    const show = () => {
      const r = got[i],
        a = H[r.id],
        need = G.stars(r.n) < 4 ? LF.economy.stars.at[G.stars(r.n)] : 0;
      state = 'shown';
      t = up = turn = 0;
      flash = r.fresh ? 1 : 0.4;
      flare = Math.max(flare, 0.5);
      fly(r.fresh ? 40 : 14, LIGHT[a.rank].spark, 1.3, true);
      box.hidden = false;
      box.className = 'got ' + a.rank;
      void box.offsetWidth;
      box.classList.add('in');
      box.innerHTML = `<b>${a.name}</b><span class="rank" style="color:${LF.ranks[a.rank].col}">${LF.ranks[a.rank].name}</span><p>${road ? `Joins the band<br>${met}` : r.fresh ? 'New to the fire' : r.marks ? `Every verse is written: ${r.marks} marks instead` : r.star ? `${r.star} stars` : `Another verse, ${r.n} of ${need}`} ${road ? '' : stars(G.stars(r.n), 4)}</p>`;
      LF.audio.play(a.rank === 'godbound' ? 'win' : r.fresh ? 'home' : 'level');
      if (r.fresh) setTimeout(() => LF.audio.play(r.id), 450); // the sound of their Oath, so that it is known when it comes
      LF.services.haptic(a.rank === 'godbound' ? 'heavy' : 'light');
    };
    const next = () => {
      i++;
      if (i >= got.length) {
        all();
        return;
      }
      t = 0;
      state = 'fall';
      box.hidden = true;
      tap.textContent = '';
    };
    const land = () => {
      const { rank } = H[got[i].id];
      state = 'flare';
      t = 0;
      flare = rank === 'godbound' ? 1.6 : 1;
      LF.audio.play('feed');
      fly(26, LIGHT[rank].spark);
    };
    const all = () => {
      if (!many) {
        end();
        return;
      }
      state = 'all';
      const m = new Map();
      for (const r of got) {
        const o = m.get(r.id) || { n: 0, fresh: false, star: 0, marks: 0 };
        o.n++;
        o.fresh ||= r.fresh;
        o.star = Math.max(o.star, r.star);
        o.marks += r.marks;
        m.set(r.id, o);
      }
      d.querySelector('.skip')?.remove();
      box.hidden = false;
      box.className = 'got all in';
      box.innerHTML = `<div class="grid">${[...m]
        .sort((a, b) => b[1].fresh - a[1].fresh)
        .map(
          ([id, o]) =>
            `<div style="${colours(id)}"><i style="background-image:url(${LF.ui.face(id)})"></i><b>${H[id].short}</b><small>${o.fresh ? 'New' : ''}${o.fresh && o.n > 1 ? ', ' : ''}${!o.fresh || o.n > 1 ? `×${o.n}` : ''}${o.star ? `, ${o.star} stars` : ''}${o.marks ? `, +${num(o.marks)} marks` : ''}</small></div>`,
        )
        .join('')}</div>`;
      tap.textContent = 'Tap to go back to the fire';
    };
    const end = () => {
      if (!live) return;
      live = false;
      if (this.hill) this.hill.flare = 1; // seen from the hill in the Feathers tab
      this.close();
      done();
    };
    /* a tap always goes on: the feather drops into the fire, then whoever sees it is there at once */
    d.onclick = e => {
      if (e.target.closest('.skip')) all();
      else if (state === 'all') end();
      else if (state === 'fall') land();
      else if (state !== 'shown') show();
      else if (t > 0.25) next();
    };
    const feather = (k, T) => {
      const im = U.pic('feather');
      if (!im) return;
      const [, oy, s] = at,
        sway = calm ? 0 : S(k * 11) * (1 - k),
        n = lerp(1.15, 0.6, k) * s * 0.56;
      x.save();
      x.translate(w / 2 + sway * 64, lerp(-60, oy + COALS * s, k ** 1.25) - Math.abs(sway) * 26);
      x.rotate(calm ? 0.3 : S(k * 11 + 0.9) * 0.75);
      x.globalAlpha = calm ? Math.min(1, k * 4) : 1;
      x.shadowColor = `rgba(255,206,130,${0.55 + 0.1 * S(T * 9)})`;
      x.shadowBlur = 16;
      x.drawImage(
        im,
        (-im.naturalWidth / 2) * n,
        (-im.naturalHeight / 2) * n,
        im.naturalWidth * n,
        im.naturalHeight * n,
      );
      x.restore();
    };
    /* whoever has come, large behind the flames */
    const stands = (id, T) => {
      const im = folk[id],
        { rank } = H[id],
        { glow } = LIGHT[rank],
        a = ease(clamp(up / 0.26, 0, 1)),
        W1 = w * 1.03, // wider than the screen, because the portraits are cut off at their sides
        H1 = (W1 * im.naturalHeight) / im.naturalWidth,
        foot = Math.max(h * 0.8, H1 + 4),
        mid = foot - H1 * 0.62;
      x.save();
      x.globalCompositeOperation = 'lighter';
      const g = x.createRadialGradient(w / 2, mid, 10, w / 2, mid, H1 * 0.72);
      g.addColorStop(0, `rgba(${glow},${0.62 * a})`);
      g.addColorStop(1, `rgba(${glow},0)`);
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
      if (rank === 'godbound') {
        x.translate(w / 2, mid);
        x.rotate(calm ? 0 : T * 0.06);
        const ray = x.createRadialGradient(0, 0, 40, 0, 0, h * 0.7);
        ray.addColorStop(0, `rgba(${glow},${0.34 * a})`);
        ray.addColorStop(1, `rgba(${glow},0)`);
        x.fillStyle = ray;
        for (let n = 0; n < 9; n++) {
          x.rotate((Math.PI * 2) / 9);
          x.beginPath();
          x.moveTo(0, 0);
          x.lineTo(-h * 0.08, -h * 0.8);
          x.lineTo(h * 0.08, -h * 0.8);
          x.fill();
        }
      }
      x.restore();
      x.globalAlpha = a;
      const grow = calm ? 1 : lerp(0.93, 1, a);
      x.drawImage(im, w / 2 - (W1 / 2) * grow, foot - H1 * grow, W1 * grow, H1 * grow);
      x.globalAlpha = 1;
    };
    const loop = now => {
      if (!live || !cv.isConnected) {
        live = false;
        return;
      }
      requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      const T = calm ? 0 : now / 1000,
        r = got[Math.min(i, got.length - 1)],
        { rank } = H[r.id],
        quick = many && i > 0 ? 1.7 : 1,
        part = clamp((t * quick) / TAKES[state === 'shown' || state === 'all' ? 'fall' : state], 0, 1),
        walk = r.fresh && !road && U.pic('walk-' + r.id), // the others have come before
        to = (v, goal, rate) => v + (goal - v) * Math.min(1, dt * rate);
      if (Math.abs(cv.getBoundingClientRect().width - w) > 2) {
        [w, h, q] = size();
        turn = 0;
      }
      x.setTransform(q, 0, 0, q, 0, 0);
      flare = Math.max(0, flare - dt * (state === 'flare' ? 0.25 : state === 'come' ? 1.2 * quick : 0.5));
      flash = Math.max(0, flash - dt * 2.4);
      near = calm
        ? 1
        : to(near, state === 'come' ? 1.36 : state === 'flare' ? 1.05 : 1, state === 'come' ? 0.9 * quick : 2.4);
      dark = to(dark, { fall: 0.4, flare: 0.12, come: 0.34, shown: 0.5, all: 0.3 }[state], 5);
      const here = folk[r.id],
        there = state === 'shown' && here.complete && here.naturalWidth > 0;
      if (there) up += dt;
      const rest = there && up > 0.6 && !flash;
      x.clearRect(0, 0, w, h);
      if (rest && turn++ % 3) x.drawImage(still, 0, 0, w, h);
      else {
        if (!road)
          at = U.drawHall(x, w, h, T, {
            pow: { fall: 0.16, flare: 0.2, come: 0.02, shown: 0.3, all: 0.1 }[state] + flare * 0.9,
            key: state === 'fall' || state === 'all' ? null : rank,
            near,
            dark,
            who: state === 'come' && walk ? (...o) => comes(x, walk, part, t * quick, o) : null,
          });
        if (there) stands(r.id, T);
        if (rest) {
          still.width = cv.width; // this empties it too
          still.height = cv.height;
          still.getContext('2d').drawImage(cv, 0, 0);
        }
      }
      if (state === 'fall') {
        feather(part, T);
        if (part >= 1) land();
      } else if (state === 'flare' && part >= 1) {
        if (r.fresh && walk && !calm) {
          state = 'come';
          t = foot = 0;
        } else show();
      } else if (state === 'come') {
        const n = Math.floor((t * quick * 2) / 0.95);
        if (n > foot) LF.audio.play('step');
        foot = n;
        if (part >= 1) show();
      } else if (state === 'shown') {
        if (t > 0.5) tap.textContent = i < got.length - 1 ? 'Tap for the next' : 'Tap to go on';
        /* the flames burn right above the words, and it is dark behind those */
        const low = Math.min(h * 0.84, box.offsetTop + 48),
          g = x.createLinearGradient(0, low - h * 0.105, 0, low - h * 0.015);
        U.blaze(x, w, low, h * (0.22 + 0.05 * flare + 0.38 * ease(flash)), T, rank);
        g.addColorStop(0, 'rgba(16,9,24,0)');
        g.addColorStop(0.5, 'rgba(16,9,24,.6)');
        g.addColorStop(1, 'rgba(16,9,24,.95)');
        x.fillStyle = g;
        x.fillRect(0, low - h * 0.105, w, h);
        /* somebody who has come before goes by quickly when many feathers burn */
        if (many && i < got.length - 1 && !r.fresh && rank !== 'godbound' && t > 1.3) next();
      }
      veil = to(veil, state === 'all' ? 0.7 : 0, 5);
      if (veil > 0.01) {
        x.fillStyle = `rgba(16,9,24,${veil})`;
        x.fillRect(0, 0, w, h);
      }
      for (const s of sparks) {
        s.t += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 190 * dt;
        x.globalAlpha = Math.max(0, 1 - s.t / s.l);
        x.fillStyle = s.c;
        x.beginPath();
        x.ellipse(s.x, s.y, s.r * 0.7, s.r * (0.7 + Math.min(0.9, Math.abs(s.vy) / 400)), 0, 0, 7);
        x.fill();
      }
      for (let k = sparks.length - 1; k >= 0; k--) if (sparks[k].t > sparks[k].l) sparks.splice(k, 1);
      x.globalAlpha = 1;
      if (flash && !calm) {
        const g = x.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, h * 0.75);
        g.addColorStop(0, `rgba(255,246,222,${0.7 * flash * flash})`);
        g.addColorStop(0.35, `rgba(${LIGHT[rank].glow},${0.6 * flash * flash})`);
        g.addColorStop(1, `rgba(${LIGHT[rank].glow},0)`);
        x.globalCompositeOperation = 'lighter';
        x.fillStyle = g;
        x.fillRect(0, 0, w, h);
        x.globalCompositeOperation = 'source-over';
      }
    };
    if (road) {
      i = 0;
      show();
    } else next();
    requestAnimationFrame(loop);
  };
})();
