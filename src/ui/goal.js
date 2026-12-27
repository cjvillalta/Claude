/* goal.js: the plate at the top while the band earns a stop or more behind whoever beat them. It says who is waiting for them, what is missing, and how long that takes at the pace they are going now.
   What is missing is counted in wall.js (watch and search). A tap on the plate does what helps: it raises them, or sends them, or opens the board, or brings Kraka's advice. */
(() => {
  const LF = globalThis.LF,
    G = LF.game,
    E = LF.economy,
    U = LF.ui,
    T = LF.text,
    { $, ico, cairnIn } = U,
    LAST = 6, // the pace is read off so many wins
    LONG = 300; // when it takes more seconds than this, Kraka says that they earn without the player as well
  /* where a face is when it isn't on somebody's shoulders: its middle and how large a square to cut out, in the figure's own measure */
  const FACE = {
    regin: [-21, -81, 120],
    fjalar: [-136, -262, 135],
    barrowfire: [0, -82, 130],
    sealouse: [-36, 41, 130],
  };
  /* the square around a figure's face. People have hands (L), beasts have a muzzle (tip) */
  const around = (id, k, [, , , h, , top, { head, chest, tip, L }]) => {
    if (FACE[id]) return FACE[id];
    let [x, y] = head,
      s;
    if (L) {
      s = 1.55 * (chest[1] - y);
      x -= 0.2 * (x - chest[0]);
      y += 0.42 * (chest[1] - y);
    } else {
      s = Math.max(2.6 * Math.hypot(tip[0] - x, tip[1] - y), (0.3 * h) / k);
      x += 0.3 * (tip[0] - x);
      y += 0.3 * (tip[1] - y);
    }
    return [x, Math.max(y, top + 0.42 * s), s];
  };

  Object.assign(U, {
    age: 0, // seconds the fights have been going on the screen
    wins: [], // when the last ones were won, on that clock
    winsAt: 1, // and at what speed
    goalIs: '',
    goalOf: 0, // whose face is on the plate: the stop they stand at

    /* the face of somebody who is on the board, or was, on a small square picture. False while their figure is still being fetched */
    faceOn(canvas, id) {
      const im = LF.scene.picture(id),
        F = LF.film[id],
        q = F?.down?.idle1;
      if (!im || !q) {
        LF.scene.sheet(id);
        return false;
      }
      const c = canvas.getContext('2d'),
        k = F.k || 1,
        [x, y, s] = around(id, k, q),
        z = canvas.width / s;
      c.clearRect(0, 0, canvas.width, canvas.height);
      c.imageSmoothingQuality = 'high';
      c.drawImage(
        im,
        q[0],
        q[1],
        q[2],
        q[3],
        (q[4] - x + s / 2) * z,
        (q[5] - y + s / 2) * z,
        (q[2] / k) * z,
        (q[3] / k) * z,
      );
      return true;
    },

    /* a fight has been won while they earn: one more for the pace */
    beat() {
      if (!this.behind) return;
      this.wins.push(this.age);
      if (this.wins.length > LAST) this.wins.shift();
    },
    /* in how many seconds they have earned so much silver, if they go on winning stage n as quickly as now. The Wolf's Hour counts for as long as it lasts */
    until(S, silver, n) {
      const w = this.wins,
        each = w.length > 1 ? (w.at(-1) - w[0]) / (w.length - 1) : E.timing.clear / LF.app.speed(),
        one = LF.stageRow(n).silver * G.silverBonus(S),
        hour = G.hourLeft(S) / 1000,
        rich = one * E.wolfsHour.times,
        fast = Math.ceil(silver / rich) * each,
        all = !hour
          ? Math.ceil(silver / one) * each
          : fast <= hour
            ? fast
            : hour + Math.ceil((silver - (hour / each) * rich) / one) * each;
      return Math.max(1, all - (w.length ? Math.min(each, this.age - w.at(-1)) : 0));
    },

    /* what is missing before whoever beat them falls. way: ready (nothing), pay (the silver is there, they only have to be raised), move (another line-up wins), burn (it is faster to start over, and Kraka has said so),
       count (she is still counting), far (levels alone won't do it), cap (the fire doesn't let them so high) or levels (silver, for so many levels). would: they would win as they are, or once they are raised. part: how much of the silver has come in since they came back from there, 0 to 1 */
    aim(S) {
      const room = Math.min(...Object.keys(S.board).map(id => G.cap(S) - S.heroes[id].lv)),
        levels = !this.ready && this.lacks > 0 && this.lacks <= room,
        silver = levels ? Math.max(0, G.costAll(S, this.lacks) - S.silver) : 0,
        would = this.ready || (levels && !silver),
        way = this.ready
          ? 'ready'
          : would
            ? 'pay'
            : this.found
              ? 'move'
              : this.burnt === S.wall && this.burnNow(S) && this.aheadWords(this.ahead(S)).shows
                ? 'burn'
                : this.lacks === null
                  ? 'count'
                  : !this.lacks
                    ? 'far'
                    : levels
                      ? 'levels'
                      : 'cap';
      if (levels && !(S.goal?.n === S.wall && S.goal.from >= silver)) S.goal = { n: S.wall, from: Math.max(1, silver) };
      return { way, levels, silver, would, part: would ? 1 : levels ? 1 - silver / S.goal.from : 0 };
    },
    /* show: they are earning, and nothing else is going on */
    goal(S, show) {
      const box = $('#goal');
      if (box.hidden === show) box.hidden = !show;
      if (!show) {
        this.wins.length = 0;
        return;
      }
      if (this.winsAt !== LF.app.speed()) {
        this.winsAt = LF.app.speed();
        this.wins.length = 0;
      }
      const W = T.goal,
        C = LF.cairn(S.wall),
        boss = C.boss && C.place.boss,
        who = boss
          ? this.nameOf(boss)[0]
          : `${C.hall.marker[0].toUpperCase()}${C.hall.marker.slice(1)} ${cairnIn(S.wall)}`,
        { way, levels, silver, part } = this.aim(S),
        left = way === 'levels' ? this.until(S, silver, S.stage) : way === 'burn' ? this.ahead(S).back * this.LATER : 0,
        word =
          way === 'ready'
            ? W[!boss ? 'strong' : / and /.test(LF.foes[boss].name) ? 'fall' : 'falls']
            : way === 'levels' && this.lacks === 1
              ? W.level
              : W[way === 'pay' && this.tab ? 'raise' : way], // with a tab open there is no All to tap
        ten = Math.ceil(left / 10), // under ten minutes in steps of ten seconds
        time = ten < 60 ? `${Math.floor(ten / 6)}:${ten % 6}0` : this.span(left * 1000),
        now = [S.wall, way, word, this.lacks, G.cap(S), S.stage, left && time, part.toFixed(3)].join();
      for (const q of ['.q.every', '#all']) $(q)?.classList.toggle('call', way === 'pay');
      if (this.goalOf !== S.wall && this.faceOn(box.querySelector('canvas'), boss || LF.waveFor(S.wall)[0].id))
        this.goalOf = S.wall;
      if (now === this.goalIs) return;
      this.goalIs = now;
      box.className = way + (LF.cairn(S.stage).boss ? ' low' : ''); // where they earn there may be a boss with a bar of his own
      box.querySelector('b').innerHTML = who;
      box.querySelector('em').textContent = left ? time : '';
      box.querySelector('span').innerHTML =
        (way === 'burn' ? ico('ember') : '') + LF.fill(word, { n: this.lacks, cap: G.cap(S) });
      box.querySelector('u').parentNode.hidden = way === 'burn' || (!levels && !this.ready);
      box.querySelector('u').style.transform = `scaleX(${part})`;
      if (way === 'levels' && left > LONG) LF.app.once('leave', () => this.kraka(W.leave));
    },
    /* a tap on it */
    toGoal() {
      const S = LF.app.S,
        C = LF.cairn(S.wall || 1);
      if (!this.behind) return;
      const { way } = this.aim(S);
      if (way === 'ready') LF.app.challenge();
      else if (way === 'pay') this.liftAll();
      else if (way === 'move') LF.app.arrange();
      else if (way === 'burn') this.toFire();
      else if (way === 'cap') this.kraka(LF.fill(T.beaten.cap, { cap: G.cap(S) }));
      else this.kraka(this.advice(S.wall, C.boss && C.place.boss));
    },
  });
})();
