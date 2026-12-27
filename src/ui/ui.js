/* ui.js: everything that floats over the fight. It shows the state and calls LF.app to change it.
   The dock at the bottom has the quick row (one tap raises a hero; the bench while arranging) and the tabs. A tab opens a drawer above them, and the board moves up to make room.
   This file holds the frame: the top line, the dock, notes, bonds, and sheets. The panels are in panels.js, the big moments in sheets.js and burn.js. */
(() => {
  const LF = globalThis.LF,
    G = LF.game,
    E = LF.economy,
    H = LF.heroes,
    T = LF.text,
    $ = s => document.querySelector(s);
  const el = html => {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstChild;
  };
  const ico = n => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`,
    pct = v => Math.round(v * 100) + '%',
    num = LF.saga.number,
    short = (n, brief) => LF.short(n, brief);
  const card = id => `assets/cards/${id}.webp`,
    face = id => `assets/faces/${id}.webp`,
    colours = id => `--c1:${H[id].field[0]};--c2:${H[id].field[1]}`;
  const stars = (n, of = 0) =>
    n > 1 || of
      ? `<span class="stars" aria-label="${n} stars">${'<i></i>'.repeat(n)}${'<i class="no"></i>'.repeat(Math.max(0, of - n))}</span>`
      : '';
  const cairnIn = n => ((n - 1) % 50) + 1;
  /* which tabs exist yet, and what makes the small mark on them appear */
  const TABS = {
    band: { name: 'Band', open: () => true, mark: () => false },
    smithy: {
      name: 'Smithy',
      open: S => !!S.kit.weapon,
      mark: S => {
        const f = G.forgeNext(S);
        return S.doors.forge === 1 || (f && S.iron >= f.c);
      },
    },
    hall: { name: 'Hall', open: () => true, mark: S => U.roomMark(S) },
    feathers: { name: 'Feathers', open: S => S.best >= E.draws.from && !H.valgard.soon, mark: S => S.feathers >= 1 },
    saga: { name: 'Saga', open: () => true, mark: S => S.doors.book === 1 || !!LF.tale?.unread(S) },
  };
  const U = {
    tab: null,
    step: 1,
    look: false,
    behind: false, // they are earning, a stop or more behind whoever beat them
    sits: false, // and meanwhile the player sits with Kraka, who tells of somebody else
    every: 0,
    cards: new Map(),
    notes: [],
    $,
    el,
    ico,
    pct,
    num,
    short,
    card,
    face,
    colours,
    stars,
    cairnIn,
    TABS,
    init() {
      $('#menu').onclick = () => this.settings();
      $('#arrange').onclick = () => LF.app.arrange();
      $('#retry').onclick = () => LF.app.challenge();
      $('#goal').onclick = () => this.toGoal();
      $('#speed').onclick = () => LF.app.toggleSpeed();
      $('#tell').onclick = () => this.toBook();
      $('#where').onclick = () => LF.app.apart || LF.sail.browse();
      $('#leave').onclick = () => LF.app.leave();
      $('#shut').onclick = () => {
        LF.audio.play('tap');
        this.look = false;
        this.open(null);
      };
      $('#sheet').addEventListener('click', e => {
        if (e.target.id === 'sheet' && !$('#sheet').dataset.hold) this.close();
      });
      $('#road').innerHTML = '<i></i>'.repeat(10);
      addEventListener('resize', () => this.fit(true));
      addEventListener('keydown', e => {
        if (e.key === 'Escape' && !LF.tale.on) this.back();
      });
      this.build(true);
      this.fit(true);
    },
    tabs() {
      const S = LF.app.S,
        open = Object.keys(TABS).filter(k => TABS[k].open(S)),
        key = LF.app.placing ? 'bar' : LF.app.tale ? 'bar told' : open.join();
      if (key === this.tabKey) return;
      const had = this.tabKey && !this.tabKey.startsWith('bar') ? this.tabKey.split(',') : null;
      this.tabKey = key;
      const nav = $('#tabs');
      nav.classList.toggle('bar', key.startsWith('bar'));
      if (key === 'bar') return this.placeBar(nav, LF.app.band);
      if (key === 'bar told') return this.taleBar(nav);
      nav.innerHTML = open
        .map(
          k =>
            `<button data-tab="${k}" class="${had && !had.includes(k) ? 'new' : ''}" aria-selected="${k === this.tab}">${ico(k)}<span>${TABS[k].name}</span><em hidden></em></button>`,
        )
        .join('');
      for (const b of nav.querySelectorAll('button'))
        b.onclick = () => {
          LF.audio.play('tap');
          this.open(b.dataset.tab === this.tab ? null : b.dataset.tab);
        };
    },
    /* open a tab's drawer; null shuts it */
    open(tab) {
      if (tab && !TABS[tab].open(LF.app.S)) tab = null;
      this.tab = tab;
      for (const b of document.querySelectorAll('#tabs [data-tab]')) {
        b.setAttribute('aria-selected', b.dataset.tab === tab);
        if (b.dataset.tab === tab) b.classList.remove('new');
      }
      this.build(true);
    },
    /* rebuild the dock and whatever is open above it */
    build(top) {
      const S = LF.app.S,
        A = LF.app,
        p = $('#panel'),
        was = p.scrollTop,
        open = A.placing ? this.look : !!this.tab;
      this.tabs();
      this.cards.clear();
      this.hearth = null;
      $('#drawer').hidden = !open;
      $('#app').classList.toggle('drawn', open);
      $('#strip').hidden = open && !A.placing;
      p.innerHTML = '';
      if (A.placing) this.bench();
      else if (A.tale) this.listen($('#strip'));
      else if (!open) this.quick($('#strip'), S);
      if (open) A.placing ? this.arranging(p, A.band) : this[this.tab](p, S);
      p.scrollTop = top ? 0 : was;
      this.refresh();
      this.fit();
    },
    /* one step back: shuts whatever lies on top. False when nothing is open. Android's back button and the Escape key both come here */
    back() {
      const s = $('#sheet');
      if (LF.tale?.on) LF.tale.step();
      else if (!s.hidden) {
        if (!s.dataset.hold) this.close();
      } else if (LF.sail.open === 'look' || LF.sail.looking) LF.sail.leave();
      else if (this.tab) this.open(null);
      else if (this.look) {
        this.look = false;
        this.build(true);
      } else if (LF.app.apart) LF.app.leave();
      else if (LF.app.placing && LF.app.S.tally.clears) LF.app.fight();
      else return false;
      return true;
    },
    /* tell the scene how much of the screen is covered, so the board sits in the rest */
    fit(now) {
      const d = $('#dock').offsetHeight,
        h = $('#hud').offsetHeight;
      $('#app').style.setProperty('--dock', d + 'px');
      LF.scene.covers(h - 4, d + 26, now);
    },

    /* ---------- small changes, a few times a second ---------- */
    refresh() {
      const S = LF.app.S,
        A = LF.app,
        // until the boat leaves, the line at the top stays with the fight that has just been won. Beaten, they are still where they were beaten
        won =
          !this.down &&
          S.stage === A.beat + 1 &&
          (A.phase === 'won' || A.phase === 'choice' || (A.phase === 'sail' && !!(LF.sail.stay || LF.sail.held))),
        n = this.down ? this.down.n : won ? A.beat : S.stage,
        C = LF.cairn(n);
      $('#silver').textContent = short(this.shown ?? S.silver);
      $('#embers').textContent = short(Math.max(0, S.embers - (this.owed || 0)));
      $('#place').innerHTML = A.tale
        ? this.nameOf(LF.cairn(A.tale.n).place.boss)[0]
        : A.atGate
          ? LF.home.giant.name
          : C.place.name;
      /* on a narrow phone a long name and a full purse meet in the middle: then the line says 'clearing 40' and leaves out 'of 50', or it says only '40' */
      const at = cairnIn(n),
        ways = A.tale
          ? [this.nth(A.tale.k), LF.fill(T.retold.short, { nth: this.nthOf(A.tale.k) }), '']
          : A.atGate
            ? ['ninety seconds', '']
            : [`${C.hall.marker} ${at} of 50`, `${C.hall.marker} ${at}`, at],
        seen = [
          ways[0],
          $('#place').textContent,
          $('#silver').textContent,
          $('#embers').textContent,
          innerWidth,
        ].join();
      if (seen !== this.seen) {
        this.seen = seen;
        const end = $('.purse').getBoundingClientRect().left - 5;
        for (const w of ways) {
          $('#cairn').textContent = w;
          if ($('#cairn').getBoundingClientRect().right <= end) break;
        }
      }
      $('#hud').classList.toggle('gate', !!A.atGate);
      $('#app').classList.toggle('retold', !!A.tale);
      $('#leave').hidden = !A.apart;
      if (A.tale) this.tellings($('#road').children, G.toldTo(S, A.tale.n), A.tale.k);
      else
        [...$('#road').children].forEach((i, k) => {
          const m = n - C.step + k;
          i.className =
            (k < C.step + won ? 'done ' : k === C.step ? 'now ' : '') +
            (k === 9 ? 'boss ' : '') +
            (m === S.wall ? 'wall' : '');
        });
      this.tabs();
      for (const b of document.querySelectorAll('#tabs [data-tab]'))
        b.querySelector('em').hidden = b.dataset.tab === this.tab || !TABS[b.dataset.tab].mark(S);
      const back = S.wall && S.stage !== S.wall && !A.placing && !A.apart && !this.down,
        sits = !!(A.tale && S.wall && S.stage < S.wall);
      this.behind = !!back;
      this.sits = sits;
      $('#retry').hidden = !back;
      $('#line').classList.toggle('tight', !!back || !!A.apart); // a long button needs the room
      if (back) {
        $('#retry').textContent = `Try ${cairnIn(S.wall)} again`;
        this.watch(S);
        this.knows(S);
      } else if (sits) this.watch(S);
      this.calls(S);
      this.goal(S, !!back);
      this.bookmark(S, !!back);
      $('#arrange').hidden = A.placing || !!A.apart;
      $('#hud').classList.toggle('placing', A.placing);
      $('#speed').textContent = A.speed() + '×';
      $('#speed').hidden = A.placing || S.best < E.doubleFrom - 1;
      $('#acts').classList.toggle('call', !!back && this.found);
      this.sun(S);
      if (!A.placing && !A.tale) {
        if (!this.tab) this.tick.quick.call(this, S);
        this.tick[this.tab]?.call(this, S);
      }
      this.bondChips(A.band);
      this.bell(S);
    },
    bondChips(S) {
      const met = id => !LF.app.unmet(id),
        B = LF.countBonds(Object.keys(S.board).filter(met)),
        key = JSON.stringify(Object.values(B).map(b => [b.n, b.level]));
      if (key === this.bondKey) return;
      const old = this.bondState;
      this.bondKey = key;
      this.bondState = B;
      const own = LF.countBonds(G.owned(S).filter(met));
      $('#bonds').innerHTML = Object.keys(B)
        .filter(k => B[k].n && own[k].n > 1)
        .sort((a, b) => B[b].level - B[a].level || B[b].n - B[a].n)
        .slice(0, 5)
        .map(
          k =>
            `<button class="bond ${B[k].level ? 'on' : ''} ${old && B[k].level > (old[k]?.level || 0) ? 'pop' : ''}" data-b="${k}" aria-label="${LF.bonds[k].name} ${B[k].n}">${ico(k)}${B[k].n}</button>`,
        )
        .join('');
      for (const b of document.querySelectorAll('.bond'))
        b.onclick = () => {
          const k = b.dataset.b,
            d = LF.bonds[k],
            v = this.bondState[k];
          this.toast(
            null,
            `<b>${d.name} ${v.n}</b><br>${d.tell(pct(v.value || Object.values(d.at)[0]))}${v.level ? '' : `, from ${v.next}`}`,
            { now: true },
          );
        };
      if (old && !LF.app.tale)
        for (const k in B)
          for (const [n, word] of [
            [4, 'four'],
            [2, 'two'],
          ])
            if (B[k].n >= n && !S.told[`bond.${k}.${n}`]) {
              S.told[`bond.${k}.${n}`] = 1;
              if (n === 4) S.told[`bond.${k}.2`] = 1;
              this.kraka(`<b>${LF.bonds[k].name}</b><br>${LF.told.bonds[k][word]}`);
              break;
            }
    },
    /* what a win brought is said under the purse, and the purse counts up while the silver comes in. Spent silver is gone at once.
       A note hangs in the same place, so while there is one the purse only counts */
    gain(n) {
      const p = $('.purse span');
      p.querySelector('em')?.remove();
      this.late = LF.scene.calm ? 0 : 0.5;
      if (this.owed)
        setTimeout(
          () => {
            this.owed = 0;
            this.refresh();
          },
          LF.scene.calm ? 0 : 1300,
        );
      if (n < 1) return;
      if (this.noting) return;
      const em = el(`<em>+${short(n)}</em>`);
      p.append(em);
      this.hour();
      setTimeout(() => {
        em.remove();
        this.hour();
      }, 1900);
    },
    /* a boss has fallen, and nobody has been paid yet: the purse and the embers stay as they are until it comes flying */
    wait(embers) {
      $('#cut').classList.remove('show');
      this.late = 9;
      this.owed = embers;
    },
    /* the Wolf's Hour hangs where notes and the silver from a win come, and makes way for both */
    hour() {
      $('#hour').classList.toggle('under', this.noting || !!$('.purse em'));
    },
    /* how much is left of the Wolf's Hour. Next to the plate and under a boss's bar there is less room for it */
    sun(S) {
      const left = G.hourLeft(S),
        box = $('#hour');
      box.hidden = !left;
      if (!left) return;
      const min = Math.ceil(left / 60e3) + ' min',
        word = this.behind || !$('#boss').hidden ? ico('sun') + min : `Wolf’s Hour, ${min}`;
      if (word !== this.hourIs) box.innerHTML = this.hourIs = word;
    },
    count(S, dt) {
      const was = this.shown ?? S.silver,
        more = S.silver - was;
      this.late = Math.max(0, (this.late || 0) - dt);
      this.shown = more < 1 ? S.silver : this.late ? was : was + Math.max(1, more * Math.min(1, dt * 7));
      const word = short(this.shown);
      if (word !== this.purse) $('#silver').textContent = this.purse = word;
    },
    /* where on the screen the middle of a square is */
    square: ([c, r]) => LF.scene.toScreen(LF.road.xAt(r - 2, c + 0.4), LF.road.yAt(c + 0.4)),
    /* a hand that shows how somebody is carried to a square, from the bench or from where they stand. It goes as soon as the player's own hand does it */
    finger(id, at) {
      const f = $('#finger'),
        from = LF.app.band.board[id],
        t = !from && $(`#strip .token[data-id=${id}]`);
      if (!from && !t) {
        f.hidden = true;
        return;
      }
      const b = $('#stage').getBoundingClientRect(),
        q = t && t.getBoundingClientRect(),
        [x0, y0] = t ? [q.x - b.x + q.width / 2, q.y - b.y + q.height / 2] : this.square(from),
        [x, y] = this.square(at);
      f.style.left = x0 + 'px';
      f.style.top = y0 + 'px';
      f.style.setProperty('--go', `${Math.round(x - x0)}px ${Math.round(y - y0)}px`);
      if (!f.hidden) return;
      f.innerHTML = `<i style="${colours(id)};background-image:url(${face(id)})"></i>${ico('hand')}`;
      f.hidden = false;
    },
    /* every frame */
    frame(t, dt) {
      const A = LF.app,
        b = A.battle,
        u = b?.units.find(x => x.boss),
        show = u && A.phase === 'fight',
        box = $('#boss');
      if (box.hidden !== !show) {
        box.hidden = !show;
        this.sun(A.S);
      }
      if (show) {
        if (box.dataset.id !== u.id) {
          box.dataset.id = u.id;
          box.querySelector('b').textContent = LF.foes[u.id].name;
          box.querySelector('em').textContent = '';
          box.classList.remove('over');
          box.style.removeProperty('--anger');
          delete box.dataset.times;
        }
        if (A.atGate) {
          const done = Object.values(b.facts.dealt).reduce((a, n) => a + n, 0),
            best = A.S.giant.best,
            over = done > best;
          box.querySelector('em').textContent = short(done);
          if (box.classList.contains('over') !== over) {
            box.classList.toggle('over', over);
            if (over && best) LF.audio.play('win');
          }
          box.querySelector('i').style.transform = `scaleX(${over ? 1 : done / best})`;
        } else {
          box.querySelector('i').style.transform = `scaleX(${Math.max(0, u.hp / u.max)})`;
          // how much harder than at the start the boss hits by now
          const times = (b.swells || 1) ** Math.floor(A.tau / LF.Battle.STEPS),
            word = times > 1.15 ? times.toFixed(1) : '';
          if (box.dataset.times !== word) {
            box.dataset.times = word;
            box.querySelector('em').innerHTML = word && `${ico('anger')}×${word}`;
            box.style.setProperty('--anger', Math.min(1, Math.log(times) / 1.8).toFixed(2));
          }
        }
        box.querySelector('u').style.transform = `scaleX(${Math.max(0, 1 - A.tau / b.limit)})`;
      }
      this.drawHearth(t, dt);
      this.count(A.S, dt);
      // the very first piece: after a while of nothing, a hand shows the way. And so it does when the card has named the one move that wins
      const first = A.placing && !A.S.tally.clears && !Object.keys(A.S.board).length && $('#strip .token')?.dataset.id,
        way = A.placing && this.way?.key === G.boardKey(A.band) && this.way,
        point = (first || way) && !LF.tale.on && !A.picked && !LF.scene.drag;
      this.fingerIn = point ? (this.fingerIn ?? 2.2) - dt : way ? 1.2 : 2.2;
      if (point && this.fingerIn <= 0) first ? this.finger(first, [2, 2]) : this.finger(way.id, way.at);
      else $('#finger').hidden = true;
      this.spots();
      this.every = (this.every + 1) % 4;
      if (!this.every && (this.behind || this.sits) && (this.adding || this.hunt)) this.search(A.S);
      this.countOn();
      if (!A.still) this.age += dt;
      if ((this.clock = (this.clock || 0) + dt) > 0.2) {
        this.clock = 0;
        this.refresh();
      }
    },

    /* ---------- notes, titles and Oaths ---------- */
    /* one note at a time; the rest wait their turn. Notes without anyone to say them are plain */
    toast(id, html, o = {}) {
      if (o.now) this.notes.length = 0;
      if (this.notes.length > 5) this.notes.splice(0, this.notes.length - 5);
      this.notes.push({ id, html, gear: o.gear });
      if (!this.noting || o.now) this.nextNote();
    },
    kraka(html, o) {
      this.toast('kraka', html, o);
    },
    nextNote() {
      clearTimeout(this.noteOut);
      if (LF.tale?.on || $('#sheet').dataset.quiet) {
        this.noting = false;
        this.hour();
        $('#note').innerHTML = '';
        return;
      }
      const q = this.notes.shift(),
        box = $('#note');
      box.innerHTML = '';
      this.noting = !!q;
      this.hour();
      if (!q) return;
      $('.purse em')?.remove();
      const words = q.html.replace(/<[^>]+>/g, '').length,
        ms = Math.max(1700, Math.min(5200, 1300 + words * 42)) * (this.notes.length > 2 ? 0.7 : 1);
      const pic = q.gear || (q.id ? `<img src="${face(q.id)}" alt="">` : '');
      const t = el(
        `<div class="toast ${pic ? '' : 'plain'}" style="animation-duration:${ms}ms">${pic}<span>${q.html}</span></div>`,
      );
      box.append(t);
      this.noted = { q, until: performance.now() + ms * 0.5 };
      this.noteOut = setTimeout(() => this.nextNote(), ms);
    },
    /* how far down the plate or a note covers the board. What the fight has to say goes below that */
    lid() {
      const plate = $('#goal'),
        note = $('#note');
      return Math.max(plate.offsetTop + plate.offsetHeight, this.noting ? note.offsetTop + note.offsetHeight : 0);
    },
    /* a scene fills the screen: notes wait until it's over, and one that had only just come up comes again. The last Oath of the fight doesn't cross it any more */
    quiet() {
      $('#cut').classList.remove('show');
      if (this.noting && performance.now() < this.noted.until) this.notes.unshift(this.noted.q);
      this.nextNote();
    },
    /* kind: '' for a place, 'foe' for whoever stands in the way */
    /* big, across the board. Without a word what stands there goes */
    title(a, b, kind = '') {
      const t = $('#title');
      t.className = kind;
      if (!a) return;
      t.innerHTML = `<b>${a}</b>${b ? `<span>${b}</span>` : ''}`;
      void t.offsetWidth;
      t.classList.add('show');
    },
    /* 'Geri, Odin’s Wolf' and 'Hrym the Shipwright' in two parts. A line never ends inside 'Half-Boat' */
    nameOf(id) {
      const [, a, b = ''] = LF.foes[id].name.match(/^(.+?)(?:, (.+)| (the .+))?$/).filter((q, i) => i < 2 || q);
      return [a.replace(/\S+-\S+/, '<i class="one">$&</i>'), b && b[0].toUpperCase() + b.slice(1)];
    },
    cut(id) {
      const c = $('#cut'),
        lid = this.lid();
      c.style.top = lid ? `max(calc(70px + var(--safe-t)), ${lid - 6}px)` : '';
      c.innerHTML = `<div class="edge"></div><div class="art" style="${colours(id)}"><img src="assets/eyes/${id}.webp" alt=""><div class="lines"></div><div class="shade"></div></div><p><small>${H[id].oath.name}</small>${H[id].oath.says}</p>`;
      c.classList.remove('show');
      void c.offsetWidth;
      c.classList.add('show');
    },
    pop(id) {
      for (const c of [this.cards.get(id)?.el, $(`.q[data-id=${id}]`)])
        if (c) {
          c.classList.remove('pop');
          void c.offsetWidth;
          c.classList.add('pop');
        }
    },

    /* ---------- sheets ---------- */
    sheet(html, o = {}) {
      const s = $('#sheet');
      s.className = o.mid ? 'mid' : '';
      s.innerHTML = '';
      const d = el(`<div class="${o.cls || ''}" style="${o.full ? 'height:100%' : ''}">${html}</div>`);
      s.append(d);
      s.hidden = false;
      if (o.full) {
        s.classList.add('shy');
        setTimeout(() => s.classList.remove('shy'), 450);
      }
      if (o.hold) s.dataset.hold = 1;
      else delete s.dataset.hold;
      this.solid = !!o.solid; // nothing of the game can be seen behind it
      if (o.quiet) {
        s.dataset.quiet = 1;
        this.quiet();
      } else delete s.dataset.quiet;
      const c = d.querySelector('.close');
      if (c) c.onclick = () => this.close();
      return d;
    },
    /* then: what this sheet leads to. It comes before whatever else has been waiting for its turn */
    close(then) {
      const s = $('#sheet');
      s.hidden = true;
      s.innerHTML = '';
      delete s.dataset.hold;
      delete s.dataset.quiet;
      this.solid = false;
      const next = this.after;
      this.after = null;
      then?.();
      next?.();
      if (this.notes.length && !this.noting) this.nextNote();
    },
    get hidesAll() {
      return this.solid || (LF.tale.on && LF.tale.away);
    },
    /* sheets wait for each other too: show this one as soon as nothing else is open */
    later(fn) {
      if ($('#sheet').hidden) fn();
      else {
        const old = this.after;
        this.after = () => {
          if (old) {
            old();
            this.later(fn);
          } else fn();
        };
      }
    },
    confirm(a, b, yes, fn) {
      const d = this.sheet(
        `<div class="pad"><h2>${a}</h2><p style="margin:8px 0 16px;font-size:18px">${b}</p><div class="row"><button class="btn dark grow" data-no>Not yet</button><button class="btn grow" data-yes>${yes}</button></div></div>`,
      );
      d.querySelector('[data-no]').onclick = () => this.close();
      d.querySelector('[data-yes]').onclick = () => {
        this.close();
        fn();
      };
    },
  };
  LF.ui = U;
})();
