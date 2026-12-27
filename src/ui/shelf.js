/* shelf.js: the shelf by the door at Vaka, for whatever they fish out of the rivers. A board for each river with room for six things, and what Kraka writes about whichever is tapped.
   The sheet of things (assets/map/found.webp) is six across and four down: a river is a row, and its things stand in it in the order of the story's list. */
(() => {
  const LF = globalThis.LF,
    G = LF.game,
    U = LF.ui,
    { ico, short } = U,
    W = LF.home.shelf,
    S1 = Math.sin;
  /* in the painting: how wide it is, the upper edges of the four boards, and where the things stand on them */
  const WIDE = 1170,
    TALL = 660,
    BOARD = [148, 306, 464, 622],
    LEFT = 125,
    STEP = 184,
    SIZE = 151;
  const HALLS = LF.halls.map(h => h.id),
    all = HALLS.flatMap((hall, r) => G.finds(hall).map((t, i) => ({ t, hall, r, i }))),
    at = id => all.find(q => q.t.id === id),
    pic = n => LF.sail.pic(n);
  let since = 0, // when somebody tapped one of them
    top = 0, // how far down the painting is shown, where the screen is too low for all four boards
    still = null; // the wall with everything on it, drawn once for every new thing
  /* the wall and what stands on it. The fire is below on the left, so the shadows fall up and to the right */
  function paint(w, d, S) {
    const key = [w, d, Object.keys(S.found).length, !!U.pic('shelf'), !!pic('found')].join();
    if (still?.key === key) return still;
    const cv = document.createElement('canvas'),
      c = cv.getContext('2d'),
      k = (w * d) / WIDE,
      wall = U.pic('shelf'),
      sheet = pic('found');
    cv.width = w * d;
    cv.height = TALL * k;
    c.scale(k, k);
    if (wall) c.drawImage(wall, 0, 0, WIDE, TALL);
    else {
      c.fillStyle = '#3a2130';
      c.fillRect(0, 0, WIDE, TALL);
    }
    for (const { t, r, i } of all) {
      const x = LEFT + STEP * i,
        y = BOARD[r],
        have = !!S.found[t.id];
      c.fillStyle = have ? 'rgba(20,8,20,.4)' : 'rgba(255,226,176,.16)'; // an empty place has been dusted
      c.beginPath();
      c.ellipse(x, y + 1, have ? 52 : 34, 5, 0, 0, 7);
      c.fill();
      if (!have || !sheet) continue;
      c.save();
      c.shadowColor = 'rgba(18,6,20,.62)';
      c.shadowBlur = 9 * k;
      c.shadowOffsetX = 11 * k;
      c.shadowOffsetY = -7 * k;
      thing(c, r, i, x, y, SIZE);
      c.restore();
    }
    return (still = { key, cv });
  }
  const thing = (c, r, i, x, y, s) =>
    c.drawImage(pic('found'), i * 240, r * 240, 240, 240, x - s / 2, y - (s * 224) / 240, s, s);
  function draw(h, now, dt) {
    const { x: c, d, w } = h,
      k = w / WIDE,
      seen = Math.min(TALL, h.h / k),
      calm = LF.scene.calm,
      q = at(U.thing),
      to = q ? Math.max(0, Math.min(TALL - seen, BOARD[q.r] - 62 - seen / 2)) : 0;
    since ||= now;
    top = calm || !h.shown ? to : top + (to - top) * Math.min(1, (dt || 0.016) * 9);
    h.shown = true;
    c.setTransform(d * k, 0, 0, d * k, 0, -top * d * k);
    c.drawImage(paint(w, d, LF.app.S).cv, 0, 0, WIDE, TALL);
    if (q) {
      const x = LEFT + STEP * q.i,
        y = BOARD[q.r],
        g = c.createRadialGradient(x, y - 58, 8, x, y - 58, 118);
      g.addColorStop(0, `rgba(255,214,120,${calm ? 0.55 : 0.5 + 0.08 * S1(now * 2.4)})`);
      g.addColorStop(1, 'rgba(255,190,90,0)');
      c.fillStyle = g;
      c.fillRect(x - 118, y - 176, 236, 176);
      if (LF.app.S.found[q.t.id] && pic('found'))
        thing(c, q.r, q.i, x, y, SIZE * (calm ? 1.06 : 1.06 + 0.12 * Math.max(0, 1 - (now - since) * 3.4)));
    }
    if (calm) return;
    /* the fire flickers on the planks */
    const f = 0.1 + 0.03 * S1(now * 7.3) + 0.025 * S1(now * 11.9 + 1) + 0.02 * S1(now * 3.1),
      g = c.createRadialGradient(-60, 720, 40, -60, 720, 900);
    c.globalCompositeOperation = 'lighter';
    g.addColorStop(0, `rgba(255,150,60,${f * 1.7})`);
    g.addColorStop(1, 'rgba(255,120,50,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, WIDE, TALL);
    c.globalCompositeOperation = 'source-over';
  }
  U.ROOMS.shelf = {
    name: () => 'Shelf',
    ico: 'shelf',
    open: S => !!S.doors.shelf,
    mark: S => S.doors.shelf === 1,
    draw,
  };
  Object.assign(U, {
    /* one of the things as a small picture */
    small(id) {
      const { r, i } = at(id);
      return `<i class="thing" style="--c:${i};--r:${r}"></i>`;
    },
    /* what the map says when something has been fished out. The sixth from one river has a feather in it */
    foundNote({ t, hall, n, silver, feathers, all: full }) {
      this.thing = t.id;
      const last = n === G.finds(hall).length && `<em>${full ? W.full : W.halls[hall].six}</em>`,
        pay = `<small class="pay">${ico('silver')}${short(silver)}${feathers ? ico('feathers') + feathers : ''}<u>${n} of ${G.finds(hall).length}</u></small>`;
      return `${this.small(t.id)}<span><b>${t.name}</b><i>${G.aboutFind(LF.app.S, hall, t)}</i>${last || ''}${pay}</span>`;
    },
    shelfRoom(p, S) {
      const now = LF.cairn(S.stage),
        /* what lies in the river they are on */
        here = G.inWater(S, now.hall.id, S.best - S.stage + this.cairnIn(S.stage));
      if (!at(this.thing)) this.thing = Object.keys(S.found).at(-1) || all[0].t.id;
      const show = () => {
        const { t, hall } = at(this.thing),
          stop = LF.stops[hall][t.stop].name,
          river = LF.halls[HALLS.indexOf(hall)].name,
          have = !!S.found[t.id],
          been = S.best >= HALLS.indexOf(hall) * 50 + t.stop;
        const sum = G.foundIn(S, hall),
          of = G.finds(hall).length;
        p.innerHTML = `<div class="row about"><b class="grow">${have ? t.name : 'An empty place'}</b><small>${Object.keys(S.found).length} of ${all.length}</small></div>
      <p class="lead">${have ? G.aboutFind(S, hall, t) : been ? LF.fill(W.missed, { stop: `<b>${stop}</b>` }) : W.empty}</p>
      <p class="dim small">${have ? `From the water by ${stop}, on the way to ${river}. ` : been && !here.includes(t) ? `On the way to ${river}. They’ll pass it the next time they sail there. ` : ''}${sum === of ? `All ${of} from that river are here.` : sum ? `${sum} of ${of} from that river are here, and the last one brings a feather.` : ''}</p>
      ${here.length ? '<button class="btn dark" data-river>Look along the river</button>' : ''}`;
        const b = p.querySelector('[data-river]');
        if (b) b.onclick = () => LF.sail.browse();
      };
      show();
      p.parentNode.querySelector('.hearth').onclick = e => {
        const r = e.currentTarget.getBoundingClientRect(),
          x = ((e.clientX - r.left) / r.width) * WIDE,
          y = top + ((e.clientY - r.top) / r.width) * WIDE,
          row = BOARD.findIndex(b => y < b + 14),
          i = Math.max(0, Math.min(5, Math.round((x - LEFT) / STEP))),
          q = all.find(q => q.r === (row < 0 ? 3 : row) && q.i === i);
        LF.audio.play('tap');
        this.thing = q.t.id;
        since = 0;
        show();
      };
    },
  });
})();
