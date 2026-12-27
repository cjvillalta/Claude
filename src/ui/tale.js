/* tale.js: short scenes between the fights. Whoever speaks stands large in front of the road, with their words under them.
   The words are in data/scenes.js, who has a portrait in data/people.js. Every scene plays once, when somebody is watching. The rest wait in the saga to be read.
   S.told['tale.<hall>.<id>'] is 1 once a scene has played, and 2 while it waits unread. */
(() => {
  const LF = globalThis.LF,
    H = LF.heroes,
    U = LF.ui,
    { $, el } = U,
    key = (hall, s) => `tale.${hall}.${s.id}`;
  const BACK = { Vaka: 'vaka', 'A hill, a long way off': 'hill' }; // places that aren't on the road have a picture of their own
  /* lines that have a painting of their own. It fills the screen, and nobody stands in front of it. `lamp` is the hall at Vaka, where one more lamp over the door catches fire */
  const SHOWN = {
    'fellsend.prologue': { 9: 'coal' },
    'fellsend.settle': { 5: 'morning' },
    'fellsend.raid': { 2: 'crooked', 5: 'prints' },
    'fellsend.the_hearthstone': { 0: 'lamp', 1: 'ash', 2: 'words' },
    'keelroof.settle': { 5: 'sea' },
    'keelroof.raid': { 6: 'shoes' },
    'keelroof.the_hearthstone': { 0: 'lamp' },
    'keelroof.the_door_raid': { 0: 'shoes' },
    'brightholt.settle': { 13: 'waits' },
    'brightholt.raid': { 8: 'listens' },
    'brightholt.the_hearthstone': { 0: 'lamp' },
    'silverdeep.settle': { 9: 'otter' },
    'silverdeep.raid': { 6: 'whisker' },
    'silverdeep.the_hearthstone': { 0: 'lamp' },
  };
  const SOUND = {
    coal: 'feed',
    morning: 'home',
    crooked: 'wave',
    prints: 'step',
    words: 'lead',
    sea: 'wave',
    waits: 'sit',
    listens: 'woods',
    otter: 'coin',
    whisker: 'out',
  };
  const CHANGED = { 'fellsend.settle': { fenrir: 'fenrir_free' } }; // who looks different in one scene: when Fenrir speaks here, the sword is out
  const shown = q => SHOWN[`${q.hall}.${q.s.id}`] || {};
  const painting = name => `assets/scenes/${name === 'lamp' ? 'vaka' : name}.webp`;
  const CATCH = 1100; // how long the lamp stays cold, in milliseconds
  const NAMED = 'fellsend.prologue'; // under its last painting stands the name of the game
  const face = (who, q) => {
    const id = LF.faces[who.toLowerCase()] || who.toLowerCase();
    return CHANGED[`${q.hall}.${q.s.id}`]?.[id] || id;
  };
  const box = el(
    `<section id="tale" hidden role="dialog" aria-modal="true" aria-label="A scene"><div class="back"></div><div class="folk"></div><div class="one"></div><h1><strong>Longfire</strong><small>The gods are dead. Their promises aren’t.</small></h1><div class="words" aria-live="polite"><b></b><p></p><i></i></div><button class="skip">Skip</button></section>`,
  );
  $('#sheet').before(box);
  const T = {
    on: false,
    fits(S, hall, s) {
      return (
        (!s.needs || s.needs.every(id => S.heroes[id])) &&
        (!s.only || s.only === S.choices[hall]) &&
        (!s.only_if || S.choices[s.only_if.hall] === s.only_if.choice)
      );
    },
    /* what is due now: `before` or `after` the fight at cairn n, or `settle`, `raid` and `end` once its hall is won */
    due(S, n, when) {
      const C = LF.cairn(n),
        hall = C.hall.id;
      if (C.again) return [];
      const w = this.whole(hall),
        list = LF.scenes[hall] || [];
      return [...list, ...(list.includes(w) ? [] : [w])]
        .filter(s => s.n === n && s.when === when && !S.told[key(hall, s)] && this.fits(S, hall, s))
        .map(s => ({ hall, s }));
    },
    /* the scene in which the camera pulls back from the whole river. Fellsend has one of its own; in the other halls it stays quiet until the picture is there, and then Kraka reads what she wrote about the stop */
    whole(hall) {
      const { at } = LF.river.hidden[hall];
      return ((this.wholes ??= {})[hall] ??= (LF.scenes[hall] || []).find(s => s.id === 'the_map') || {
        id: 'whole',
        n: LF.halls.findIndex(h => h.id === hall) * 50 + at,
        when: 'before',
        where: 'Vaka',
        lines: [['Kraka', LF.stops[hall][at].note]],
        quiet: true,
      });
    },
    /* whatever the band passed with nobody watching waits in the saga. Returns the newest of it */
    catchUp(S) {
      let last = null;
      for (const hall in LF.scenes)
        for (const s of LF.scenes[hall]) {
          if (
            S.told[key(hall, s)] ||
            s.n > S.best ||
            s.when === 'gate' ||
            (['settle', 'raid', 'end'].includes(s.when) && !S.choices[hall]) ||
            (['settle', 'raid'].includes(s.when) && s.when !== S.choices[hall]) ||
            !this.fits(S, hall, s)
          )
            continue;
          S.told[key(hall, s)] = 2;
          last = { hall, s };
        }
      return last;
    },
    /* everything met so far, newest first */
    met(S) {
      const out = [];
      for (const hall in LF.scenes)
        for (const s of LF.scenes[hall])
          if (S.told[key(hall, s)]) out.push({ hall, s, unread: S.told[key(hall, s)] === 2 });
      return out.reverse();
    },

    unread(S) {
      for (const hall in LF.scenes) for (const s of LF.scenes[hall]) if (S.told[key(hall, s)] === 2) return true;
      return false;
    },

    /* play a list of scenes, then go on */
    play(list, done) {
      if (!list.length) {
        done?.();
        return;
      }
      if (this.on) {
        this.queue.push(...list);
        const was = this.done;
        this.done = () => {
          was?.();
          done?.();
        };
        return;
      }
      this.on = true;
      for (const q of list) for (const p of Object.values(shown(q))) new Image().src = painting(p);
      this.queue = list.slice();
      this.done = done;
      LF.scene.still = true;
      clearTimeout(this.out);
      box.hidden = false;
      box.classList.remove('gone');
      $('#app').classList.add('telling');
      U.quiet();
      LF.audio.play('home');
      this.scene();
    },
    scene() {
      const q = this.queue.shift();
      if (!q) {
        this.end();
        return;
      }
      const S = LF.app.S;
      S.told[key(q.hall, q.s)] = 1;
      this.now = q;
      this.i = -1;
      this.folk = [];
      box.querySelector('.folk').innerHTML = '';
      LF.sail.fold();
      box.classList.remove('hush');
      const all = !!LF.river.hidden[q.hall] && q.s === this.whole(q.hall),
        b = !all && BACK[q.s.where],
        back = box.querySelector('.back');
      box.classList.toggle('skin', all);
      back.replaceChildren();
      back.style.backgroundImage = b ? `url(assets/scenes/${b}.webp)` : '';
      if (b === 'vaka') this.hearth(back);
      box.classList.remove('shown', 'named', 'dawn');
      this.away = !!b; // the scene is somewhere else, and its painting fills the screen
      box.classList.toggle('away', this.away);
      LF.services.track('scene', { id: q.s.id });
      if (all) {
        LF.sail.whole(q.hall);
        if (q.s.quiet) {
          this.hush();
          return;
        }
      }
      this.step();
    },
    /* the hall at Vaka is a painting, but its fire and the lamps over the door are alive. burning: only so many of them burn, and the last one catches while you look */
    hearth(back, burning) {
      const cv = el('<canvas></canvas>'),
        x = cv.getContext('2d'),
        q = Math.min(2, devicePixelRatio || 1),
        from = performance.now();
      back.append(cv);
      const draw = now => {
        if (!cv.isConnected || box.hidden) return;
        const w = back.clientWidth,
          h = back.clientHeight;
        if (cv.width !== Math.round(w * q) || cv.height !== Math.round(h * q)) {
          cv.width = Math.round(w * q);
          cv.height = Math.round(h * q);
        }
        x.setTransform(q, 0, 0, q, 0, 0);
        const caught = LF.scene.calm ? 1 : Math.min(1, Math.max(0, (now - from - CATCH) / 900)),
          there = U.vaka(x, w, h, LF.scene.calm ? 0 : now / 1000, null, burning && [burning, caught]);
        if (!there || !LF.scene.calm) requestAnimationFrame(draw);
      };
      requestAnimationFrame(draw);
    },
    /* the painting of one line. If there is one already, the new one comes up over it */
    paint(name) {
      const one = box.querySelector('.one'),
        there = box.classList.contains('shown'),
        e = el(`<div data-of="${name}"${there ? ' class="over"' : ''}></div>`);
      clearTimeout(this.clear);
      if (!there) one.replaceChildren();
      e.style.backgroundImage = `url(${painting(name)})`;
      one.append(e);
      if (name === 'lamp') this.hearth(e, LF.halls.findIndex(h => h.id === this.now.hall) + 1);
      if (name === 'lamp') setTimeout(() => one.lastChild === e && LF.audio.play('feed'), LF.scene.calm ? 0 : CATCH);
      else if (SOUND[name]) LF.audio.play(SOUND[name]);
      if (name === 'morning') box.classList.add('dawn');
      if (there) this.clear = setTimeout(() => [...one.children].forEach(c => c !== e && c.remove()), 1000);
    },
    /* the name of the game, once, in the place of the words under the last painting of the prologue. It goes by itself, or with a tap */
    name() {
      if (this.named || !box.classList.contains('shown') || `${this.now.hall}.${this.now.s.id}` !== NAMED) return false;
      this.named = true;
      box.classList.add('named');
      LF.audio.play('win');
      this.wait = setTimeout(() => this.scene(), 4200);
      return true;
    },
    /* no words until the picture is there */
    hush() {
      box.classList.add('hush');
      this.busy = 0;
      clearTimeout(this.wait);
      this.wait = setTimeout(() => this.speak(), LF.scene.calm ? 300 : 2900);
    },
    speak() {
      clearTimeout(this.wait);
      LF.sail.reveal();
      this.wait = setTimeout(
        () => {
          if (!box.classList.contains('hush')) return;
          box.classList.remove('hush');
          this.step();
        },
        LF.scene.calm ? 200 : 1700,
      );
    },
    /* a tap: first the rest of the line at once, then the next one */
    step() {
      if (box.classList.contains('hush')) {
        if (LF.sail.all?.shown) {
          box.classList.remove('hush');
          clearTimeout(this.wait);
        } else {
          this.speak();
          return;
        }
      }
      const p = box.querySelector('p');
      if (this.busy && !p.classList.contains('all')) {
        p.classList.add('all');
        this.busy = 0;
        return;
      }
      clearTimeout(this.wait);
      const s = this.now.s;
      if (++this.i >= s.lines.length) {
        if (!this.name()) this.scene();
        return;
      }
      if (s.id === 'fenrir_before') LF.scene.woke = true;
      if (s.id === 'the_map') {
        if (this.i === 1) LF.sail.flare();
        if (this.i === 3) LF.sail.reveal();
      }
      let [who, words] = s.lines[this.i];
      if (who === '{teller}') who = s.teller[LF.app.S.choices[this.now.hall]];
      const all = who === '*',
        id = face(who, this.now);
      if (!all) this.stand(id, who);
      for (const f of this.folk) f.el.classList.toggle('on', !all && f.id === id);
      box.classList.toggle('all', all);
      const one = shown(this.now)[this.i];
      if (one) this.paint(one);
      else if (box.classList.contains('shown'))
        this.clear = setTimeout(() => box.querySelector('.one').replaceChildren(), 600);
      box.classList.toggle('shown', !!one);
      const name = box.querySelector('b');
      name.textContent = all ? '' : who;
      name.hidden = all;
      const ground = H[id]?.field[0] || (id === 'kraka' ? '#3f4f8c' : '#4b3457');
      name.style.setProperty('--c', ground);
      name.classList.toggle('pale', LF.sums.pale(ground));
      const list = words.split(' '),
        fast = LF.scene.calm;
      p.className = fast ? 'all' : '';
      p.innerHTML = list.map((w, i) => `<span style="animation-delay:${i * 38}ms">${w}</span>`).join(' ');
      this.busy = fast ? 0 : 1;
      this.wait = setTimeout(
        () => {
          this.busy = 0;
        },
        list.length * 38 + 160,
      );
    },
    /* two can stand on the screen. A third takes the place of whoever has been quiet longest */
    stand(id, who) {
      const f = this.folk.find(x => x.id === id);
      if (f) {
        f.at = this.i;
        return;
      }
      if (!LF.people.includes(id)) return;
      let side = this.folk.length ? (this.folk[0].side === 'left' ? 'right' : 'left') : 'left';
      if (this.folk.length > 1) {
        const old = this.folk.reduce((a, b) => (b.at < a.at ? b : a));
        side = old.side;
        old.el.classList.add('off');
        setTimeout(() => old.el.remove(), 260);
        this.folk = this.folk.filter(x => x !== old);
      }
      const e = el(`<img class="${side}" src="assets/people/${id}.webp" alt="${who}">`);
      box.querySelector('.folk').append(e);
      this.folk.push({ id, el: e, side, at: this.i });
      box.querySelector('.folk').classList.toggle('two', this.folk.length > 1);
    },
    end() {
      if (!this.on) return;
      this.on = false;
      LF.sail.fold();
      this.queue = [];
      clearTimeout(this.wait);
      this.busy = 0;
      LF.scene.still = false;
      box.classList.add('gone');
      $('#app').classList.remove('telling');
      this.out = setTimeout(() => {
        box.hidden = true;
      }, 240);
      LF.save.store(LF.app.S);
      const d = this.done;
      this.done = null;
      d?.();
      if (!this.on && U.notes.length && !U.noting) U.nextNote();
    },
    /* the portraits for the next few cairns, fetched before anybody needs them, and the picture for the choice at the end of the hall */
    warm(S) {
      const n = S.stage,
        C = LF.cairn(n);
      if (n % 50 === 0 && !S.choices[C.hall.id]) new Image().src = `assets/scenes/choice-${C.hall.id}.webp`;
      for (const s of LF.scenes[C.hall.id] || [])
        if (s.n >= n && s.n <= n + 6)
          for (const [who] of s.lines) {
            const id = face(who, { hall: C.hall.id, s });
            if (LF.people.includes(id) && !this.had?.has(id)) {
              (this.had ??= new Set()).add(id);
              new Image().src = `assets/people/${id}.webp`;
            }
          }
    },
  };
  box.onclick = e => {
    if (e.target.closest('.skip')) {
      LF.audio.play('tap');
      T.end();
    } else {
      LF.audio.play('tap');
      T.step();
    }
  };
  addEventListener('keydown', e => {
    if (T.on && (e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault();
      T.step();
    } else if (T.on && e.key === 'Escape') T.end();
  });
  LF.tale = T;
})();
