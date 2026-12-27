/* forge.js: what the smithy can do once Silverdeep burns. Any piece of gear goes back in the fire, is cooled in the sea, in snow or in soup, and can be given a name.
   The table in the smithy then has two sides. One raises the pieces (panels.js), the other opens them here. */
(() => {
  const LF = globalThis.LF,
    G = LF.game,
    E = LF.economy,
    H = LF.heroes,
    U = LF.ui,
    { $, ico, pct, num, short, face, colours } = U,
    W = LF.home.forge,
    F = E.forge;
  const BATHS = Object.fromEntries(
      W.quench.map(q => [
        q.id,
        {
          ...q,
          gives: { sea: `+${pct(F.sea)} attack`, snow: `+${pct(F.snow)} health`, soup: `Oath ${pct(F.soup)} sooner` }[
            q.id
          ],
        },
      ]),
    ),
    NAMELESS = { weapon: 'A plain weapon', armour: 'Plain armour', keepsake: 'A plain keepsake' };
  const holder = (S, seat) => Object.keys(S.seats).find(id => S.seats[id] === seat);
  Object.assign(U, {
    BATHS,
    /* one cell of the table on its forge side */
    temperCell(S, seat, kind) {
      const key = seat + '.' + kind,
        b = BATHS[S.bath[key]],
        name = G.calledOf(S, key);
      return `${ico(b ? b.id : kind)}<b>${b ? { sea: 'Sea', snow: 'Snow', soup: 'Soup' }[b.id] : 'Plain'}</b>${name ? `<small>${name}</small>` : ''}`;
    },
    piece(seat, kind) {
      const S = LF.app.S,
        key = seat + '.' + kind,
        id = holder(S, seat),
        lv = S.gear[seat]?.[kind] || 0,
        name = G.calledOf(S, key),
        found = S.named[key] && LF.pieceFor(S.named[key], G.places(S));
      let pick = null;
      const had = Object.values(S.called),
        ideas = W.suggestions.filter(n => !had.includes(n)),
        from = Math.floor(Math.random() * ideas.length),
        chips = Array.from(
          { length: Math.min(4, ideas.length) },
          (_, i) => ideas[(from + i * 5) % ideas.length],
        ).filter((n, i, a) => a.indexOf(n) === i);
      const d = this
        .sheet(`<button class="close" aria-label="Close">×</button><div class="anvil ${S.bath[key] || ''}">${ico(kind)}<div class="steam">${'<i></i>'.repeat(7)}</div></div><div class="pad piece"><h2>${name || NAMELESS[kind]}</h2><p class="dim small">${id ? `${H[id].short} has it. ` : 'Nobody stands in that place now. '}Level ${lv}.${found?.line ? ' ' + found.line : ''}</p>
      <div class="baths" role="group" aria-label="Where to cool it">${W.quench
        .map(q => {
          const on = S.bath[key] === q.id;
          return `<button data-b="${q.id}" class="${q.id}" ${on ? 'disabled' : ''} aria-pressed="${on}">${ico(q.id)}<span class="grow"><b>${q.name}</b><small>${q.does}</small></span><em>${on ? 'Now' : BATHS[q.id].gives}</em></button>`;
        })
        .join('')}</div>
      <button class="btn fire big" id="quench" disabled></button><p class="dim small" style="margin-top:7px">It always works, and it can be done again. What was there before is gone.</p>
      <div class="box"><h3>${name ? 'Its name' : 'It wants a name'}</h3>${name ? '' : `<p class="dim small">${W.asks.replace(/^[^.]*\. /, '')}</p>`}<div class="row field"><input id="thing" class="grow" maxlength="20" autocomplete="off" spellcheck="false" placeholder="A name" aria-label="Its name" value="${S.called[key] || ''}"><button class="btn dark" id="christen">Write it down</button></div><div class="chips">${chips.map(n => `<button>${n}</button>`).join('')}</div></div></div>`);
      const go = d.querySelector('#quench'),
        cost = G.bathCost(S, key),
        show = () => {
          go.disabled = !pick || S.iron < cost;
          go.innerHTML =
            pick && S.iron < cost
              ? `It takes ${ico('iron')}${short(cost)}, you have ${short(S.iron)}`
              : `${pick ? `Cool it ${pick === 'sea' ? 'in the sea' : 'in ' + pick}` : S.bath[key] ? 'Choose another bath' : 'Choose a bath'} ${ico('iron')}${short(cost)}`;
        };
      show();
      for (const b of d.querySelectorAll('[data-b]'))
        b.onclick = () => {
          pick = b.dataset.b;
          LF.audio.play('tap');
          for (const o of d.querySelectorAll('[data-b]')) o.classList.toggle('on', o === b);
          show();
        };
      go.onclick = () => {
        if (!pick || !G.quench(S, key, pick)) return;
        const anvil = d.querySelector('.anvil'),
          what = pick;
        LF.audio.play('forge');
        LF.services.haptic('heavy');
        LF.services.track('quench', { kind, what });
        for (const b of d.querySelectorAll('button:not(.close)')) b.disabled = true;
        anvil.className = 'anvil hot';
        setTimeout(
          () => {
            anvil.className = `anvil ${what} hiss`;
            LF.audio.play('feed');
          },
          LF.scene.calm ? 100 : 750,
        );
        setTimeout(
          () => {
            if (!d.isConnected) return;
            this.kraka(BATHS[what].line, { now: true });
            LF.app.changed();
            this.build();
            this.piece(seat, kind);
          },
          LF.scene.calm ? 500 : 2300,
        );
      };
      const box = d.querySelector('#thing'),
        keep = () => {
          const n = this.clean(box.value, 20);
          if (n) S.called[key] = n;
          else delete S.called[key];
          LF.audio.play('place');
          if (n) {
            const said = LF.saga.say(S, 'piece_named', { thing: n, ...(id ? { hero: H[id].short } : {}) });
            this.kraka(said, { now: true });
            LF.saga.write(S, said, 'forge');
            LF.services.track('piece_named');
          }
          LF.app.changed();
          this.build();
          this.close();
        };
      d.querySelector('#christen').onclick = keep;
      box.onkeydown = e => {
        e.stopPropagation();
        if (e.key === 'Enter') keep();
      };
      for (const c of d.querySelectorAll('.chips button'))
        c.onclick = () => {
          LF.audio.play('tap');
          box.value = c.textContent;
        };
    },
    /* everything that has a name or has been cooled somewhere, for the list under the table */
    known(S) {
      const keys = [...new Set([...Object.keys(S.named), ...Object.keys(S.called), ...Object.keys(S.bath)])];
      if (!keys.length) return '';
      return `<div class="box"><h3>Pieces worth knowing</h3>${keys
        .map(key => {
          const [seat, kind] = key.split('.'),
            n = S.named[key],
            q = n && LF.pieceFor(n, G.places(S)),
            id = holder(S, +seat),
            b = BATHS[S.bath[key]],
            who = id ? ` for ${H[id].short}` : '',
            does = [
              n && `10% more ${LF.gearKinds[kind].does}${who}.`,
              b && `Cooled ${b.name.toLowerCase()}, ${b.gives.replace(/^Oath/, 'the Oath')}${n ? '' : who}.`,
            ]
              .filter(Boolean)
              .join(' ');
          return `<div class="named-row">${ico(kind)}<span><b>${G.calledOf(S, key) || (n ? `A better ${kind}` : NAMELESS[kind])}</b><br><small>${q?.line ? q.line + ' ' : ''}${does || (id ? `${H[id].short} has it.` : '')}</small></span></div>`;
        })
        .join('')}</div>`;
    },
  });
})();
