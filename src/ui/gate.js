/* gate.js: Utgard, the gate that stands across the road once all four halls burn. One giant comes out each week. He can't be beaten, only hit, and what counts is how hard.
   The room in the Hall tab shows him in the open gate, with the band at his feet. The fight itself is in main.js (toGate), its rules in engine/home.js. */
(() => {
  const LF = globalThis.LF,
    G = LF.game,
    E = LF.economy,
    H = LF.heroes,
    U = LF.ui,
    W = LF.home.giant,
    { ico, num, short } = U,
    S1 = Math.sin,
    WIDE = 1170,
    INK = '#170b1a',
    any = a => a[Math.floor(Math.random() * a.length)];
  /* how tall each figure stands in the open gate, in the painting. The cat and Skrymir are wider than they are high */
  const TALL = { skrymir: 262, logi: 316, hugi: 312, greycat: 236, elli: 322, host: 292 };
  const count = n =>
    n === 1 ? 'one feather' : `${['no', 'one', 'two', 'three', 'four', 'five'][n] || num(n)} feathers`;
  /* the light is behind them, so everybody's shadow lies towards us */
  const shade = (c, x, y, w, l) => {
    const g = c.createLinearGradient(0, y, 0, y + l);
    g.addColorStop(0, 'rgba(58,22,44,.62)');
    g.addColorStop(1, 'rgba(58,22,44,0)');
    const k = (x - 585) / 420;
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x - w, y);
    c.lineTo(x + w, y);
    c.lineTo(x + w * 1.5 + k * l, y + l);
    c.lineTo(x - w * 1.5 + k * l, y + l);
    c.fill();
  };
  const stand = (c, im, q, x, y, z, sy = 1) => {
    c.save();
    c.translate(x, y);
    c.scale(z, z * sy);
    c.drawImage(im, q[0], q[1], q[2], q[3], q[4], q[5], q[2], q[3]);
    c.restore();
  };
  function draw(h, t) {
    const { x: c, d, w } = h,
      S = LF.app.S,
      g = G.giantNow(S),
      k = w / WIDE,
      im = U.pic('gate'),
      Sc = LF.scene,
      calm = Sc.calm;
    c.setTransform(d * k, 0, 0, d * k, 0, 0);
    if (im) c.drawImage(im, 0, 0);
    else {
      c.fillStyle = '#3a2044';
      c.fillRect(0, 0, WIDE, 600);
    }
    /* the giant, breathing slowly, dark at the edges because the light is behind him */
    const D = LF.film[g.look]?.down,
      pic = Sc.picture(g.look);
    if (!pic) Sc.sheet(g.look);
    else {
      const a = D.idle1,
        z = (TALL[g.look] || 300) / a[3],
        up = S1(t * 0.9);
      shade(c, 585, 380, a[2] * z * 0.24, 152);
      if (!calm && D.idle2) {
        stand(c, pic, a, 585, 392, z, 1 + 0.008 * up);
        c.globalAlpha = 0.5 + 0.5 * up;
        stand(c, pic, D.idle2, 585, 392, z, 1 + 0.008 * up);
        c.globalAlpha = 1;
      } else stand(c, pic, a, 585, 392, z);
    }
    /* our own people, looking up at him */
    const who = Object.keys(S.board).sort((a, b) => S.board[b][0] - S.board[a][0]);
    who.forEach((id, n) => {
      const im = Sc.picture(id),
        F = LF.film[id];
      if (!im) {
        Sc.sheet(id);
        return;
      }
      const q = (F.up || F.down).idle1,
        z = (74 / 420) * (F.k ? 1 / F.k : 1),
        [x, y] = [585 + (n - (who.length - 1) / 2) * Math.min(62, 400 / who.length), 474 + (n % 2) * 22];
      shade(c, x, y - 2, 9, 54);
      stand(c, im, q, x, y, z, 1 + (calm ? 0 : 0.012 * S1(t * 2.1 + n * 1.7)));
    });
    /* two fires on legs beside the road */
    const F = LF.places.fires,
      b = F?.parts.brazier,
      fire = LF.place.fires;
    if (b && fire)
      for (const [x, y, s] of [
        [252, 470, 1],
        [918, 470, 2],
      ]) {
        const hh = 104,
          ww = (hh * b[2]) / b[3],
          o = c.createRadialGradient(x, y - 96, 6, x, y - 96, 150);
        o.addColorStop(0, `rgba(255,170,80,${0.4 + 0.05 * S1(t * 7 + s)})`);
        o.addColorStop(1, 'rgba(255,130,60,0)');
        c.save();
        c.globalCompositeOperation = 'lighter';
        c.fillStyle = o;
        c.fillRect(x - 150, y - 246, 300, 300);
        c.restore();
        c.drawImage(fire, b[0], b[1], b[2], b[3], x - ww / 2, y - hh, ww, hh);
        LF.place.flame(c, x, y - hh * 0.74, 112, t, s);
      }
    if (!calm) {
      c.fillStyle = '#fff6e0';
      for (let i = 0; i < 34; i++) {
        const f = (t * (0.05 + (i % 5) * 0.012) + i * 0.377) % 1,
          X = ((i * 197) % WIDE) + S1(t * 0.8 + i) * 22 - f * 40,
          Y = -10 + f * 560;
        c.globalAlpha = (Math.abs(X - 585) < 200 ? 0.9 : 0.5) * (1 - f * 0.5);
        c.beginPath();
        c.arc(X, Y, 2 + (i % 3) * 0.8, 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
    }
  }
  U.ROOMS.giant = {
    name: () => W.name,
    ico: 'gate',
    open: S => !!S.doors.giant,
    mark: S => S.doors.giant === 1 || S.giant.week !== G.week(),
    draw,
  };
  Object.assign(U, {
    giantRoom(p, S) {
      const g = G.giantNow(S),
        q = S.giant,
        first = q.week !== G.week(),
        now = first ? 0 : q.now,
        days = Math.max(1, Math.ceil((+G.monday(Date.now()) + 7 * 24 * G.HOUR - Date.now()) / (24 * G.HOUR))),
        P = E.giant;
      p.innerHTML = `<button class="btn fire big" id="togate">${q.tries ? 'Go up to the gate again' : 'Go up to the gate'}</button><p class="lead"><b>${g.name}</b><br>${g.before}</p>
      <div class="scores"><div><b>${now ? short(now) : '0'}</b><span>this week</span></div><div><b>${q.best ? short(q.best) : '0'}</b><span>your best</span></div></div>
      <p class="dim small">${W.rule}</p><p class="dim small">${first ? `The first go of the week brings ${count(P.week.feathers)} and ${P.week.marks} marks, however it ends.` : 'This week’s feathers are in.'} Every quarter you add to your best brings ${P.marks} marks, up to ${P.marks * P.most} at once. ${days === 1 ? 'The next one comes out tomorrow.' : `The next one comes out in ${days} days.`}</p>`;
      p.querySelector('#togate').onclick = () => LF.app.toGate();
    },
    /* ninety seconds are over, or the band is on its back */
    /* sum: who did what */
    gateDone(g, out, sum) {
      const R = W.results,
        line = LF.fill(any(R[!out.was && out.best ? 'first' : out.best ? 'best' : out.down ? 'down' : 'same']), {
          seconds: Math.round(out.seconds),
        }),
        pay = [
          ['feathers', out.feathers],
          ['marks', out.marks],
        ].filter(q => q[1]);
      const d = this.sheet(
        `<div class="pad result"><h2>${g.name}</h2><p class="huge ${out.best ? 'top' : ''}">${short(out.score)}</p><p class="dim small">${out.best ? (out.was ? `Your best was ${short(out.was)}.` : `In ${Math.round(out.seconds)} seconds.`) : `Your best is ${short(out.was)}.`}</p><p class="lead">${line}${out.best && out.was ? `<br>${g.best}` : ''}</p>${pay.length ? `<p class="pay">${pay.map(([k, n]) => `<span>${ico(k)}${num(n)}</span>`).join('')}</p>` : ''}<div class="row"><button class="btn dark grow" data-back>Back to the road</button><button class="btn fire grow" data-again>Go again</button></div></div>`,
        { mid: true, hold: true },
      );
      this.meter(d.querySelector('.result'), sum, '.row');
      d.querySelector('[data-back]').onclick = () => {
        this.close();
        LF.app.leaveGate();
      };
      d.querySelector('[data-again]').onclick = () => {
        this.close();
        LF.audio.play('tap');
        LF.app.walkUp();
      };
    },
  });
})();
