/* burn.js: a feather goes into the fire and somebody comes to the door. */
(() => {
  const LF = globalThis.LF,
    G = LF.game,
    H = LF.heroes,
    U = LF.ui,
    { ico, num, card, colours, stars } = U;
  const FIRE = {
    sworn: ['#6b4a2a', '#c98f4e', '#ecd0a0', '#fff6e0'],
    storied: ['#1e4a66', '#4f9fc4', '#a5dcec', '#f0fcff'],
    godbound: ['#9a5a10', '#f0a93a', '#ffd97a', '#fffbe6'],
    none: ['#8c2f14', '#e8742c', '#ffb454', '#fff0c4'],
  };
  /* got: what the draws gave, already booked in the save. The show can be skipped at any point without losing anything */
  U.burning = function (got, done) {
    const many = got.length > 1,
      d = this.sheet(
        `<div class="burn"><canvas></canvas><div class="got" hidden></div><p class="tap"></p>${many ? '<button class="skip">Show all</button>' : ''}</div>`,
        { full: true, hold: true },
      ),
      cv = d.querySelector('canvas'),
      box = d.querySelector('.got'),
      tap = d.querySelector('.tap'),
      x = cv.getContext('2d');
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
      col = FIRE.none,
      flare = 0;
    const sparks = [];
    const show = r => {
      const a = H[r.id],
        need = G.stars(r.n) < 4 ? LF.economy.stars.at[G.stars(r.n)] : 0;
      box.hidden = false;
      box.className = 'got ' + a.rank;
      void box.offsetWidth;
      box.classList.add('in');
      box.innerHTML = `<div class="pic" style="${colours(r.id)};background-image:url(${card(r.id)})"></div><b>${a.name}</b><span class="rank" style="color:${LF.ranks[a.rank].col}">${LF.ranks[a.rank].name}</span><p>${r.fresh ? 'New to the fire' : r.marks ? `Every verse is written: ${r.marks} marks instead` : r.star ? `${r.star} stars` : `Another verse, ${r.n} of ${need}`} ${stars(G.stars(r.n), 4)}</p>`;
      LF.audio.play(a.rank === 'godbound' ? 'win' : r.fresh ? 'home' : 'level');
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
      col = FIRE.none;
      tap.textContent = '';
    };
    const land = () => {
      state = 'flare';
      t = 0;
      col = FIRE[H[got[i].id].rank];
      flare = H[got[i].id].rank === 'godbound' ? 1.5 : 1;
      LF.audio.play('feed');
      for (let k = 0; k < 26; k++)
        sparks.push({
          x: w / 2 + (Math.random() - 0.5) * 60,
          y: h * 0.78,
          vx: (Math.random() - 0.5) * 220,
          vy: -160 - Math.random() * 260,
          t: 0,
          l: 0.7 + Math.random() * 0.8,
          c: col[2],
        });
    };
    const all = () => {
      if (!many) {
        end();
        return;
      }
      state = 'all';
      col = FIRE.none;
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
      this.close();
      done();
    };
    const press = () => {
      if (state === 'all') {
        end();
        return;
      }
      if (state === 'fall') {
        land();
        return;
      }
      if (state === 'flare') {
        state = 'shown';
        show(got[i]);
        t = 1;
        return;
      }
      if (state === 'shown' && t > 0.25) next();
    };
    d.onclick = e => {
      if (e.target.closest('.skip')) {
        all();
        return;
      }
      press();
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
      const T = now / 1000,
        quick = many && i > 0 ? 1.7 : 1;
      if (Math.abs(cv.getBoundingClientRect().width - w) > 2) [w, h, q] = size();
      x.setTransform(q, 0, 0, q, 0, 0);
      flare = Math.max(0, flare - dt * (state === 'shown' ? 0.5 : 0.25));
      U.drawHall(x, w, h, T, 0.62 + flare * 0.9, state === 'flare' || state === 'shown' ? H[got[i].id].rank : null);
      if (state === 'fall') {
        const k = Math.min(1, (t * quick) / 1.25),
          y = h * (0.12 + 0.7 * k * k),
          X = w / 2 + Math.sin(k * 9) * 46 * (1 - k);
        x.save();
        x.translate(X, y);
        x.rotate(Math.sin(k * 9 + 0.8) * 0.7);
        x.fillStyle = '#efe6d2';
        x.beginPath();
        x.moveTo(0, -46);
        x.bezierCurveTo(18, -30, 17, 14, 2, 34);
        x.bezierCurveTo(-15, 16, -16, -26, 0, -46);
        x.fill();
        x.fillStyle = '#17120f';
        x.beginPath();
        x.moveTo(0, -46);
        x.bezierCurveTo(14, -28, 13, 12, 2, 34);
        x.bezierCurveTo(-2, 10, -3, -20, 0, -46);
        x.fill();
        x.strokeStyle = '#efe6d2';
        x.lineWidth = 2;
        x.beginPath();
        x.moveTo(0, -40);
        x.quadraticCurveTo(4, 0, -2, 54);
        x.stroke();
        x.restore();
        if (k >= 1) land();
      }
      if (state === 'flare' && t * quick > 0.75) {
        state = 'shown';
        t = 0;
        show(got[i]);
        tap.textContent = i < got.length - 1 ? 'Tap for the next' : 'Tap to go on';
      }
      if (
        state === 'shown' &&
        many &&
        i < got.length - 1 &&
        !got[i].fresh &&
        H[got[i].id].rank !== 'godbound' &&
        t > 1.3
      )
        next();
      for (const s of sparks) {
        s.t += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 190 * dt;
        x.globalAlpha = Math.max(0, 1 - s.t / s.l);
        x.fillStyle = s.c;
        x.fillRect(s.x, s.y, 3, 3);
      }
      x.globalAlpha = 1;
      for (let k = sparks.length - 1; k >= 0; k--) if (sparks[k].t > sparks[k].l) sparks.splice(k, 1);
    };
    next();
    requestAnimationFrame(loop);
  };
})();
