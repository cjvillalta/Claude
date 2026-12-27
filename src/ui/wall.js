/* wall.js: what the screen says when the band has been beaten. A card tells how close it was, how many levels were missing, and what to do now.
   There is no luck in a fight: the same band, set out the same way, is beaten the same way. So 'Try again' opens only once something has changed.
   While they earn further back, the button under the board lights up as soon as that fight would be won (watch). */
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

  Object.assign(U, {
    down: null, // the defeat the card is about, while it is up
    /* n: the stage they were beaten on. boss: who beat them, if it was a boss. first: the first defeat ever */
    beaten(n, boss, rep, first) {
      const S = LF.app.S,
        left = Math.max(1, Math.round((boss ? rep.bossLeft : rep.left) * 100)),
        was = this.lastLeft?.n === n ? this.lastLeft.left : 0,
        who = boss ? LF.foes[boss].name : 'They',
        late = rep.bandLeft > 0,
        box = $('#wall');
      this.lastLeft = { n, left };
      this.down = { n, boss, at: G.shape(S), shape: '', wait: WAIT, look: 0, sums: null, win: false, lacks: -1 };
      box.innerHTML = `<div class="how"><b>${late ? T.beaten.late + ' ' : ''}${who} ${boss && !several(who) ? 'has' : 'have'} ${left}% left</b>${was ? `<span>${left < was ? T.beaten.closest : LF.fill(T.beaten.before, { pc: was })}</span>` : ''}</div>
        <div class="bar"><i style="width:${left}%"></i>${was ? `<u style="left:${was}%"></u>` : ''}</div>
        <div class="say"><img src="${this.face('kraka')}" alt=""><div><p>${this.advice(n, boss, first)}</p><p class="need"></p></div></div>
        <div class="do"><button class="btn dark" data-do="arrange">${ico('board')}Arrange</button><button class="btn" data-do="again" disabled>Try again</button><button class="btn" data-do="earn">Earn first<i></i></button></div>`;
      const does = { arrange: () => LF.app.arrange(), again: () => LF.app.challenge(), earn: () => LF.app.fallBack() };
      for (const b of box.querySelectorAll('[data-do]')) b.onclick = () => does[b.dataset.do]();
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
          // something has changed, or the card has just come up: what is still missing is worked out anew, one fight to a frame
          if (d.shape) d.wait = WAIT;
          d.shape = shape;
          d.win = shape !== d.at && G.wouldWin(S);
          d.sums = d.win ? null : G.lacks(S);
          if (d.win) this.need();
        } else if (!d.sums && S.silver !== d.silver) this.need();
      }
      const q = d.sums?.next();
      if (q?.done) {
        d.sums = null;
        d.lacks = q.value;
        this.need();
      }
      d.wait -= dt;
      const i = $('#wall [data-do="earn"] i');
      if (i) i.style.transform = `scaleX(${Math.max(0, d.wait / WAIT)})`;
      return d.wait > 0;
    },
    /* what is missing, and which button is the right one now */
    need() {
      const d = this.down,
        S = LF.app.S,
        ids = Object.keys(S.board),
        room = Math.min(...ids.map(id => G.cap(S) - S.heroes[id].lv)),
        silver = d.win || !d.lacks ? 0 : ids.reduce((s, id) => s + G.costOf(S, id, d.lacks), 0) - S.silver,
        B = T.beaten;
      d.silver = S.silver;
      $('#wall .need').innerHTML = d.win
        ? B.now
        : !d.lacks
          ? B.far
          : d.lacks > room
            ? LF.fill(B.cap, { cap: G.cap(S) })
            : LF.fill(d.lacks === 1 ? B.one : B.need, { n: d.lacks }) +
              (silver > 0 ? ` <span class="pay">${ico('silver')}${short(silver)} to go</span>` : ` ${B.have}`);
      const again = $('#wall [data-do="again"]');
      again.disabled = d.shape === d.at;
      again.classList.toggle('go', d.win);
      $('.q.every')?.classList.toggle('call', !d.win && silver <= 0 && d.lacks > 0 && d.lacks <= room);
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
      this.watched = now;
      const boss = LF.cairn(S.wall).boss && LF.foes[LF.cairn(S.wall).place.boss].name,
        ready = G.wouldWin(S);
      $('#retry').classList.toggle('ready', ready);
      if (!ready || this.sent === S.wall) return;
      this.sent = S.wall;
      LF.services.haptic('light');
      this.kraka(
        boss
          ? LF.fill(several(boss) ? T.beaten.readyBosses : T.beaten.readyBoss, { who: boss })
          : LF.fill(T.beaten.ready, { cairn: LF.cairn(S.wall).hall.marker + ' ' + cairnIn(S.wall) }),
      );
    },
  });
})();
