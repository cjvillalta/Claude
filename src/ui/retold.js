/* retold.js: what the player sees of Kraka's tellings (engine/telling.js, and main.js from toTale on). A page in the Saga tab with the face of every boss they have beaten, the dock while she tells, and the card afterwards.
   While the band earns behind somebody there is time for it. Then a book lies next to the plate at the top, and opens on that page. What she says is in data/lines.js, under retold. */
(() => {
  const LF = globalThis.LF,
    G = LF.game,
    E = LF.economy.retold,
    H = LF.heroes,
    T = LF.text.retold,
    W = LF.lines.retold,
    U = LF.ui,
    LONG = 25, // when they have to earn for more seconds than this, Kraka offers it the first time
    { $, el, ico, face, num } = U,
    any = a => a[Math.floor(Math.random() * a.length)],
    order = Object.keys(LF.tellings),
    boss = n => LF.cairn(n).place.boss,
    name = n => U.nameOf(boss(n))[0],
    within = n => name(n).replace(/^The /, 'the '); // in the middle of a sentence
  /* nine flames, lit as far as they have won it. was: how many were lit before, so that the new ones catch one after the other. With nothing given they are only small lights, for the page */
  const flames = (n, was) =>
    `<span class="flames" role="img" aria-label="${Math.min(n, E.nine)} of ${E.nine}">${Array.from({ length: E.nine }, (q, i) => `<i class="${i < n ? 'lit' : ''}"${i >= was && i < n ? ` style="--late:${(i - was) * 0.16 + 0.25}s"` : ''}>${was === undefined ? '' : ico('ember')}</i>`).join('')}</span>`;
  /* his face, out of the picture with all twenty (tools/pack-mugs.mjs) */
  const mug = n => {
    const i = order.indexOf(n + '');
    return `<i class="mug" style="--col:${i % 5};--row:${Math.floor(i / 5)}"></i>`;
  };
  const row = (left, right) =>
    `<div class="row"><button class="btn dark grow" data-back>${left}</button><button class="btn fire grow" data-go>${right}</button></div>`;

  Object.assign(U, {
    /* fifth, and 21st once the words run out */
    nthOf: k => T.nth[k - 1] || k + (k % 100 > 10 && k % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][k % 10] || 'th'),
    nth: k => LF.fill(T.telling, { nth: U.nthOf(k) }),

    /* ---------- the page in the Saga tab ---------- */
    toldBox(S) {
      const list = G.tellings(S);
      if (!list.length) return '';
      return `<div class="box"><h3>${T.name}</h3><p class="dim small">${W.rule}</p><div class="mugs">${list
        .map(n => {
          const k = G.toldTo(S, n);
          return `<button data-n="${n}" class="${k >= E.nine ? 'whole' : ''}" aria-label="${LF.foes[boss(n)].name}">${mug(n)}<b>${name(n)}</b>${flames(k)}${k > E.nine ? `<em>${k}</em>` : ''}</button>`;
        })
        .join('')}</div></div>`;
    },
    toldHands(p) {
      for (const b of p.querySelectorAll('.mugs button'))
        b.onclick = () => {
          const n = +b.dataset.n,
            go = () => {
              b.classList.add('busy'); // his picture may still have to come
              LF.app.toTale(n);
            };
          if (G.toldTo(LF.app.S, n) < E.nine) go();
          else this.whole(n, go);
        };
    },
    /* she has told all nine of him. What she left out the first time can be read again here, and there is no end to how big he gets */
    whole(n, go) {
      LF.audio.play('tap');
      const k = G.toldTo(LF.app.S, n),
        d = this.sheet(
          `<div class="pad result told">${mug(n)}<h2>${name(n)}</h2><p class="dim">${LF.fill(T.told[2], { n: k })}</p>${flames(k, k)}<p class="more">${W.bosses[n].left}</p>${row(T.enough, T.more)}</div>`,
        );
      d.querySelector('[data-back]').onclick = () => this.close();
      d.querySelector('[data-go]').onclick = () => {
        this.close();
        go();
      };
    },
    /* the book next to the plate. The first time they have to earn for longer, Kraka says what it is for. show: the plate is up */
    bookmark(S, show) {
      const b = $('#tell'),
        list = show && !this.tab ? G.tellings(S) : [];
      if (b.hidden !== !list.length) b.hidden = !list.length;
      // not before she has counted everything else: there may be a better way to pass the time than waiting
      if (!list.length || S.told.retold || this.age < 4 || this.adding || this.hunt || this.burnt === S.wall) return;
      const { way, silver } = this.aim(S);
      if (way !== 'levels' || this.until(S, silver, S.stage) < LONG) return;
      LF.app.once('retold', () => {
        this.kraka(LF.fill(W.opens, { who: within(list.at(-1)) }));
        b.classList.add('call');
      });
    },
    toBook() {
      $('#tell').classList.remove('call');
      LF.audio.play('tap');
      this.open('saga');
    },

    /* ---------- while she tells ---------- */
    /* on the line at the top there is a mark for every telling, where the stops of a place are otherwise. n: so many have been won, k: the one she is at */
    tellings(marks, n, k) {
      [...marks].forEach((i, at) => {
        const now = at === Math.min(k, 10) - 1;
        i.className = at === E.nine && k <= E.nine ? 'none' : now ? 'now' : at < n ? 'done' : '';
      });
    },
    /* the player has just sat down. Until the first telling is won, she says who is in it */
    sitDown({ n }) {
      this.notes.length = 0;
      if (!G.toldTo(LF.app.S, n)) this.kraka(W.bosses[n].guests, { now: true });
    },
    /* while the band earns behind somebody the way back to the road fills up as the silver comes in, and it is lit once they would win there, or once there is a faster way than waiting. She breaks off and says so.
       What the player knew when they sat down doesn't count: they have their reasons, and are left in peace */
    calls(S) {
      const b = $('#leave'),
        q = this.sits ? LF.app.tale : {},
        { way, would, part } = this.sits ? this.aim(S) : { part: 0 },
        burn = way === 'burn';
      q.knew ??= { would, burn };
      const lit = !!((would && !q.knew.would) || (burn && !q.knew.burn));
      b.classList.toggle('ready', lit);
      b.style.setProperty('--part', would || burn ? 0 : part.toFixed(2));
      if (!this.sits) return;
      if (would && lit && !q.said && !this.ready) {
        q.said = true;
        const who = LF.cairn(S.wall).boss ? within(S.wall) : '';
        LF.services.haptic('light');
        this.kraka(LF.fill(T.pay[!who ? 0 : / and /.test(who) ? 2 : 1], { who }));
      }
      const back = $('#sheet .told [data-back]');
      if (back && lit !== back.classList.contains('call')) {
        back.classList.toggle('call', lit);
        back.textContent = lit ? T.road : T.enough;
      }
    },
    /* below the board while the fight goes on: what she says */
    listen(strip) {
      strip.innerHTML = `<div class="hers"><img src="${face('kraka')}" alt=""><p>${W.each[Math.min(LF.app.tale.k, W.each.length) - 1]}</p></div>`;
    },
    taleBar(nav) {
      nav.innerHTML = `<button class="btn dark" id="anew">${T.again}</button><button class="btn dark" id="point">${T.skip}</button>`;
      $('#anew').onclick = () => LF.app.arrange();
      $('#point').onclick = () => LF.app.cutShort();
    },
    /* every frame: the places she has given away lie on the board as small faces, until whoever it is stands there */
    spots() {
      const A = LF.app,
        q = A.tale,
        list =
          q && A.placing
            ? G.given(A.S, q.n).filter(([id, at]) => q.S.board[id] + '' !== at + '' && A.picked !== id)
            : [],
        key = list.length ? [list.join('|'), innerWidth, innerHeight, LF.scene.dockPx].join() : '';
      if (key === this.spotted) return;
      this.spotted = key;
      $('#spots').innerHTML = list
        .map(([id, at]) => {
          const [x, y] = this.square(at);
          return `<i style="left:${Math.round(x)}px;top:${Math.round(y)}px;${U.colours(id)};background-image:url(${face(id)})"></i>`;
        })
        .join('');
    },

    /* ---------- and when it is over ---------- */
    /* q: the tale, out: what G.tellDone says about it, sum: who did what */
    toldCard(q, out, sum) {
      const S = LF.app.S,
        who = name(q.n),
        rep = sum.rep,
        pc = Math.max(1, Math.round(rep.bossLeft * 100)),
        left = pc + '%',
        was = q.left, // what he had left in the one before, if that was lost as well
        whole = out.was < E.nine && out.to >= E.nine,
        far = out.to > E.nine,
        says = !out.win ? W.lost : far ? W.beyond : whole ? W.nine : W.won,
        line = LF.fill(any(says).replace(/(^|(?<=\. ))[^.]*\{left\}[^.]*\. ?/, ''), { who }), // how much he had left stands above it already
        B = LF.text.beaten,
        pay = [
          ['feathers', out.feathers],
          ['marks', out.marks],
        ].filter(p => p[1]),
        say = `<div class="say"><img src="${face('kraka')}" alt=""><p>${line}</p></div>`;
      q.left = out.win ? 0 : pc;
      const d = this.sheet(
        `<div class="pad result told">${
          out.win
            ? `<h2>${LF.fill(T.told[Math.min(out.to, 3) - 1], { n: out.to })}</h2>${flames(out.to, out.was)}${out.to > out.k ? `<p class="lead">${LF.fill(T.asFar, { nth: this.nthOf(out.to) })}</p>` : ''}${say}${whole ? `<p class="more">${W.bosses[q.n].left}</p>` : ''}${pay.length ? `<p class="pay">${pay.map(([k, n]) => `<span>${ico(k)}${num(n)}</span>`).join('')}</p>` : ''}`
            : `<h2>${this.nth(out.k).replace(/^t/, 'T')}</h2>${flames(out.to, out.to)}<div class="how"><b>${rep.bandLeft > 0 ? B.late + ' ' : ''}${rep.bossLeft ? LF.fill(T.lost, { who, left }) : LF.fill(T.fell, { who })}</b>${was ? `<span>${pc < was ? B.closest : LF.fill(B.before, { pc: was })}</span>` : ''}</div><div class="bar"><i style="width:${pc}%"></i>${was ? `<u style="left:${was}%"></u>` : ''}</div>${say}${G.mayAsk(S, q.n) ? `<button class="btn dark ask" data-ask>${T.ask}</button>` : ''}`
        }${row(T.enough, !out.win ? T.again : whole || far ? T.more : T.bigger)}</div>`,
        { mid: true, hold: true },
      );
      this.meter(d.querySelector('.result'), sum, '.row');
      const on = then => () => {
          this.close();
          then();
        },
        ask = d.querySelector('[data-ask]');
      d.querySelector('[data-back]').onclick = on(() => LF.app.leave());
      d.querySelector('[data-go]').onclick = on(() => LF.app.arrange());
      if (ask)
        ask.onclick = on(() => {
          G.askHer(S, q.n);
          LF.app.arrange();
          const [id, at] = G.given(S, q.n).at(-1),
            P = q.S,
            stands = P.board[id];
          if (stands + '' === at + '') return this.kraka(LF.fill(T.right, { hero: H[id].short }), { now: true });
          this.kraka(LF.fill(W.stood, { hero: H[id].short }), { now: true });
          // a hand shows how, unless somebody has to leave the board first
          if (stands || Object.keys(P.board).length < P.places || Object.values(P.board).some(q => q + '' === at + ''))
            this.way = { id, at, key: G.boardKey(P) };
        });
    },
  });
})();
