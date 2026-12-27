/* deeds.js: who did what in the last fight, for whoever wants to know where the band's strength lies.
   The card after a defeat opens it (wall.js), it stands at the end of the Band tab, and on the card after a round with the giant (gate.js). */
(() => {
  const LF = globalThis.LF,
    U = LF.ui,
    H = LF.heroes,
    D = LF.text.deeds,
    { $, el, ico, face, short } = U;

  Object.assign(U, {
    /* rep: the report of a fight, and ids: who fought. The most anybody did fills its cell; the others fill as much of theirs as they did of that. What nobody did has no column */
    deeds({ rep, ids }) {
      const fell = Object.fromEntries(rep.fell.map(f => [f.id, f.t])),
        did = (kind, id) => rep[kind][id] || 0,
        most = Object.fromEntries(
          ['dealt', 'healed', 'taken'].map(kind => [kind, Math.max(...ids.map(id => did(kind, id)))]),
        ),
        kinds = Object.keys(most).filter(kind => most[kind] >= 1),
        some = rep.fell.length > 0,
        cell = (kind, id) => {
          const n = did(kind, id),
            part = Math.round((n / most[kind]) * 100);
          return n >= 1
            ? `<td class="${kind}${part === 100 ? ' most' : ''}" style="--part:${part}%">${short(n)}</td>`
            : '<td class="nil">–</td>';
        },
        rows = ids
          .slice()
          .sort((a, b) => did('dealt', b) - did('dealt', a))
          .map(id => {
            const at = fell[id] && LF.fill(D.at, { s: Math.max(1, Math.round(fell[id])) });
            return `<tr><th scope="row"><i style="background-image:url(${face(id)})"></i><span>${H[id].short}</span></th>${kinds.map(kind => cell(kind, id)).join('')}${some ? `<td class="${at ? 'fell' : 'nil'}">${at || '–'}</td>` : ''}</tr>`;
          });
      return `<table class="deeds"><thead><tr><th scope="col"><span class="hush">${D.who}</span></th>${[...kinds, ...(some ? ['fell'] : [])].map(k => `<th scope="col">${D[k]}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
    },
    /* a button in the corner of a card. It puts the table in the place of what the card says, and takes it away again. above: what the table stands before */
    meter(card, last, above, then) {
      const b = el(`<button class="meter" aria-pressed="false" aria-label="${D.show}">${ico('count')}</button>`);
      card.append(b);
      card.classList.remove('counts');
      b.onclick = () => {
        const on = card.classList.toggle('counts');
        b.setAttribute('aria-pressed', on);
        if (on) card.querySelector(above).insertAdjacentHTML('beforebegin', this.deeds(last));
        else card.querySelector('.deeds').remove();
        LF.audio.play('tap');
        then?.(on);
      };
    },
    /* in the Band tab: the fight that is just over. It changes while the tab is open */
    lastFight() {
      const box = $('#panel .last'),
        last = LF.app.fought;
      if (!box || !last || box.shows === last) return;
      box.shows = last;
      box.hidden = false;
      const { rep, n } = last,
        C = LF.cairn(n);
      box.innerHTML = `<h3>${D.last}</h3><p class="dim small">${C.place.name}, ${C.hall.marker} ${U.cairnIn(n)}. ${LF.fill(rep.win ? D.won : D.lost, { s: Math.max(1, Math.round(rep.seconds)) })}</p>${this.deeds(last)}`;
    },
  });
})();
