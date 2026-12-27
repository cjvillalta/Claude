/* sheets.js: the moments that take the whole screen. Heroes, the return, arrivals, the road map, raid or settle, settings. */
(() => {
  const LF = globalThis.LF,
    G = LF.game,
    E = LF.economy,
    H = LF.heroes,
    T = LF.text,
    U = LF.ui,
    { $, ico, pct, num, short, card, colours, stars } = U;
  Object.assign(U, {
    hero(id) {
      const S = LF.app.S,
        h = H[id],
        s = G.stats(S, id),
        B = LF.bonds,
        n = S.heroes[id].n,
        need = G.nextStar(S, id),
        star = G.star(S, id),
        price = G.markPrice(id),
        shop = S.best >= E.draws.from && need;
      LF.audio.play('tap');
      const d = this
        .sheet(`<button class="close" aria-label="Close">×</button><div class="poster" style="${colours(id)};background-image:url(${card(id)})"><h1>${h.name}<span>${LF.ranks[h.rank].name} ${stars(star, 4)}</span></h1></div><div class="pad"><div class="facts"><span>Oath of ${h.god}</span><span>${ico(h.kin)}${B[h.kin].name}</span><span>${ico(h.calling)}${B[h.calling].name}</span><span>Reach ${h.reach}</span></div><p style="font-size:19px">${h.line}</p>
      <div class="gain" style="margin-top:14px"><div><span>Attack</span><b>${short(s.attack)}</b></div><div><span>Health</span><b>${short(s.hp)}</b></div><div><span>Blows a second</span><b>${(1 / h.every).toFixed(1)}</b></div><div><span>Level</span><b>${G.level(S, id)}</b></div></div>
      <h3>${h.oath.name}</h3><p style="font-size:17px" class="dim">“${h.oath.says}” ${h.oath.does}</p>
      <div class="row" style="margin-top:14px"><span class="grow"><b>${need ? `${n} of ${need} verses` : 'Every verse is written'}</b><br><small class="dim">${need ? `${star + 1} stars: half as strong again` : 'Four stars'}</small></span>${shop ? `<button class="btn" id="verse" ${S.marks < price ? 'disabled' : ''}>Another verse ${ico('marks')}${price}</button>` : ''}</div></div>`);
      const v = d.querySelector('#verse');
      if (v)
        v.onclick = () => {
          const got = G.buyVerse(S, id);
          if (got) {
            LF.audio.play(got.star ? 'win' : 'level');
            LF.app.changed();
            this.build();
            this.hero(id);
          }
        };
    },

    /* the return: Kraka tells it one line at a time, then the player takes the spoils */
    homecoming(st, lines, gift, home, done) {
      const p = st.pay,
        bits = [
          ['silver', p.silver],
          ['ember', st.embers],
          ['iron', p.iron + st.iron + (gift?.iron || 0) + home.iron],
          ['marks', p.marks + (gift?.marks || 0) + home.marks],
          ['feathers', st.feathers + (gift?.feathers || 0) + home.feathers],
        ].filter(b => b[1] >= 1);
      const d = this.sheet(
        `<div class="kraka"><header><h1>While you<br>were away</h1><p class="by">as told by Kraka</p></header><ol>${[...lines, ...(gift ? [T.gift(gift)] : [])].map(l => `<li>${l}</li>`).join('')}</ol><div class="spoils">${bits.map(([k, n]) => `<span>${ico(k)}${n >= 1e7 ? short(n) : num(n)}</span>`).join('')}</div><button class="btn big fire">Take the spoils</button></div>`,
        { full: true, hold: true },
      );
      const li = [...d.querySelectorAll('li')];
      li.forEach((l, i) => setTimeout(() => l.classList.add('in'), 250 + i * 1100));
      d.querySelector('ol').onclick = () => li.forEach(l => l.classList.add('in'));
      LF.audio.play('home');
      d.querySelector('.btn').onclick = () => {
        LF.audio.start();
        LF.audio.play('purse');
        this.close();
        done();
      };
    },

    /* a short scene at the door: tap to hear the next line. A line by "*" is what everyone sees */
    scene(id, lines, done) {
      const d = this.sheet(
          `<div class="door"><div class="poster" style="${colours(id)};background-image:url(${card(id)})"><h1>${H[id].name}</h1></div><div class="talk"></div><p class="dim tap">Tap to go on</p></div>`,
          { full: true, hold: true },
        ),
        talk = d.querySelector('.talk');
      let i = 0;
      LF.audio.play('home');
      const step = () => {
        if (i >= lines.length) {
          this.close();
          done?.();
          return;
        }
        const [who, words] = lines[i++],
          key = who.toLowerCase(),
          mine = key === id;
        talk.append(
          this.el(
            who === '*'
              ? `<p class="aside">${words}</p>`
              : `<p class="${mine ? 'mine' : ''}"><b>${who}</b>${words}</p>`,
          ),
        );
        LF.audio.play('tap');
        if (i >= lines.length) d.querySelector('.tap').textContent = 'Tap to let them in';
        talk.scrollTop = 9999;
      };
      d.onclick = step;
      step();
    },
    arrival(id, done) {
      const S = LF.app.S,
        A = LF.told.arrivals[id];
      if (!A) {
        done?.();
        return;
      }
      const swap = LF.told.arrivals_if_missing.groa_without_dagny;
      this.scene(id, id === 'groa' && !S.heroes.dagny ? swap : A, done);
    },

    /* Raid or Settle, once its hall is won */
    choice(hall, done) {
      const S = LF.app.S,
        c = T.choice[hall],
        R = E.choice,
        pay = w => {
          const x = R[w];
          return x.hours
            ? `${x.hours} hours of pay at once`
            : `${x.embers} embers and ${x.minutes >= 1 ? 'a heap of' : 'a little'} silver now`;
        };
      const d = this.sheet(
          `<div class="choice ${hall}"><header style="background-image:url(assets/scenes/choice-${hall}.webp)"></header><p>${c.one}</p><p>${c.two}</p><div class="pair"><button class="raid" data-c="raid"><b>${c.raid[0]}</b><small>${c.raid[1]}</small><em>${pay('raid')}</em></button><button class="settle" data-c="settle"><b>${c.settle[0]}</b><small>${c.settle[1]}</small><em>${pay('settle')}, and twelve pairs of hands for good</em></button></div><p class="dim small">Either way, a lamp is lit, there’s room for a ${['sixth', 'seventh', 'eighth'][Object.keys(S.choices).length] || 'new'} at the board, and the sun is back for an hour a day.</p><button class="btn big fire" disabled>Choose one</button></div>`,
          { full: true, hold: true },
        ),
        go = d.querySelector('.btn.big');
      /* it can't be taken back, so it takes two taps: one to choose, one to say so */
      let w = null;
      for (const b of d.querySelectorAll('[data-c]'))
        b.onclick = () => {
          w = b.dataset.c;
          LF.audio.play('tap');
          for (const o of d.querySelectorAll('[data-c]')) o.classList.toggle('on', o === b);
          d.querySelector('.pair').classList.add('chosen');
          go.disabled = false;
          go.textContent = c[w][0];
        };
      go.onclick = () => {
        if (!w) return;
        this.close();
        done(w);
      };
    },

    /* what an empty place in a paper looks like until cisco fills it in */
    paper(id, back) {
      const P = LF.papers[id],
        M = LF.maker,
        fill = t => t.replace(/\{(\w+)\}/g, (m, k) => M[k] || `[${LF.blanks[k]}]`);
      const d = this.sheet(
        `<button class="close" aria-label="Back">×</button><div class="pad paper"><h2>${P.title}</h2>${P.text.map(([h, t]) => `<p>${h ? `<b>${h}.</b> ` : ''}${fill(t)}</p>`).join('')}</div>`,
        { full: true },
      );
      d.querySelector('.close').onclick = () => (back ? back() : this.settings());
    },
    /* a tester pastes this to us. What happened in the game, and nothing about who they are */
    report() {
      const S = LF.app.S,
        m = Math.round(S.played / 60),
        slow = LF.app.frames ? Math.round((LF.app.late / LF.app.frames) * 100) : 0;
      return `Longfire test report, version ${LF.build.version} (${LF.build.kind})\nBest stage ${S.best}, now at ${S.stage}. Played ${m >= 60 ? `${Math.floor(m / 60)} h ` : ''}${m % 60} min on ${S.day.n} ${S.day.n === 1 ? 'day' : 'days'}. Rekindled ${S.runs}, feathers burned ${S.draws}, slow frames ${slow}%.\nChoices ${JSON.stringify(S.choices)}, tries at the wall ${S.tries}.\n${JSON.stringify(LF.services.events.slice(-250))}`;
    },
    settings() {
      const S = LF.app.S,
        st = S.settings,
        A = LF.app,
        row = (k, t, on) =>
          `<label class="set">${t}<input type="checkbox" data-k="${k}" ${(st[k] ?? on) ? 'checked' : ''}></label>`,
        key = (a, t) => `<button class="btn dark" data-a="${a}">${t}</button>`;
      const d = this
        .sheet(`<button class="close" aria-label="Close">×</button><div class="pad"><h2>Settings</h2>${row('sound', 'Sounds')}${row('music', 'Music', true)}${row('large', 'Larger text')}${row('calm', 'Less motion')}${row('sail', 'Ship map after every win', true)}
      <div class="box"><h3>Your save</h3><p class="dim small">The game saves itself on this device every few seconds.</p><div class="tools">${key('copy', 'Copy save code')}${key('load', 'Load a code')}${key('wipe', 'Start over')}</div><div class="code"></div></div>
      <div class="box"><h3>About Longfire</h3><div class="tools">${key('report', 'Test report')}${key('privacy', 'Privacy policy')}${key('credits', 'Credits and licences')}</div><div class="code"></div></div>
      ${LF.tester ? `<div class="box"><h3>For testing</h3><p class="dim small">These won’t be in the finished game.</p><div class="tools">${LF.tester.map(([t], i) => key('t' + i, t)).join('')}</div></div>` : ''}<p class="dim small version">Version ${LF.build.version}</p></div>`);
      for (const i of d.querySelectorAll('[data-k]'))
        i.onchange = () => {
          st[i.dataset.k] = i.checked;
          A.applySettings();
          A.changed();
        };
      /* copied straight away where the phone allows it, and always shown, so it can be copied by hand */
      const show = async (b, text, word) => {
        const box = b.closest('.box').querySelector('.code');
        box.innerHTML = '<p class="small"></p><textarea readonly aria-label="Text to copy"></textarea>';
        const t = box.lastChild;
        t.value = text;
        box.firstChild.textContent = (await LF.services.copy(text)) ? word : 'Select the text and copy it.';
        if (!box.firstChild.textContent.startsWith(word)) t.select();
        t.scrollIntoView({ block: 'nearest' });
      };
      const acts = {
        copy: b => show(b, LF.save.code(S), 'Copied. Paste it somewhere safe.'),
        report: b => show(b, this.report(), 'Copied. Paste it into a message to us.'),
        privacy: () => this.paper('privacy'),
        credits: () => this.paper('credits'),
        load: b => {
          const box = b.closest('.box').querySelector('.code');
          box.innerHTML =
            '<textarea placeholder="Paste a save code here" aria-label="Save code"></textarea><button class="btn" style="margin-top:6px;width:100%">Use this save</button>';
          const [t, go] = box.children;
          t.focus();
          go.onclick = () => {
            const s = LF.save.fromCode(t.value);
            if (!s?.heroes) {
              go.textContent = 'That code can’t be read';
              return;
            }
            this.confirm(
              'Use this save?',
              `It’s from stage ${s.best || 1}. The one on this device, at stage ${S.best || 1}, is replaced.`,
              'Use it',
              () => A.adopt(s),
            );
          };
        },
        wipe: () =>
          this.confirm('Start over?', 'This deletes your save on this device, for good.', 'Start over', () => A.wipe()),
      };
      LF.tester?.forEach(([, f], i) => {
        acts['t' + i] = () => {
          this.close();
          f();
        };
      });
      for (const b of d.querySelectorAll('[data-a]')) b.onclick = () => acts[b.dataset.a](b);
    },
  });
})();
