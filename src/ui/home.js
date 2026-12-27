/* home.js: the Hall tab. The longfire is there from the start; the harbour, the cub and the weekly giant each get a room of their own once they open.
   A room is a painting that moves at the top of the drawer and its buttons underneath. The fire's room is in panels.js and hearth.js. */
(() => {
  const LF = globalThis.LF,
    G = LF.game,
    E = LF.economy,
    H = LF.heroes,
    T = LF.text,
    U = LF.ui,
    { $, el, ico, pct, num, short, face, colours } = U,
    S1 = Math.sin,
    W = LF.home;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
    lerp = (a, b, t) => a + (b - a) * t,
    WIDE = 1170,
    pics = {};
  /* a painting from assets/scenes, fetched when its room is first opened */
  const pic = n => {
    let im = pics[n];
    if (!im) {
      im = pics[n] = new Image();
      im.src = `assets/scenes/${n}.webp`;
    }
    return im.complete && im.naturalWidth ? im : null;
  };
  /* how long something still takes: 5 h 20 min, 12 min, 40 s */
  const span = ms => {
    const s = Math.max(1, Math.ceil(ms / 1000)),
      m = Math.ceil(s / 60);
    return s < 60 ? `${s} s` : m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} h`;
  };
  const HOURS = [
      'no',
      'one',
      'two',
      'three',
      'four',
      'five',
      'six',
      'seven',
      'eight',
      'nine',
      'ten',
      'eleven',
      'twelve',
    ],
    words = n => HOURS[n] || num(n),
    tide = E.harbour.tide >= 1 ? `${words(E.harbour.tide)} hours` : `${words(Math.round(E.harbour.tide * 60))} minutes`;

  /* ---------- the harbour ---------- */
  /* one frame of the boats' picture, and where people sit in it. AT: where a boat lies at the jetty, in the painting. FAR: where it is halfway through its tide */
  const BOAT = {
      w: 440,
      h: 420,
      mid: [206, 300],
      seats: [
        [167, 300],
        [91, 300],
        [236, 272],
      ],
      pot: [320, 216],
      bow: [375, 226],
    },
    AT = [
      [226, 400],
      [584, 406],
      [938, 398],
    ],
    FAR = [
      [520, 184],
      [700, 181],
      [905, 183],
    ],
    POST = [
      [86, 398],
      [432, 398],
      [778, 398],
    ];
  /* somebody sitting down, cut off at the hull */
  const sitter = (c, id, x, y, K, t) => {
    const im = LF.scene.picture(id),
      d = LF.film[id];
    if (!im) LF.scene.sheet(id);
    if (!im || !d) return;
    const v = d.down || d.up,
      n = v.front1 || v.idle1,
      k = d.k || 1,
      cut = 0.7,
      by = S1(t * 1.9 + x) * 1.6;
    c.save();
    c.translate(x, y + by);
    c.scale(K, K);
    c.drawImage(im, n[0], n[1], n[2], n[3] * cut, n[4], n[5] + (n[3] / k) * (1 - cut), n[2] / k, (n[3] / k) * cut);
    c.restore();
  };
  function boatAt(c, im, i, x, y, z, who, t, flip) {
    const calm = LF.scene.calm,
      bob = calm ? 0 : S1(t * 1.25 + i * 2.1) * 3.4 * z,
      roll = calm ? 0 : S1(t * 0.93 + i * 1.7) * 0.016,
      [mx, my] = BOAT.mid;
    c.save();
    c.translate(x, y + bob);
    c.rotate(roll);
    c.scale(flip ? -z : z, z);
    c.translate(-mx, -my);
    c.drawImage(im, i * BOAT.w, 0, BOAT.w, BOAT.h, 0, 0, BOAT.w, BOAT.h);
    who
      .map((id, n) => [id, BOAT.seats[n]])
      .filter(q => q[1])
      .sort((a, b) => a[1][1] - b[1][1])
      .forEach(([id, s]) => sitter(c, id, s[0], s[1], 0.3, t));
    c.drawImage(im, i * BOAT.w, BOAT.h, BOAT.w, BOAT.h, 0, 0, BOAT.w, BOAT.h);
    c.restore();
  }
  const place = (list, n) => (list.length === 1 ? 1 : n); // a single boat lies in the middle
  function drawHarbour(h, t) {
    const { x: c, d, w } = h,
      k = w / WIDE,
      S = LF.app.S,
      im = pic('harbour'),
      boats = pic('boats');
    c.setTransform(d * k, 0, 0, d * k, 0, 0);
    if (!im) {
      c.fillStyle = '#17304e';
      c.fillRect(0, 0, WIDE, 600);
      return;
    }
    c.drawImage(im, 0, 0);
    if (!boats) return;
    const list = G.fleet(S),
      q = list.map((i, n) => ({ i, n: place(list, n), ...G.boat(S, i) })),
      calm = LF.scene.calm;
    /* light on the water, and the lantern */
    c.fillStyle = '#fff2cf';
    for (let i = 0; i < 26 && !calm; i++) {
      const a = S1(t * (1.1 + (i % 5) * 0.23) + i * 1.9);
      if (a < 0.2) continue;
      const Y = 196 + ((i * 53) % 230);
      c.globalAlpha = (a - 0.2) * 0.75;
      const X = 700 + S1(i * 7.7) * (60 + (Y - 190) * 1.5),
        l = 5 + (Y - 190) * 0.06;
      c.beginPath();
      c.ellipse(X, Y, l, 1.3 + l * 0.07, 0, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
    const g = c.createRadialGradient(1080, 320, 6, 1080, 320, 190);
    g.addColorStop(0, `rgba(255,190,96,${0.46 + 0.04 * S1(t * 6.3) + 0.03 * S1(t * 15)})`);
    g.addColorStop(1, 'rgba(255,150,60,0)');
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = g;
    c.fillRect(880, 130, 290, 380);
    c.restore();
    /* boats at sea sail out to the middle of their tide and back again */
    for (const b of q)
      if (b.state === 'out') {
        const f = 1 - b.left / (E.harbour.tide * G.HOUR),
          far = Math.min(1, S1(Math.PI * clamp(f, 0.012, 0.988)) * 2.6) ** 0.62,
          back = f > 0.5,
          [ax, ay] = AT[b.n],
          [fx, fy] = FAR[b.n],
          z = lerp(0.8, 0.105, far);
        boatAt(
          c,
          boats,
          b.i,
          lerp(ax, fx + (back ? 40 : 0) + (f - 0.5) * 90, far),
          lerp(ay, fy + 2, far),
          z,
          far < 0.8 ? b.who : [],
          t,
          back,
        );
      }
    for (const b of q)
      if (b.state !== 'out') {
        const [X, Y] = AT[b.n],
          [px, py] = POST[b.n],
          bx = X + (44 - BOAT.mid[0]) * 0.8,
          by = Y + (284 - BOAT.mid[1]) * 0.8;
        if (b.state === 'in') {
          const o = c.createRadialGradient(X, Y - 40, 10, X, Y - 40, 230);
          o.addColorStop(0, `rgba(255,226,150,${0.34 + 0.08 * S1(t * 3)})`);
          o.addColorStop(1, 'rgba(255,200,110,0)');
          c.fillStyle = o;
          c.fillRect(X - 240, Y - 270, 480, 330);
        }
        boatAt(c, boats, b.i, X, Y, 0.8, b.who, t);
        c.strokeStyle = '#1a0f24';
        c.lineWidth = 5;
        const rope = () => {
          c.beginPath();
          c.moveTo(bx + 6, by);
          c.quadraticCurveTo((bx + px) / 2, Math.max(by, py) + 26, px, py + 14);
          c.stroke();
        };
        rope();
        c.strokeStyle = '#e0bc84';
        c.lineWidth = 2.6;
        rope();
      }
  }

  /* ---------- rooms ---------- */
  const ROOMS = {
    fire: {
      name: () => 'The fire',
      ico: 'hall',
      open: () => true,
      mark: S => S.embers >= G.fireCost(S) || G.hourReady(S) || U.burnNow(S),
      left: S => [`Level ${S.fire}`, 'The longfire at Vaka'],
      right: S => [`${Object.keys(S.choices).length} of 8`, 'lamps lit'],
      draw: (h, t, dt) => U.drawFire(h, t, dt),
    },
    harbour: {
      name: () => 'Harbour',
      ico: 'boat',
      open: S => G.fleet(S).length > 0,
      mark: S => S.doors.harbour === 1 || G.fleet(S).some(i => ['in', 'ready'].includes(G.boat(S, i).state)),
      draw: drawHarbour,
    },
  };
  Object.assign(U, {
    span,
    ROOMS,
    span,
    pic,
    roomMark: S => Object.values(ROOMS).some(r => r.open(S) && r.mark(S)),
    hall(p, S) {
      const open = Object.keys(ROOMS).filter(k => ROOMS[k].open(S));
      if (!open.includes(this.room)) this.room = 'fire';
      if (S.doors[this.room] === 1) S.doors[this.room] = 2;
      const R = ROOMS[this.room],
        L = R.left?.(S),
        Q = R.right?.(S),
        side = (q, c) => (q ? `<div class="lv ${c}"><b>${q[0]}</b><span>${q[1]}</span></div>` : '');
      p.innerHTML = `<div class="hearth" data-room="${this.room}"><canvas></canvas>${side(L, '')}${side(Q, 'right')}</div>${open.length > 1 ? `<div class="rooms${open.length > 3 ? ' many' : ''}" role="tablist">${open.map(k => `<button role="tab" data-room="${k}" aria-selected="${k === this.room}">${ico(ROOMS[k].ico)}<span>${ROOMS[k].name(S)}</span><em ${k !== this.room && ROOMS[k].mark(S) ? '' : 'hidden'}></em></button>`).join('')}</div>` : ''}<div class="room"></div>`;
      for (const b of p.querySelectorAll('.rooms button'))
        b.onclick = () => {
          LF.audio.play('tap');
          this.room = b.dataset.room;
          this.build(true);
        };
      this[this.room + 'Room'](p.querySelector('.room'), S);
      this.hearth = this.canvas(p.querySelector('.hearth canvas'));
    },
    canvas(cv) {
      const b = cv.getBoundingClientRect(),
        q = Math.min(2, devicePixelRatio || 1);
      cv.width = b.width * q;
      cv.height = b.height * q;
      return { x: cv.getContext('2d'), d: q, w: b.width, h: b.height, cv };
    },
    /* the moving painting of the smithy, or of whichever room is open */
    drawHearth(t, dt) {
      const h = this.hearth;
      if (h && !this.hidesAll) (h.draw || ROOMS[this.room].draw)(h, t, dt);
    },

    /* ---------- boats: tap somebody on the bench to put them in the first boat with room, tap them again to take them out ---------- */
    harbourRoom(p, S) {
      const now = Date.now(),
        list = G.fleet(S),
        seat = (id, i) =>
          id
            ? `<button class="seat" data-off="${i}" data-id="${id}" style="${colours(id)};background-image:url(${face(id)})" aria-label="${H[id].short}"></button>`
            : '<i class="seat"></i>';
      const gain = who => {
        const q = who.reduce(
          (a, id) => {
            const b = G.brings(S, id);
            return { iron: a.iron + b.iron, marks: a.marks + b.marks };
          },
          { iron: 0, marks: 0 },
        );
        return `${q.iron >= 1 ? `<span>${ico('iron')}${short(q.iron)}</span>` : ''}${q.marks >= 1 ? `<span>${ico('marks')}${short(q.marks)}</span>` : ''}`;
      };
      const off = G.owned(S).filter(id => !S.board[id]),
        free = off.filter(
          id =>
            !G.atSea(S, id) &&
            !list.some(i => {
              const b = G.boat(S, i);
              return b.state === 'ready' && b.who.includes(id);
            }),
        ),
        first = S.boatDay !== G.dayOf(now),
        room = list.some(i => {
          const b = G.boat(S, i);
          return (b.state === 'empty' || b.state === 'ready') && b.who.length < E.harbour.seats;
        });
      p.innerHTML = `<div class="boats">${list
        .map(i => {
          const b = G.boat(S, i, now),
            q = W.harbour.boats[i],
            who = [...b.who, null, null, null].slice(0, 3);
          return `<div class="boat" data-state="${b.state}" data-i="${i}"><div class="row"><b class="grow">${q.name}</b><small data-left></small></div>${b.state === 'empty' ? `<p class="dim small">${q.note}</p>` : ''}<div class="row"><div class="seats">${who.map(id => seat(id, b.state === 'ready' ? i : '')).join('')}</div><div class="gains grow">${gain(b.who)}</div>${{ empty: '<button class="btn dark" disabled>Send out</button>', ready: `<button class="btn" data-go="${i}">Send out</button>`, out: `<button class="btn dark" data-back="${i}">Call back</button>`, in: `<button class="btn fire" data-unload="${i}">Unload</button>` }[b.state]}</div></div>`;
        })
        .join(
          '',
        )}</div>${list.filter(i => G.boat(S, i, now).state === 'ready').length > 1 ? '<button class="btn big" id="allout">Send them all out</button>' : ''}
      <div class="box"><h3>On the bench</h3>${
        free.length
          ? `<div class="crew">${free
              .map(id => {
                const w = E.harbour.brings[H[id].calling];
                return `<button data-on="${id}" style="${colours(id)}" ${room ? '' : 'disabled'} aria-label="${H[id].short} into a boat"><i style="background-image:url(${face(id)})"></i><b>${H[id].short}</b><small>${w.iron ? ico('iron') : ''}${w.marks ? ico('marks') : ''}</small></button>`;
              })
              .join('')}</div>`
          : `<p class="dim small">${off.length ? 'Everybody who isn’t on the board is in a boat.' : 'Nobody. Everyone you have is on the board.'}</p>`
      }
      <p class="dim small">A boat is gone for one tide, ${tide}, and waits at the jetty until you come. ${first ? 'The first one home today has a feather in it.' : 'Today’s feather is in. The next one comes tomorrow.'}</p></div>`;
      const redo = () => {
          LF.app.changed();
          this.build();
        },
        say = (h, o) => h && this.kraka(h, { now: true, ...o });
      for (const b of p.querySelectorAll('[data-on]'))
        b.onclick = () => {
          const i = list.find(i => {
            const q = G.boat(S, i);
            return (q.state === 'empty' || q.state === 'ready') && q.who.length < E.harbour.seats;
          });
          if (i !== undefined && G.aboard(S, i, b.dataset.on)) {
            LF.audio.play('place');
            redo();
          }
        };
      for (const b of p.querySelectorAll('.seat[data-id]'))
        b.onclick = () => {
          const i = b.dataset.off;
          if (i !== '' && G.aboard(S, +i, b.dataset.id)) {
            LF.audio.play('tap');
            redo();
          }
        };
      const send = ids => {
          let last = null;
          for (const i of ids) {
            const who = G.boat(S, i).who.slice();
            if (!G.sail(S, i)) continue;
            last = [i, who];
            LF.services.track('boat_out', { boat: i, crew: who.length });
          }
          if (!last) return;
          LF.audio.play('place');
          say(LF.saga.boatOut(S, ...last));
          redo();
        },
        every = $('#allout');
      if (every) every.onclick = () => send(list.filter(i => G.boat(S, i).state === 'ready'));
      for (const b of p.querySelectorAll('[data-go]')) b.onclick = () => send([+b.dataset.go]);
      for (const b of p.querySelectorAll('[data-back]'))
        b.onclick = () => {
          const i = +b.dataset.back,
            who = G.boat(S, i).who.slice();
          if (!G.callBack(S, i)) return;
          LF.audio.play('tap');
          say(LF.fill(W.harbour.early, { boat: W.harbour.boats[i].name, hero: H[who[0]].short }));
          redo();
        };
      for (const b of p.querySelectorAll('[data-unload]')) b.onclick = () => this.unload(+b.dataset.unload);
      p.parentNode.querySelector('.hearth').onclick = e => {
        const r = e.currentTarget.getBoundingClientRect(),
          x = ((e.clientX - r.left) / r.width) * WIDE;
        const i = list.find((i, n) => Math.abs(AT[place(list, n)][0] - x) < 170 && G.boat(S, i).state === 'in');
        if (i !== undefined) this.unload(i);
      };
    },
    /* a note for every boat that comes in while the player is here */
    bell(S) {
      const now = G.boatsIn(S);
      if (this.rung && !(this.tab === 'hall' && this.room === 'harbour'))
        for (const i of now)
          if (!this.rung.includes(i))
            this.toast(null, `<b>${W.harbour.boats[i].name} is in</b><br>It’s at the jetty, behind the hall.`);
      this.rung = now;
    },
    unload(i) {
      const S = LF.app.S,
        q = G.unload(S, i);
      if (!q) return;
      LF.audio.play('purse');
      LF.services.track('boat_in', { boat: i, feathers: q.feathers });
      const l = LF.saga.boatIn(S, q);
      LF.saga.write(S, l, 'boat');
      this.kraka(
        `${l}<br><b class="pay">${q.iron >= 1 ? ico('iron') + short(q.iron) : ''}${q.marks >= 1 ? ico('marks') + short(q.marks) : ''}${q.feathers ? ico('feathers') + q.feathers : ''}</b>`,
        { now: true },
      );
      LF.app.changed();
      this.build();
    },
  });
  /* the clock on every boat, and a rebuild the moment one comes in */
  U.tick.hall = function (S) {
    if (this.room === 'harbour') {
      let redo = false;
      for (const b of document.querySelectorAll('.boat')) {
        const q = G.boat(S, +b.dataset.i),
          t = q.state === 'out' ? `Back in ${span(q.left)}` : q.state === 'in' ? 'At the jetty' : '';
        const l = b.querySelector('[data-left]');
        if (l.textContent !== t) l.textContent = t;
        if (b.dataset.state !== q.state) redo = true;
      }
      if (redo) this.build();
    }
    if (this.room !== 'fire') return;
    const f = $('#feed'),
      all = $('#feedall');
    if (f) f.disabled = S.embers < G.fireCost(S);
    if (all) {
      const q = G.fed(S),
        words = `To level ${q.fire}`;
      all.hidden = q.up < 2;
      if (all.textContent !== words) all.textContent = words;
    }
    // Kraka has counted, or counted anew
    const again = $('.again'),
      sum = U.ahead(S);
    if (again && sum && again.dataset.sum !== JSON.stringify(sum)) {
      if (sum.worth !== again.classList.contains('now')) this.build();
      else U.road(again, sum);
    }
    const d = $('#hourtext');
    if (d) d.textContent = U.hourText(S);
  };
})();
