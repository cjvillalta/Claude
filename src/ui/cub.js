/* cub.js: the wolf cub's corner of the hall. One meal of silver a day, and he grows from a lapful to more than the hall can hold.
   He is drawn at four ages (cub1 to cub4). He sits up when he's hungry, eats, and sleeps it off. The boots he brings home stand in a row under the bench. */
(() => {
  const LF = globalThis.LF,
    G = LF.game,
    E = LF.economy,
    T = LF.text,
    U = LF.ui,
    { $, ico, num, short } = U,
    W = LF.home.cub,
    S1 = Math.sin,
    WIDE = 1170,
    INK = '#1a0f24';
  /* how high he stands in the painting, where, and where his mouth is when his head is down */
  const AT = [
    { h: 158, x: 566, y: 412, mouth: [-22, 52] },
    { h: 224, x: 580, y: 402, mouth: [-36, 60] },
    { h: 262, x: 640, y: 396, mouth: [-94, 48] },
    { h: 566, x: 850, y: 478, mouth: null },
  ];
  let ate = 0,
    poked = 0,
    coins = [];
  /* a boot, always a left one. The thirtieth thing he brings is a right one */
  function boot(c, x, y, i, right) {
    const col = right ? '#e0a83e' : ['#8a4a2c', '#5c3a4e', '#6e5230', '#7a3834'][(i * 7) % 4],
      z = 0.9 + ((i * 5) % 4) * 0.06;
    c.save();
    c.translate(x, y);
    c.scale(right ? -z : z, z);
    c.rotate(S1(i * 2.3) * 0.05);
    c.fillStyle = 'rgba(20,8,26,.35)';
    c.beginPath();
    c.ellipse(-4, 1, 22, 5, 0, 0, 7);
    c.fill();
    c.beginPath();
    c.moveTo(-6, -46);
    c.lineTo(13, -46);
    c.quadraticCurveTo(15, -22, 14, -1);
    c.lineTo(-20, -1);
    c.quadraticCurveTo(-29, -3, -26, -12);
    c.quadraticCurveTo(-20, -19, -8, -20);
    c.closePath();
    c.fillStyle = col;
    c.fill();
    c.lineWidth = 3;
    c.strokeStyle = INK;
    c.lineJoin = 'round';
    c.stroke();
    c.fillStyle = 'rgba(255,220,170,.22)';
    c.fillRect(-3, -40, 5, 22);
    c.beginPath();
    for (let k = 0; k <= 6; k++) c.lineTo(-9 + k * 4.2, -44 + (k % 2 ? 6 : 0));
    c.lineTo(16, -54);
    c.lineTo(-9, -54);
    c.closePath();
    c.fillStyle = '#efe1c8';
    c.fill();
    c.lineWidth = 2.4;
    c.stroke();
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-25, -5);
    c.lineTo(14, -5);
    c.stroke();
    c.restore();
  }
  function bowl(c, x, y, front) {
    c.lineWidth = 3;
    c.strokeStyle = INK;
    if (!front) {
      c.beginPath();
      c.ellipse(x, y, 44, 12, 0, 0, 7);
      c.fillStyle = '#5a3222';
      c.fill();
      c.stroke();
      for (let i = 0; i < 9; i++) {
        c.beginPath();
        c.ellipse(x + ((i * 17) % 58) - 29, y - 1 + ((i * 5) % 8) - 4, 8, 3.6, 0, 0, 7);
        c.fillStyle = i % 2 ? '#e8ecf6' : '#b9c2da';
        c.fill();
        c.lineWidth = 1.4;
        c.stroke();
      }
      return;
    }
    c.beginPath();
    c.moveTo(x - 44, y);
    c.quadraticCurveTo(x - 34, y + 27, x - 18, y + 28);
    c.lineTo(x + 18, y + 28);
    c.quadraticCurveTo(x + 34, y + 27, x + 44, y);
    c.quadraticCurveTo(x, y + 21, x - 44, y);
    c.closePath();
    c.fillStyle = '#a5633a';
    c.fill();
    c.lineWidth = 3;
    c.stroke();
  }
  function draw(h, t) {
    const { x: c, d, w } = h,
      S = LF.app.S,
      k = w / WIDE,
      im = U.pic('den'),
      size = Math.max(1, G.cubSize(S)),
      id = 'cub' + size,
      pic = LF.scene.picture(id),
      F = LF.film[id]?.down,
      A = AT[size - 1],
      calm = LF.scene.calm,
      now = performance.now() / 1000;
    c.setTransform(d * k, 0, 0, d * k, 0, 0);
    if (im) c.drawImage(im, 0, 0);
    else {
      c.fillStyle = '#4a2a34';
      c.fillRect(0, 0, WIDE, 600);
    }
    if (!pic) {
      LF.scene.sheet(id);
      return;
    }
    /* snow blows in at the door, unless he fills it */
    if (!calm) {
      c.fillStyle = '#f4f7ff';
      for (let i = 0; i < 16; i++) {
        const f = (t * (0.1 + (i % 4) * 0.02) + i * 0.37) % 1,
          X = 985 - f * 250 + S1(t + i) * 12,
          Y = 80 + ((i * 61) % 200) + f * 200;
        if (Y > 372) continue;
        c.globalAlpha = 0.7 * (1 - f);
        c.beginPath();
        c.arc(X, Y, 2 + (i % 3), 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
    }
    const boots = Math.min(11, S.cub.boots),
      right = S.cub.gifts >= E.cub.rightBoot;
    for (let i = 0; i < boots; i++) boot(c, 74 + i * 33, 384 - (i % 2) * 7, i);
    if (right) boot(c, 74 + boots * 33 + 14, 384, 1, true);
    const since = ate ? now - ate : 99,
      eating = since < 5.2,
      hungry = G.cubHungry(S),
      act = eating ? 'eat' : hungry || !F.sleep1 || S.cub.meals >= G.cubGrown ? 'idle' : 'sleep',
      f =
        act === 'eat'
          ? Math.floor(t * 5.5) % 2
          : act === 'idle'
            ? S1(t * 1.7) + S1(t * 0.7 + 1) > 0.7
              ? 1
              : 0
            : S1(t * 1.15) > 0
              ? 1
              : 0;
    const q = F[act + (f + 1)] || F[act + 1],
      z = A.h / F.idle1[3],
      jump = Math.max(0, 1 - (now - poked) / 0.5),
      sy = 1 + (calm ? 0 : act === 'sleep' ? 0.01 * S1(t * 1.15) : 0.006 * S1(t * 2.4)) + 0.06 * S1(jump * Math.PI),
      at = A.mouth && [A.x + A.mouth[0], A.y + A.mouth[1]];
    if (size < 4) {
      c.fillStyle = 'rgba(40,16,46,.28)';
      c.beginPath();
      c.ellipse(A.x, A.y + 4, A.h * (size === 3 ? 0.8 : 0.42), A.h * 0.11, 0, 0, 7);
      c.fill();
    }
    if (eating && at) bowl(c, ...at);
    c.save();
    c.translate(A.x, A.y - 16 * S1(jump * Math.PI));
    c.scale(z, z * sy);
    c.drawImage(pic, q[0], q[1], q[2], q[3], q[4], q[5], q[2], q[3]);
    c.restore();
    if (eating && at) bowl(c, ...at, true);
    /* silver that didn't quite make it */
    if (eating && !calm && Math.random() < 0.14)
      coins.push({
        x: at ? at[0] : 640,
        y: at ? at[1] - 8 : 470,
        vx: (Math.random() - 0.5) * 260,
        vy: -190 - Math.random() * 130,
        t: now,
      });
    coins = coins.filter(o => now - o.t < 1.1);
    for (const o of coins) {
      const a = now - o.t;
      c.globalAlpha = Math.min(1, (1.1 - a) * 3);
      c.fillStyle = '#e8ecf6';
      c.strokeStyle = INK;
      c.lineWidth = 1.8;
      c.beginPath();
      c.ellipse(o.x + o.vx * a, o.y + o.vy * a + 480 * a * a, 8, 8 * Math.abs(S1(a * 14)) + 1, 0, 0, 7);
      c.fill();
      c.stroke();
      c.globalAlpha = 1;
    }
    if (act === 'sleep' && !calm) {
      c.font = '800 34px Grenze, serif';
      c.fillStyle = '#fff3da';
      for (let i = 0; i < 3; i++) {
        const f = (t * 0.28 + i / 3) % 1;
        c.globalAlpha = S1(f * Math.PI) * 0.8;
        c.fillText('z', A.x - A.h * 0.1 + 60 * f + S1(t + i) * 6, A.y - A.h * 0.72 - f * 90);
      }
      c.globalAlpha = 1;
    }
  }
  /* what a player types stays short and can't hold anything that would break the page */
  U.clean = (s, n) =>
    String(s)
      .replace(/[<>&"\u0000-\u001f]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, n);
  U.ROOMS.cub = {
    name: S => LF.saga.cubName(S),
    ico: 'wolf',
    open: S => !!S.doors.cub,
    mark: S => S.doors.cub === 1 || (G.cubHungry(S) && S.silver >= G.cubMeal(S)),
    draw,
  };
  Object.assign(U, {
    cubRoom(p, S) {
      const size = G.cubSize(S),
        here = W.sizes[size - 1],
        next = W.sizes[size],
        full = S.cub.meals >= G.cubGrown,
        hungry = G.cubHungry(S),
        cub = LF.saga.cubName(S),
        steps = E.cub.sizes.map(s => s.meals),
        gifts = S.cub.gifts;
      p.innerHTML = `${full ? `<p class="lead">${W.full}</p>` : `<button class="btn fire big" id="meal">${hungry ? `Feed ${cub} ${ico('silver')} <span id="cost"></span>` : 'He’s eaten for today'}</button>`}
      <div class="meals" role="img" aria-label="${S.cub.meals} of ${G.cubGrown} meals">${Array.from({ length: G.cubGrown }, (_, i) => `<i class="${i < S.cub.meals ? 'on' : ''} ${steps.includes(i + 1) ? 'step' : ''}"></i>`).join('')}</div>
      <p class="lead"><b>${here ? here.name : 'Not a lapful yet'}</b>${here ? `<br>${here.line}` : ''}</p>
      <p class="dim small">${size ? `Because of him the band can stay out ${G.cubHours(S)} ${G.cubHours(S) === 1 ? 'hour' : 'hours'} longer.` : 'One meal a day. The bigger he gets, the longer the band can stay out.'} ${next ? `${next.atMeal - S.cub.meals === 1 ? 'One more meal' : `${next.atMeal - S.cub.meals} more meals`} and it’s ${next.moreHoursAway === 1 ? 'an hour' : next.moreHoursAway + ' hours'}.` : ''}</p>
      ${gifts ? `<div class="box"><h3>What he’s brought</h3><p class="dim small">${gifts === 1 ? 'One thing' : num(gifts) + ' things'} so far, ${S.cub.boots ? `${S.cub.boots === 1 ? 'one of them a boot. A left one.' : num(S.cub.boots) + ' of them boots. All left ones.'}` : 'and no boots yet.'}${gifts >= E.cub.rightBoot ? ' And one that isn’t.' : ''}</p></div>` : ''}
      <div class="box"><h3>His name</h3>${S.cub.name ? '' : `<p class="dim small">${W.naming.asks}</p>`}<div class="row field"><input id="cubname" class="grow" maxlength="14" autocomplete="off" spellcheck="false" aria-label="His name" value="${cub}"><button class="btn dark" id="naming">Write it down</button></div></div>`;
      const b = $('#meal');
      if (b)
        b.onclick = () => {
          const got = G.feedCub(S);
          if (!got) return;
          ate = performance.now() / 1000;
          LF.audio.play('feed');
          LF.services.haptic('light');
          LF.services.track('cub_fed', { meals: S.cub.meals });
          if (got.grew) {
            const s = W.sizes[got.grew - 1];
            LF.audio.play('win');
            this.kraka(`<b>${s.name}</b><br>${s.line}`, { now: true });
            LF.saga.write(S, `${cub} has grown. ${s.line}`, 'cub');
          } else this.kraka(got.full ? W.full : LF.saga.say(S, 'cub_fed', { cub }), { now: true });
          if (S.choices.brightholt === 'settle' && S.cub.meals > 1)
            LF.app.once('grandmother', () => this.kraka(W.afterSettle));
          LF.app.changed();
          this.build();
        };
      const keep = () => {
        const n = U.clean($('#cubname').value, 14) || W.naming.default;
        S.cub.name = n;
        LF.audio.play('place');
        const l = LF.fill(W.naming.done, { cub: n });
        this.kraka(l, { now: true });
        LF.app.changed();
        this.build();
      };
      $('#naming').onclick = keep;
      $('#cubname').onkeydown = e => {
        e.stopPropagation();
        if (e.key === 'Enter') keep();
      };
      p.parentNode.querySelector('.hearth').onclick = () => {
        poked = performance.now() / 1000;
        LF.audio.play('tap');
        LF.services.haptic('light');
      };
    },
  });
  const was = U.tick.hall;
  U.tick.hall = function (S) {
    was.call(this, S);
    if (this.room !== 'cub') return;
    const b = $('#meal'),
      c = $('#cost');
    if (c) {
      const m = short(G.cubMeal(S));
      if (c.textContent !== m) c.textContent = m;
      b.disabled = S.silver < G.cubMeal(S);
    } else if (b) {
      b.disabled = !G.cubHungry(S);
      if (!b.disabled) this.build();
    }
  };
})();
