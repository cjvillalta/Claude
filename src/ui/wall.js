/* wall.js: what the screen says when the band has been beaten. A card tells how close it was, how many levels were missing, whether another line-up would do, and what to do now.
   There is no luck in a fight: the same band, set out the same way, is beaten the same way. So 'Try again' opens only once something has changed.
   While they earn further back, the button under the board lights up as soon as that fight would be won, and 'Arrange' as soon as another line-up would win it (watch). What is missing until then is on the plate at the top (goal.js). */
(() => {
  const LF = globalThis.LF,
    G = LF.game,
    U = LF.ui,
    T = LF.text,
    K = LF.told,
    { $, ico, short, cairnIn } = U,
    WAIT = 14, // so many seconds the card stays up while nobody touches anything. Then they fall back by themselves
    any = a => a[Math.floor(Math.random() * a.length)],
    several = name => / and /.test(name);
  /* everything the card has to know, one fight at a time: how many more levels they need, and which other line-ups would do */
  const count = function* (S, d) {
    d.lacks = yield* G.lacks(S);
    d.ways = yield* G.ways(S);
  };

  Object.assign(U, {
    down: null, // the defeat the card is about, while it is up
    told: 0, // the wall they have been told about that another line-up would win. Beaten there again, they are told which
    way: null, // the change the card has named, to be shown on the board
    hunt: null, // the search for another line-up while they earn further back. true: there is none, and what starting over would bring is being counted
    found: false, // it has found one
    ready: false, // they would win by now
    lacks: null, // so many more levels each would do. 0: levels alone won't. null: it hasn't been counted yet
    adding: null, // the count of that, one fight at a time
    burnt: 0, // the wall they have been told about that starting over gets them on faster
    /* n: the stage they were beaten on. boss: who beat them, if it was a boss. first: the first defeat ever */
    beaten(n, boss, rep, first) {
      const S = LF.app.S,
        left = Math.max(1, Math.round((boss ? rep.bossLeft : rep.left) * 100)),
        was = this.lastLeft?.n === n ? this.lastLeft.left : 0,
        who = boss ? this.nameOf(boss)[0] : 'They',
        late = rep.bandLeft > 0,
        box = $('#wall');
      this.lastLeft = { n, left };
      this.down = { n, boss, at: G.shape(S), shape: '', wait: WAIT, look: 0, sums: null, win: false };
      this.down.name = this.told === n; // told once that there is a way, and beaten again
      this.way = null;
      box.innerHTML = `<div class="how"><b>${late ? T.beaten.late + ' ' : ''}${who} ${boss && !several(who) ? 'has' : 'have'} ${left}% left</b>${was ? `<span>${left < was ? T.beaten.closest : LF.fill(T.beaten.before, { pc: was })}</span>` : ''}</div>
        <div class="bar"><i style="width:${left}%"></i>${was ? `<u style="left:${was}%"></u>` : ''}</div>
        <div class="say"><img src="${this.face('kraka')}" alt=""><div><p>${this.advice(n, boss, first)}</p><p class="need"></p></div></div>
        <div class="ash" hidden><p></p><button class="btn fire" data-do="fire">${ico('hall')}${T.ashes.show}</button></div>
        <div class="do"><button class="btn dark" data-do="arrange">${ico('board')}Arrange</button><button class="btn" data-do="again" disabled>Try again</button><button class="btn" data-do="earn">Earn first<i></i></button></div>`;
      const does = {
        arrange: () => LF.app.arrange(),
        again: () => LF.app.challenge(),
        earn: () => LF.app.fallBack(),
        fire: () => {
          LF.app.fallBack();
          this.toFire();
        },
      };
      for (const b of box.querySelectorAll('[data-do]')) b.onclick = () => does[b.dataset.do]();
      const d = this.down;
      this.meter(box, LF.app.fought, '.say', on => {
        d.wait = Math.max(d.wait, on ? WAIT * 3 : WAIT); // the table takes a while to read
      });
      box.hidden = false;
      $('#app').classList.add('beaten');
    },
    /* one thing worth knowing: the first defeat has words of its own, and so has the same board for the third time. A boss has his trick, and other foes have their ways, one after the other */
    advice(n, boss, first) {
      const S = LF.app.S;
      if (first) return K.board.first_lost_fight;
      if (S.sameBoard > 2 && S.sameBoard % 3 === 0)
        return any(K.board.lost_same_board_again).replace('{tries}', S.sameBoard);
      if (boss) return LF.app.hint(boss);
      const kinds = [...new Set(LF.waveFor(n).map(f => f.id))].filter(id => T.foeHint[id]),
        id = kinds[(S.tries - 1) % kinds.length];
      if (!id) return '';
      const name = LF.foes[id].counted.replace('{n} of the ', 'the ').replace('{n} ', '');
      return `<b>${name[0].toUpperCase() + name.slice(1)}</b>: ${T.foeHint[id]}.`;
    },
    /* every frame while the card is up. False when it is time to fall back */
    stands(dt) {
      const d = this.down,
        S = LF.app.S;
      if (!d) return false;
      if ((d.look -= dt) < 0) {
        d.look = 0.2;
        const shape = G.shape(S);
        if (shape !== d.shape) {
          // something has changed, or the card has just come up: what is still missing is worked out anew
          if (d.shape) d.wait = WAIT;
          d.shape = shape;
          d.win = shape !== d.at && G.wouldWin(S);
          d.sums = d.win ? null : count(S, d);
          if (d.win) this.need();
        } else if (!d.sums && S.silver !== d.silver) this.need();
      }
      // as many fights to a frame as fit into a few thousandths of a second, and always one
      for (const t = performance.now(); d.sums;) {
        if (d.sums.next().done) {
          d.sums = null;
          this.need();
        } else if (performance.now() - t > 4) break;
      }
      if (d.burn) {
        const sum = this.ahead(S);
        if (sum) d.burn = false;
        if (sum?.worth) {
          this.burnt = d.n;
          $('#wall .ash p').innerHTML = this.ashesLine(S);
          $('#wall .ash').hidden = false;
        }
      }
      d.wait -= dt * (this.tab ? 3.5 : 1); // an open tab hides the card, so there is less to wait for
      const i = $('#wall [data-do="earn"] i');
      if (i) i.style.transform = `scaleX(${LF.sums.clamp(d.wait / WAIT, 0, 1)})`;
      return d.wait > 0;
    },
    /* what is missing, and which button is the right one now */
    need() {
      const d = this.down,
        S = LF.app.S,
        ids = Object.keys(S.board),
        room = Math.min(...ids.map(id => G.cap(S) - S.heroes[id].lv)),
        silver = d.win || !d.lacks ? 0 : G.costAll(S, d.lacks) - S.silver,
        some = !d.win && d.ways.length > 0,
        levels = !d.win && d.lacks > 0 && d.lacks <= room,
        B = T.beaten;
      d.silver = S.silver;
      if (some) this.told = d.n;
      this.way = some && d.name ? { ...d.ways[0], key: G.boardKey(S) } : null;
      $('#wall .need').innerHTML = d.win
        ? B.now
        : (some ? this.ways(d) + ' ' : '') +
          (levels
            ? LF.fill(d.lacks > 1 ? (some ? B.or : B.need) : some ? B.orOne : B.one, { n: d.lacks }) +
              (silver > 0
                ? ` <span class="pay">${ico('silver')}${LF.fill(B.togo, { silver: short(silver), time: this.minutes(this.until(S, silver, Math.max(1, d.n - 1))) })}</span>`
                : ` ${B.have}`)
            : some
              ? ''
              : d.lacks
                ? LF.fill(B.cap, { cap: G.cap(S) })
                : B.far);
      const again = $('#wall [data-do="again"]');
      again.disabled = d.shape === d.at;
      again.classList.toggle('go', d.win);
      const look = $('#wall [data-do="arrange"]').classList;
      look.toggle('dark', !some);
      look.toggle('lit', some);
      $('#wall [data-do="earn"]').classList.toggle('dark', some);
      // nothing they could change on the board would do, and there's enough in the ashes: would starting over get them further?
      d.burn = !d.win && !some && G.mayBurn(S);
      if (!d.burn) $('#wall .ash').hidden = true;
      $('.q.every')?.classList.toggle('call', levels && silver <= 0 && !some);
      if (!d.win) this.lacks = d.lacks;
    },
    /* another line-up would win. Told once only that there is one: it is theirs to find. The next time it is named */
    ways(d) {
      const B = T.beaten,
        name = id => LF.heroes[id].short;
      if (d.name) {
        const { id, at, other } = d.ways[0],
          [c, r] = at;
        return LF.fill(!other ? B.step : LF.app.S.board[id] ? B.trade : B.enter, {
          a: name(id),
          b: other && name(other),
          row: B.rows[c],
          col: B.cols[r],
        });
      }
      const moves = d.ways.filter(w => LF.app.S.board[w.id]).length,
        n = moves || d.ways.length;
      return `${moves ? B.move : B.bench} ${n > 1 ? LF.fill(B.ways, { n }) : B.way}`;
    },
    /* the card goes: they have been sent again, or they are being arranged, or they have fallen back */
    getUp() {
      if (!this.down) return;
      this.down = null;
      $('#wall').hidden = true;
      $('#wall').innerHTML = '';
      $('#app').classList.remove('beaten');
      $('.q.every')?.classList.remove('call');
    },
    /* while they earn further back: would they win by now? Asked again only when something about them has changed */
    watch(S) {
      const now = S.wall + G.shape(S);
      if (now === this.watched) return;
      if (parseInt(this.watched) !== S.wall) {
        this.lacks = null;
        this.found = false;
      }
      this.watched = now;
      const ready = (this.ready = G.wouldWin(S));
      $('#retry').classList.toggle('ready', ready);
      this.adding = ready ? null : G.lacks(S);
      this.hunt = ready ? null : G.ways(S);
      if (ready) this.found = false;
      if (!ready || this.sent === S.wall) return;
      this.sent = S.wall;
      LF.services.haptic('light');
      const C = LF.cairn(S.wall),
        boss = C.boss && this.nameOf(C.place.boss)[0];
      this.kraka(
        boss
          ? LF.fill(several(boss) ? T.beaten.readyBosses : T.beaten.readyBoss, { who: boss })
          : LF.fill(T.beaten.ready, { cairn: C.hall.marker + ' ' + cairnIn(S.wall) }),
      );
    },
    /* how many levels are missing now? And would another line-up win? That takes a hundred fights, so it is asked bit by bit while they earn, and while Kraka tells. If there is none, starting over may be the way on */
    search(S) {
      if (this.adding) {
        const q = this.adding.next();
        if (!q.done) return;
        this.lacks = q.value;
        this.adding = null;
        return;
      }
      if (this.hunt === true) {
        const sum = this.ahead(S);
        if (sum || !G.mayBurn(S)) this.hunt = null;
        if (!sum?.worth) return;
        this.burnt = S.wall;
        LF.services.haptic('light');
        this.kraka(this.ashesLine(S));
        return;
      }
      const q = this.hunt.next();
      if (!q.done) return;
      this.found = q.value.length > 0;
      this.hunt = !this.found && this.burnt !== S.wall && G.mayBurn(S) ? true : null;
    },
    /* on the road: there is another line-up that wins. In a tale that would sound as if it was about the one she is telling */
    knows(S) {
      if (!this.found || this.told === S.wall) return;
      this.told = S.wall;
      LF.services.haptic('light');
      const C = LF.cairn(S.wall),
        who = C.boss
          ? this.nameOf(C.place.boss)[0]
          : `${C.hall.marker[0].toUpperCase()}${C.hall.marker.slice(1)} ${cairnIn(S.wall)}`;
      this.kraka(LF.fill(several(who) ? T.beaten.foundMany : T.beaten.found, { who }));
    },
  });
})();
