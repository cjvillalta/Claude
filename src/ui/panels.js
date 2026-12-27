/* panels.js: the quick row in the dock and what opens above it. Each panel has a builder, and a tick for what changes while it is open. */
(() => {
  const LF = globalThis.LF,
    G = LF.game,
    E = LF.economy,
    H = LF.heroes,
    T = LF.text,
    U = LF.ui,
    { $, el, ico, pct, num, short, card, face, colours, stars, cairnIn } = U;
  const more = v => (v < 10.995 ? '+' + pct(v - 1) : '×' + num(Math.round(v))); // +40%, and once that gets long ×83
  const nowNext = (a, b) => (a === b ? a : `${a} <u>${b}</u>`);
  const hours = h => Math.floor(h) + ['', '¼', '½', '¾'][Math.floor((h % 1) * 4)];
  const stop = n => `${LF.cairn(n).hall.marker} ${cairnIn(n)}`;
  const place = n => `${LF.cairn(n).hall.name}, ${stop(n)}`;
  /* where the people in the hall came from */
  const homes = S => {
    const from = LF.halls.filter(h => S.choices[h.id] === 'settle').map(h => h.name);
    return from.length > 2 ? `${['three', 'four'][from.length - 3] || from.length} halls` : from.join(' and ');
  };
  Object.assign(U, {
    stop,
    /* what the longfire does at one of its levels and at another */
    fireGains: (a, b) =>
      `<div class="gain">${[
        ['Strength', more(G.firePower(a)), more(G.firePower(b))],
        ['Silver', more(G.fireSilver(a)), more(G.fireSilver(b))],
        ['Highest level', G.cap(a), G.cap(b)],
        ['Hours away', hours(G.hoursOut(a)), hours(G.hoursOut(b))],
      ]
        .map(([n, x, y]) => `<div><span>${n}</span><b>${nowNext(x, y)}</b></div>`)
        .join('')}</div>`,
    /* what Kraka has counted, in the box about starting over: when they'd be back, and where they'd be after a while */
    road(box, sum) {
      const w = this.aheadWords(sum),
        back = box.querySelector('[data-back]'),
        far = box.querySelector('[data-ahead]');
      if (!back) return;
      box.dataset.sum = JSON.stringify(sum);
      back.hidden = false;
      far.hidden = sum.worth && !w.shows; // it pays, but later than she looks ahead
      if (w.last && !far.hidden) {
        back.innerHTML = `<span>${w.who} ${w.fall} after</span><b>${w.back}</b>`;
        far.innerHTML = `<span>Like this it takes</span><b>${w.like}</b>`;
        return;
      }
      back.innerHTML = `<span>Back here after</span><b>${w.back}</b>`;
      far.innerHTML = `<span>After ${w.ahead}</span><b>${sum.further ? `${w.further} ${sum.further > 0 ? 'further' : 'behind'}` : 'no further than like this'}</b>`;
    },
    /* one of them gets stronger. Whoever is below the fifth comes along for nothing, and jumps too */
    lift(id) {
      const S = LF.app.S,
        was = Object.entries(S.heroes).map(([k, h]) => [k, h.lv]);
      if (!G.raise(S, id, this.step || 9999)) return false;
      LF.audio.play('level');
      const more = was.filter(([k, lv]) => S.heroes[k].lv > lv && S.board[k]);
      for (const [k] of more) this.pop(k);
      if (more.length > 1) this.along();
      LF.app.changed();
      return true;
    },
    liftAll() {
      const S = LF.app.S;
      if (!G.raiseAll(S)) return;
      LF.audio.play('level');
      LF.app.changed();
      for (const id in S.board) this.pop(id);
      if (Object.keys(S.board).length > E.payers) this.along();
    },
    along: () => LF.app.once('along', () => U.toast(null, T.along)),
    /* ---------- the quick row: whoever is on the board, one tap to raise, hold to look closer ---------- */
    crowded: S => (innerWidth - 66) / Object.keys(S.board).length < 50, // there's no room for more than four signs under a face
    quick(p, S) {
      p.classList.toggle('many', this.crowded(S));
      p.innerHTML =
        LF.heroOrder
          .filter(id => S.board[id] && !LF.app.unmet(id))
          .map(
            id =>
              `<button class="q" data-id="${id}" style="${colours(id)};background-image:url(${face(id)})"><i></i><em></em></button>`,
          )
          .join('') + `<button class="q every" aria-label="Raise everyone">${ico('up')}All</button>`;
      for (const b of p.querySelectorAll('.q[data-id]')) {
        const id = b.dataset.id;
        let hold = 0,
          held = false;
        b.onpointerdown = () => {
          held = false;
          hold = setTimeout(() => {
            held = true;
            this.hero(id);
          }, 480);
        };
        b.onpointerup = b.onpointerleave = b.onpointercancel = () => clearTimeout(hold);
        b.onclick = () => {
          if (held) return;
          if (!this.lift(id)) {
            LF.audio.play('tap');
            this.toast(
              id,
              S.heroes[id].lv >= G.cap(S)
                ? `<b>${H[id].short} can’t go higher yet</b><br>Feed the longfire in the hall first.`
                : `<b>${H[id].short}</b><br>${short(G.costOf(S, id, this.step || 1))} silver for the next level.`,
              { now: true },
            );
          }
        };
      }
      p.querySelector('.every').onclick = () => this.liftAll();
    },

    /* ---------- the band ---------- */
    band(p, S) {
      p.innerHTML = `<div class="row"><button class="btn grow" id="all">Raise the band</button><div class="seg" role="group" aria-label="Levels at a time">${[1, 10, 0].map(n => `<button data-n="${n}">${n ? '×' + n : 'Max'}</button>`).join('')}</div></div><div class="cards"></div>`;
      p.querySelector('#all').onclick = () => this.liftAll();
      for (const b of p.querySelectorAll('.seg button'))
        b.onclick = () => {
          this.step = +b.dataset.n;
          this.refresh();
        };
      const box = p.querySelector('.cards'),
        ours = id => S.heroes[id] && !LF.app.unmet(id),
        on = id => (!ours(id) ? 2 : S.board[id] ? 0 : 1);
      for (const id of LF.heroOrder.slice().sort((a, b) => on(a) - on(b))) {
        const own = ours(id),
          h = H[id];
        if (h.soon || (!own && (h.join ? h.join > S.best + 11 : S.best < E.draws.from))) continue;
        const c = el(
          `<div class="card ${own ? '' : 'locked'}" style="${colours(id)}"><button class="art" style="background-image:url(${face(id)})" aria-label="${own ? h.name : 'Someone you haven’t met'}"><span class="lv"></span><span class="off">Bench</span>${own ? stars(G.star(S, id)) : ''}<b>${own ? h.short : '?'}</b></button><button class="up" ${own ? '' : 'disabled'}></button></div>`,
        );
        if (own) {
          c.querySelector('.art').onclick = () => this.hero(id);
          c.querySelector('.up').onclick = () => {
            this.lift(id);
          };
        } else {
          c.querySelector('.up').textContent = h.join ? 'Cairn ' + h.join : 'By feather';
          c.querySelector('.lv').hidden = c.querySelector('.off').hidden = true;
        }
        box.append(c);
        this.cards.set(id, {
          el: c,
          lv: c.querySelector('.lv'),
          off: c.querySelector('.off'),
          up: c.querySelector('.up'),
        });
      }
      p.append(el('<div class="box last" hidden></div>'));
      this.lastFight();
    },

    /* ---------- the smithy: three pieces hang on each place on the board ---------- */
    smithy(p, S) {
      const rows = G.gearRows(S),
        at = i => Object.keys(S.seats).find(id => S.seats[id] === i),
        kinds = G.KINDS;
      if (S.doors.forge === 1) {
        S.doors.forge = 2;
        this.temper = true;
      }
      const temper = S.doors.forge && this.temper,
        about = temper
          ? LF.home.forge.smith[S.choices.silverdeep]
          : 'Gear hangs on the places, not on people. Whoever takes a place takes up what’s there.';
      p.innerHTML = `<div class="hearth smith"><canvas></canvas><div class="lv"><b id="iron"></b><span>${ico('iron')}iron</span></div><button class="btn" id="forge">Spend the iron</button></div>${S.doors.forge ? `<div class="seg wide" role="group" aria-label="What to do with the pieces"><button data-side="" aria-pressed="${!temper}">Raise them</button><button data-side="1" aria-pressed="${!!temper}">${LF.home.forge.name}</button></div>` : ''}
      ${temper ? '<p class="dim small">Tap a piece to cool it in the sea, in snow or in soup, or to give it a name.</p>' : ''}
      <div class="forge ${temper ? 'temper' : ''}"><div class="fh"><span></span>${kinds.map(k => `<span>${LF.gearKinds[k].name}<small>${S.kit[k] ? LF.gearKinds[k].does : `after ${LF.halls[0].marker} ${E.gear.kinds[k].boss}`}</small></span>`).join('')}</div>${rows
        .map((g, i) => {
          const id = at(i);
          return `<div class="fr"><div class="who" style="${id ? colours(id) : ''}">${id ? `<i style="background-image:url(${face(id)})"></i>` : '<i></i>'}<b>${id ? H[id].short : 'Empty'}</b></div>${kinds.map(k => `<button data-s="${i}" data-k="${k}" class="${S.named[i + '.' + k] || S.called[i + '.' + k] ? 'named' : ''} ${S.bath[i + '.' + k] || ''}"></button>`).join('')}</div>`;
        })
        .join('')}</div><p class="dim small hangs">${about}</p>${this.known(S)}`;
      this.hearth = { ...this.canvas(p.querySelector('.smith canvas')), draw: (h, t, dt) => this.drawSmithy(h, t, dt) };
      if (this.smith) this.smith.blows = [];
      $('#forge').onclick = () => {
        const next = G.forgeNext(S),
          times = G.forgeAll(S);
        if (times) {
          this.strike(next, times);
          LF.app.changed();
        }
      };
      for (const b of p.querySelectorAll('[data-side]'))
        b.onclick = () => {
          LF.audio.play('tap');
          this.temper = !!b.dataset.side;
          this.build();
        };
      for (const b of p.querySelectorAll('[data-k]'))
        b.onclick = () => {
          if (this.temper && S.doors.forge) {
            LF.audio.play('tap');
            this.piece(+b.dataset.s, b.dataset.k);
          } else if (G.forge(S, +b.dataset.s, b.dataset.k)) {
            this.strike({ seat: +b.dataset.s, kind: b.dataset.k });
            b.classList.remove('pop');
            void b.offsetWidth;
            b.classList.add('pop');
            LF.app.changed();
          }
        };
    },

    /* ---------- the longfire's room in the hall. The painting over it comes from hearth.js, the other rooms are in home.js ---------- */
    fireRoom(p, S) {
      const c = G.fireCost(S),
        all = G.fed(S),
        ash = G.ashes(S),
        now = this.burnNow(S),
        lit = Object.keys(S.choices).length,
        ready = G.hourReady(S),
        J = {
          nets: ['The nets', 'silver from time away'],
          smithy: ['The smithy', 'iron'],
          birds: ['The birds', 'marks'],
        };
      /* starting over. Once it is the best thing they can do, it comes first */
      const again = `<div class="box again ${now ? 'now' : ''}"><h3>Rekindling</h3>${
        ash
          ? `<p class="dim">${T.ashes.box}</p><div class="gain"><div><span>The fire</span><b>${nowNext(
              'Level ' + S.fire,
              ash.fire,
            )}</b></div><div><span>Everyone</span><b>${
              ash.up ? `${this.times(ash.power)} as strong` : 'as strong as now'
            }</b></div><div data-back hidden></div><div data-ahead hidden></div></div><button class="btn big ${
              now ? 'fire' : 'dark'
            }" id="rek">Let it burn down ${ico('ember')} +${num(ash.got)}</button><p class="dim small">${
              T.ashes.keep
            } ${LF.fill(T.ashes.from, { place: stop(G.rekindleTo(S)) })}${
              S.wall ? '' : ' ' + LF.fill(T.ashes.soon, { marker: LF.cairn(S.best).hall.marker })
            }</p>`
          : `<p class="dim">${LF.fill(T.ashes.none, { stop: stop(E.rekindle.from), hall: LF.cairn(E.rekindle.from).hall.name })}</p>`
      }</div>`;
      p.innerHTML = `${now ? again : ''}${this.fireGains(S, { ...S, fire: S.fire + 1 })}
      <div class="row"><button class="btn fire big" id="feed">Feed the fire ${ico('ember')} ${short(c)}</button><button class="btn fire big" id="feedall" ${all.up > 1 ? '' : 'hidden'}>To level ${all.fire}</button></div>
      ${lit ? `<div class="box sun"><h3>The Wolf’s Hour</h3><p class="dim" id="hourtext"></p>${ready ? '<button class="btn big" id="dawn">Let the sun up</button>' : ''}</div>` : ''}
      ${
        S.people
          ? `<div class="box"><h3>${num(S.people)} people from ${homes(S)}</h3><p class="dim small">Each pair of hands adds 2%.</p><div class="jobs">${Object.keys(
              J,
            )
              .map(
                j =>
                  `<div><span class="grow"><b>${J[j][0]}</b><br><small>+${pct(G.jobBonus(S, j) - 1)} ${J[j][1]}</small></span><button data-j="${j}" data-d="-1" aria-label="One fewer at ${J[j][0].toLowerCase()}" ${S.jobs[j] ? '' : 'disabled'}>−</button><b class="n">${S.jobs[j]}</b><button data-j="${j}" data-d="1" aria-label="One more at ${J[j][0].toLowerCase()}" ${S.jobs[j] < S.people ? '' : 'disabled'}>+</button></div>`,
              )
              .join('')}</div></div>`
          : ''
      }
      <div class="box"><h3>Orders while you’re away</h3>${
        S.best >= E.orders.from
          ? `<div class="orders">${[
              ['guard', 'Guard', 'Full silver'],
              ['forage', 'Forage', 'More iron'],
              ['scout', 'Scout', 'More marks'],
            ]
              .map(
                ([k, a, b]) => `<button data-o="${k}" aria-pressed="${S.order === k}">${a}<small>${b}</small></button>`,
              )
              .join('')}</div>`
          : `<p class="dim">From cairn ${E.orders.from} you decide what the band does while you’re away.</p>`
      }</div>
      ${now ? '' : again}`;
      if (this.ahead(S)) this.road($('.again'), this.ahead(S));
      const feed = many => {
        let n = 0;
        while (G.feed(S) && ++n && many);
        if (!n) return;
        LF.audio.play('feed');
        LF.app.changed();
        this.flare = 1;
        this.build();
      };
      $('#feed').onclick = () => feed(false);
      $('#feedall').onclick = () => feed(true);
      for (const b of p.querySelectorAll('[data-o]'))
        b.onclick = () => {
          S.order = b.dataset.o;
          LF.audio.play('tap');
          LF.services.track('order_set', { order: S.order });
          LF.app.changed();
          this.build();
        };
      for (const b of p.querySelectorAll('[data-j]'))
        b.onclick = () => {
          if (G.job(S, b.dataset.j, +b.dataset.d)) {
            LF.audio.play('tap');
            LF.app.changed();
            this.build();
          }
        };
      const d = $('#dawn');
      if (d)
        d.onclick = () => {
          if (G.startHour(S)) {
            LF.audio.play('win');
            LF.app.changed();
            this.kraka(T.hour.starts);
            this.build();
            p.scrollTo({ top: 0, behavior: LF.scene.calm ? 'auto' : 'smooth' }); // it comes up in the open door of the hall
          }
        };
      const r = $('#rek');
      if (r)
        r.onclick = () => {
          LF.sail.early(G.rekindleTo(S));
          this.confirm(
            'Let the fire burn down?',
            `You keep the heroes, their verses, the gear, the longfire and your people. Levels and silver go, and you get ${num(ash.got)} embers.`,
            'Let it burn down',
            () => LF.app.rekindle(),
          );
        };
    },

    /* ---------- feathers and marks ---------- */
    feathers(p, S) {
      const O = E.draws.odds,
        own = G.owned(S),
        away = LF.heroOrder.filter(id => !S.heroes[id] && !H[id].join);
      p.innerHTML = `<div class="hearth far"><canvas></canvas><div class="lv"><b id="feathers"></b><span>${ico('feathers')}feathers</span></div>${away.length ? `<div class="lv right"><span>${away.length} still out there</span></div>` : ''}</div>
      <div class="row"><button class="btn fire grow" id="one">Burn one</button><button class="btn grow" id="ten">Burn ten</button></div>
      <p class="odds">${Object.keys(O)
        .map(r => `<span style="--r:${LF.ranks[r].col}">${LF.ranks[r].name} ${pct(O[r])}</span>`)
        .join(
          '',
        )}<br><span class="dim" id="sure"></span></p><p class="dim small light">Burn a feather and somebody sees the light. Feathers are earned on the road and never sold.</p>
      <div class="box"><div class="row"><h3 class="grow">Ask Kraka for a verse</h3><div class="stock small">${ico('marks')}<b id="marks"></b>marks</div></div><p class="dim small">Three verses make two stars, nine make three, twenty-seven make four.</p><div class="verses">${own
        .map(id => {
          const need = G.nextStar(S, id),
            n = S.heroes[id].n;
          return `<div style="${colours(id)}"><i style="background-image:url(${face(id)})"></i><span class="grow"><b>${H[id].short}</b> ${stars(G.star(S, id), 4)}<br><small>${need ? `${n} of ${need} verses` : 'Every verse is written'}</small></span>${need ? `<button class="btn" data-v="${id}">${ico('marks')}${G.markPrice(id)}</button>` : ''}</div>`;
        })
        .join('')}</div></div>${this.stallOpen(S) ? this.stallCard() : ''}`;
      this.hearth = {
        ...this.canvas(p.querySelector('.far canvas')),
        draw: (h, t, dt) => this.drawFar(h, t, dt, away),
      };
      if ($('#stall')) $('#stall').onclick = () => this.stall();
      $('#one').onclick = () => LF.app.burn(1);
      $('#ten').onclick = () => LF.app.burn(10);
      for (const b of p.querySelectorAll('[data-v]'))
        b.onclick = () => {
          const got = G.buyVerse(S, b.dataset.v);
          if (!got) return;
          LF.audio.play(got.star ? 'win' : 'level');
          this.toast(
            got.id,
            got.star
              ? `<b>${H[got.id].short} has ${got.star} stars</b><br>Stronger, and so is the Oath.`
              : `<b>Another verse about ${H[got.id].short}</b><br>${got.n} of ${G.nextStar(S, got.id)}`,
            { now: true },
          );
          LF.app.changed();
          this.build();
        };
    },

    /* ---------- the saga ---------- */
    saga(p, S) {
      const met = LF.tale.met(S),
        found = LF.halls.filter(
          (h, i) =>
            S.told[`tale.${h.id}.${LF.tale.whole(h.id).id}`] === 1 || S.best >= i * 50 + LF.river.hidden[h.id].at,
        ),
        few = this.allScenes ? met : met.slice(0, 5),
        foes = Object.entries(S.tally.foes).sort((a, b) => b[1] - a[1]),
        kills = Object.entries(S.tally.kills).sort((a, b) => b[1] - a[1]);
      const book = !!S.doors.book;
      p.innerHTML = `<h2>${book ? LF.home.book.name : 'What Kraka has written'}</h2>${this.toldBox(S)}${found.length ? `<div class="found">${found.map(h => `<button data-w="${h.id}" style="background-image:url(assets/map/whole-${h.id}.webp)" aria-label="The whole road through ${h.name}"><span>${h.name}</span></button>`).join('')}${'<i aria-hidden="true">?</i>'.repeat(LF.halls.length - found.length)}</div>` : ''}${
        book
          ? this.book(S)
          : S.log.length
            ? S.log
                .slice(0, 30)
                .map(l => `<div class="verse ${l.kind || ''}">${l.text}<small>${place(l.n || 1)}</small></div>`)
                .join('')
            : '<p class="dim" style="margin-top:8px">Nothing yet. She’s sharpening a quill.</p>'
      }
      ${
        met.length
          ? `<div class="box" style="margin-top:16px"><h3>What was said</h3><div class="scenes">${few
              .map((m, i) => {
                const line = m.s.lines.find(l => l[0] !== '*') || m.s.lines[0];
                const who = line[0].toLowerCase(),
                  seen = who === 'kraka' || !!H[who];
                return `<button data-t="${i}"><i ${seen ? `style="background-image:url(${face(who)})"` : ''}>${seen ? '' : ico('feathers')}</i><span class="grow"><b>${m.s.where}${m.s.when === 'gate' ? '' : `, ${LF.cairn(m.s.n).hall.marker} ${cairnIn(m.s.n)}`}</b><small>${line[0] === '*' ? line[1] : `“${line[1]}”`}</small></span>${m.unread ? '<em>New</em>' : ''}</button>`;
              })
              .join(
                '',
              )}</div>${met.length > few.length ? `<button class="btn dark" id="more" style="width:100%;margin-top:8px">All ${met.length} scenes</button>` : ''}</div>`
          : ''
      }
      <div class="box" style="margin-top:16px"><h3>Her count</h3><div class="tally"><span>Cairns passed</span><b>${num(S.tally.clears)}</b><span>Oaths kept</span><b>${num(S.tally.oaths)}</b><span>Days at the fire</span><b>${num(S.day.n)}</b>${foes.map(([f, n]) => `<span>${LF.foes[f].name}</span><b>${num(n)}</b>`).join('')}</div>${kills.length ? `<h3 style="margin-top:14px">By whose hand</h3><div class="tally">${kills.map(([h, n]) => `<span>${H[h].short}</span><b>${num(n)}</b>`).join('')}</div>` : ''}</div>`;
      if (book) this.bookHands(p, S);
      this.toldHands(p);
      for (const b of p.querySelectorAll('[data-w]'))
        b.onclick = () => LF.tale.play([{ hall: b.dataset.w, s: LF.tale.whole(b.dataset.w) }]);
      const more = $('#more');
      if (more)
        more.onclick = () => {
          this.allScenes = true;
          this.build();
        };
      for (const b of p.querySelectorAll('.scenes [data-t]'))
        b.onclick = () => {
          const q = few[+b.dataset.t];
          LF.tale.play([{ hall: q.hall, s: q.s }], () => this.build());
        };
    },

    /* ---------- arranging: the bench takes the quick row, and two buttons take the tabs ---------- */
    placeBar(nav, S) {
      const C = LF.cairn(S.stage),
        tale = LF.app.tale,
        first = !tale && !Object.keys(S.board).length && !S.tally.clears;
      nav.innerHTML = first
        ? `<button class="btn go" id="go" disabled>Set out</button>`
        : `<button class="btn dark look" id="look" aria-label="Bonds and foes">${ico('look')}</button><button class="btn dark" id="auto">Arrange for me</button><button class="btn go" id="go">${tale ? T.retold.go : `Fight ${C.hall.marker} ${cairnIn(S.stage)}`}</button>`;
      $('#go').onclick = () => LF.app.fight();
      const a = $('#auto'),
        l = $('#look');
      if (l)
        l.onclick = () => {
          this.look = !this.look;
          LF.audio.play('tap');
          this.build(true);
        };
      if (a)
        a.onclick = () => {
          S.auto = true;
          G.autoBoard(S);
          LF.audio.play('place');
          LF.services.track('arrange_for_me', { stage: S.stage });
          LF.app.replaced();
          const sea = G.missed(S),
            one = H[sea[0]];
          if (sea.length > 1)
            this.kraka(
              LF.fill(T.missed.more, {
                heroes: sea
                  .map(id => H[id].short)
                  .join(', ')
                  .replace(/, (?!.*, )/, ' and '),
              }),
              { now: true },
            );
          else if (one)
            this.kraka(LF.fill(T.missed.one, { hero: one.short, she: one.she.toLowerCase(), obj: one.obj }), {
              now: true,
            });
        };
    },
    bench() {
      const S = LF.app.band,
        b = $('#strip'),
        on = Object.keys(S.board).length,
        off = G.owned(S).filter(id => !S.board[id]),
        go = $('#go');
      if (go) go.disabled = !on;
      b.innerHTML = off.length
        ? '<div class="bench"></div>'
        : '<div class="empty">Everyone is on the board. Drag them where you want them.</div>';
      const box = b.firstChild;
      for (const id of off) {
        const sea = G.atSea(S, id),
          t = el(
            `<button class="token ${sea ? 'sea' : ''}" data-id="${id}" style="${colours(id)}" aria-label="${H[id].name}, ${sea ? 'at sea' : 'on the bench'}"><i style="background-image:url(${face(id)})"></i><b>${sea ? 'At sea' : H[id].short}</b></button>`,
          );
        if (sea)
          t.onclick = () =>
            this.toast(id, `<b>${H[id].short} is at sea</b><br>Call the boat back from the harbour, in the hall.`, {
              now: true,
            });
        else t.addEventListener('pointerdown', e => LF.app.lift(id, e, true));
        box.append(t);
      }
      if (off.length && on) {
        const full = `${on} of ${G.places(S)}`,
          t = el(`<span class="dim small" style="padding:0 6px">${full} places taken</span>`);
        box.append(t);
        if (box.scrollWidth > box.clientWidth || t.offsetHeight > 44) t.textContent = full; // many on the bench of a small phone
      }
      if (off.length && !on)
        box.append(
          el('<span class="small" style="padding:0 6px">Drag her onto the board, or tap her and then a square.</span>'),
        );
    },
    arranging(p, S) {
      const n = S.stage,
        C = LF.cairn(n),
        wave = LF.waveFor(n),
        foes = [...new Set(wave.map(f => f.id))],
        count = id => wave.filter(f => f.id === id).length,
        bossKey = C.boss && (C.place.boss === 'barrowking' ? 'audun' : C.place.boss),
        B = LF.countBonds(Object.keys(S.board)),
        own = LF.countBonds(G.owned(S));
      p.innerHTML = `${bossKey ? `<div class="hint">${ico('feathers')}<span>${LF.told.boss_hints[bossKey]}</span></div>` : ''}<div class="box"><h3>Standing against you</h3><div class="list">${foes
        .map(id => {
          const f = LF.foes[id];
          return `<div><span class="grow"><b>${f.boss ? f.name : LF.saga.count(id, count(id))}</b><br><small>${f.boss ? T.bossHint[id] : T.foeHint[id]}</small></span></div>`;
        })
        .join('')}</div></div><div class="box"><h3>Bonds</h3><div class="list">${Object.keys(LF.bonds)
        .filter(k => own[k].n)
        .sort((a, c) => B[c].level - B[a].level || B[c].n - B[a].n)
        .map(k => {
          const d = LF.bonds[k],
            v = B[k],
            names = G.owned(S)
              .filter(id => H[id][d.group] === k)
              .map(id => (S.board[id] ? H[id].short : `<s>${H[id].short}</s>`))
              .join(', ');
          return `<div class="${v.level ? 'on' : ''}"><span class="ico">${ico(k)}</span><span class="grow"><b>${d.name} ${v.n}${v.next ? ' of ' + v.next : ''}</b> <small>${names}</small><br><small>${d.tell(pct(v.value || Object.values(d.at)[0]))}</small></span></div>`;
        })
        .join('')}</div></div>`;
    },
  });
  U.hourText = S => {
    const left = G.hourLeft(S);
    return left ? T.hour.on.replace('{min}', Math.ceil(left / 60e3)) : G.hourReady(S) ? T.hour.ready : T.hour.gone;
  };
  /* what moves while a panel is open */
  U.tick = {
    quick(S) {
      const tight = this.crowded(S);
      for (const b of document.querySelectorAll('#strip .q[data-id]')) {
        const id = b.dataset.id;
        if (!S.heroes[id]) continue;
        const lv = S.heroes[id].lv,
          k = this.step ? null : G.canRaise(S, id, 9999),
          room = G.cap(S) - lv,
          want = this.step ? Math.max(1, Math.min(this.step, room)) : Math.max(1, k.n),
          cost = k?.n ? k.cost : G.costOf(S, id, want),
          full = room <= 0,
          off = full || cost > S.silver,
          html = `${full ? 'Full' : short(cost, tight)}`;
        if (b.seen !== lv + html + off) {
          b.seen = lv + html + off;
          b.querySelector('i').textContent = lv;
          b.querySelector('em').innerHTML = (off ? '' : ico('up')) + html;
          b.classList.toggle('poor', off);
          b.setAttribute(
            'aria-label',
            `${H[id].short}, level ${lv}. ${full ? 'Feed the longfire first' : `Raise for ${short(cost)} silver`}`,
          );
        }
      }
      const all = $('#strip .every');
      if (all) all.disabled = !Object.keys(S.board).some(id => G.canRaise(S, id, 1).n);
    },
    band(S) {
      for (const [id, c] of this.cards) {
        if (!S.heroes[id] || LF.app.unmet(id)) continue;
        const lv = S.heroes[id].lv,
          k = G.canRaise(S, id, this.step || 9999),
          room = G.cap(S) - lv,
          want = this.step ? Math.min(this.step, room) : Math.max(1, k.n),
          capped = room <= 0,
          cost = this.step ? G.costOf(S, id, want) : k.n ? k.cost : G.costOf(S, id, 1);
        c.lv.textContent = 'Level ' + lv;
        c.off.hidden = !!S.board[id];
        const where = G.atSea(S, id) ? 'At sea' : 'Bench';
        if (c.off.textContent !== where) c.off.textContent = where;
        c.up.disabled = capped || cost > S.silver;
        const html = capped
          ? '<small>Feed the fire</small>'
          : `${ico('silver')}${short(cost)}${want > 1 ? `<small>+${want}</small>` : ''}`;
        if (c.html !== html) c.up.innerHTML = c.html = html;
      }
      for (const b of document.querySelectorAll('.seg button'))
        b.setAttribute('aria-pressed', +b.dataset.n === this.step);
      const all = $('#all');
      if (all) all.disabled = !Object.keys(S.board).some(id => G.canRaise(S, id, 1).n);
      U.lastFight();
    },
    smithy(S) {
      const i = $('#iron');
      if (!i) return;
      i.textContent = short(S.iron);
      const f = G.forgeNext(S);
      $('#forge').disabled = !f || S.iron < f.c;
      for (const b of document.querySelectorAll('.forge [data-k]')) {
        const s = +b.dataset.s,
          k = b.dataset.k,
          lv = S.gear[s][k],
          cost = G.gearCost(k, lv),
          side = this.temper && S.doors.forge && S.kit[k],
          html = side
            ? this.temperCell(S, s, k)
            : S.kit[k]
              ? `${this.gear(S, s, k)}<b>${lv}</b><small>${ico('iron')}${short(cost)}</small>`
              : this.gear(S, s, k);
        b.disabled = !S.kit[k] || (!side && S.iron < cost);
        b.classList.toggle('none', !S.kit[k]);
        if (b.seen !== html) b.innerHTML = b.seen = html;
      }
    },
    feathers(S) {
      const f = $('#feathers');
      if (!f) return;
      const n = Math.floor(S.feathers);
      f.textContent = num(n);
      f.nextElementSibling.lastChild.textContent = n === 1 ? 'feather' : 'feathers';
      $('#one').disabled = n < 1;
      $('#ten').disabled = n < 10;
      $('#marks').textContent = short(S.marks);
      const k = G.untilSure(S);
      $('#sure').textContent = S.draws
        ? `${k === 1 ? 'The next one is' : `One of the next ${k} is`} Godbound for certain.`
        : 'The first one to come is Valgard Runeskin.';
      for (const b of document.querySelectorAll('[data-v]')) b.disabled = S.marks < G.markPrice(b.dataset.v);
    },
  };
})();
