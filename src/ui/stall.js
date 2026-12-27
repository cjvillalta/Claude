/* stall.js: Kraka's Stall, the only place in the game where real money can be spent. It is reached from the bottom of the Feathers tab and never opens by itself.
   What is on it comes from G.goods (engine/home.js), the prices and the paying from LF.services.shop. In a browser the shop is only for show: nothing is charged. */
(() => {
  const LF = globalThis.LF,
    G = LF.game,
    E = LF.economy,
    H = LF.heroes,
    U = LF.ui,
    W = LF.home.shop,
    P = E.shop,
    { ico, card, colours, stars } = U;
  const TERMS = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';
  const shop = () => LF.services.shop,
    price = (id, usd) => shop().price(id) || `$${usd.toFixed(2)}`,
    date = ms => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'long' });
  const most = E.stars.at[E.stars.at.length - 1],
    count = ['no', 'one', 'two', 'three', 'four'],
    named = id =>
      id === P.ring.id
        ? ['The Ring', P.ring.usd, ' a month']
        : id === P.bundle.id
          ? ['Four heroes at once', P.bundle.usd, '']
          : [H[id.slice(5)].name, P.price[H[id.slice(5)].rank], ''];
  /* somebody who was here already gets the verses, and the spare ones turn into marks */
  const more = got =>
    got
      .filter(r => !r.fresh)
      .map(
        r =>
          ` <b>${H[r.id].short} has ${r.n} of ${most} verses now${r.star ? `, and ${count[r.star]} stars` : ''}${r.marks ? `, and you have ${r.marks} more marks` : ''}.</b>`,
      )
      .join('');
  let busy = false;
  Object.assign(U, {
    /* nothing to show before stage 30, and nothing on a phone whose store isn't connected */
    stallOpen(S) {
      const g = G.goods(S);
      return (shop().real || LF.build.kind === 'browser') && !!(g.heroes.length || g.bundle || g.ring || S.paid.length);
    },
    stallCard: () =>
      `<button class="stall" id="stall"><i></i><span><b>${W.name}</b>Real money, and never needed</span></button>`,
    /* said: what Kraka has to say about what just happened */
    stall(said) {
      const S = LF.app.S,
        g = G.goods(S),
        on = G.ringed(S),
        here = id => (S.heroes[id] ? 1 : 0),
        ring = P.ring,
        rp = price(ring.id, ring.usd),
        test = !shop().real,
        buy = (id, text) => `<button class="btn fire big" data-buy="${id}">${text}</button>`;
      LF.audio.play('tap');
      const d = this
        .sheet(`<button class="close" aria-label="Close">×</button><div class="stand"></div><div class="pad shop"><h2>${W.name}</h2><p class="lead" id="said">${said || W.top}</p>${test ? '<p class="test">A test. These are the real prices, but nothing is charged here.</p>' : ''}
      ${
        g.ring
          ? `<div class="box"><h3>The Ring</h3><p>${W.ring}</p><ul>${W.ringPlain
              .split('. ')
              .map(l => `<li>${l.replace(/\.$/, '')}</li>`)
              .join(
                '',
              )}</ul>${on ? `<p class="lead"><b>You’re wearing it until ${date(S.ring)}.</b></p>` : buy(ring.id, `${rp} a month`)}<p class="dim small">${LF.fill(W.ringSmall, { price: rp, store: shop().store || 'App Store or Google Play' })}</p><p class="links"><a href="${TERMS}" target="_blank" rel="noopener">Terms of use</a><button data-paper>Privacy policy</button><button data-manage>${W.ringManage}</button></p></div>`
          : ''
      }
      ${g.bundle ? `<div class="box"><h3>Four at once</h3><div class="four">${g.bundle.heroes.map(id => `<button data-see="${id}" style="${colours(id)};background-image:url(${card(id)})" aria-label="Look at ${H[id].name}"><b>${H[id].short}</b></button>`).join('')}</div><p>${W.four}</p>${buy(g.bundle.id, price(g.bundle.id, g.bundle.usd))}</div>` : ''}
      ${
        g.heroes.length
          ? `<h3>One at a time</h3><p class="dim">${W.heroes}</p><div class="wares">${[...g.heroes]
              .sort((a, b) => here(a.hero) - here(b.hero))
              .map(q => {
                const h = H[q.hero];
                return `<div style="${colours(q.hero)}"><button class="pic" data-see="${q.hero}" style="background-image:url(${card(q.hero)})" aria-label="Look at ${h.name}">${here(q.hero) ? '<i>With you</i>' : ''}</button><b>${h.name}</b><small>${LF.ranks[h.rank].name}, ${LF.bonds[h.calling].name}</small><button class="btn" data-buy="${q.id}">${price(q.id, q.usd)}</button></div>`;
              })
              .join('')}</div>`
          : S.best >= P.from && !LF.services.sells()
            ? `<p class="dim">${W.plainNoHeroes}</p>`
            : ''
      }
      <p class="never">${ico('feathers')}<span>${W.feathers}</span></p><button class="btn dark big" id="restore">Restore what I’ve bought</button></div>`);
      const say = t => this.stall(t),
        q = s => d.querySelector(s);
      for (const b of d.querySelectorAll('[data-buy]')) b.onclick = () => this.pay(b.dataset.buy, b);
      for (const b of d.querySelectorAll('[data-see]')) b.onclick = () => this.meet(b.dataset.see, g);
      if (g.ring) {
        q('[data-paper]').onclick = () => this.paper('privacy', () => this.stall());
        q('[data-manage]').onclick = () => {
          if (shop().manage) shop().manage();
          else say('In the finished game this opens your subscriptions in the store, and you can stop it there.');
        };
      }
      q('#restore').onclick = async () => {
        if (busy) return;
        busy = true;
        let list = [];
        try {
          list = await shop().owned();
        } catch {}
        busy = false;
        const r = G.restore(S, list);
        LF.app.changed();
        LF.save.store(S);
        if (r.got.length) this.handed(r.got, W.restored);
        else say(r.ring ? W.restored : r.known ? W.restoredAlready : W.restoredNone);
      };
    },
    /* somebody on the stall, seen up close before any money is spent */
    meet(id, g) {
      const S = LF.app.S,
        h = H[id],
        B = LF.bonds,
        q = g.heroes.find(x => x.hero === id),
        n = S.heroes[id]?.n || 0,
        spare = Math.max(0, n + P.verses - most);
      LF.audio.play('tap');
      const d = this.sheet(
        `<button class="close" aria-label="Back">×</button><div class="poster" style="${colours(id)};background-image:url(${card(id)})"><h1>${h.name}<span>${LF.ranks[h.rank].name} ${stars(2, 4)}</span></h1></div><div class="pad"><div class="facts"><span>Oath of ${h.god}</span><span>${ico(h.kin)}${B[h.kin].name}</span><span>${ico(h.calling)}${B[h.calling].name}</span><span>Reach ${h.reach}</span></div><p style="font-size:19px">${h.line}</p><h3>${h.oath.name}</h3><p style="font-size:17px" class="dim">“${h.oath.says}” ${h.oath.does}</p>${n ? `<p style="font-size:17px;margin-top:12px"><b>${h.short} is with you already.</b> This adds three verses to the ${n} ${h.she.toLowerCase()} has${spare ? `, and ${count[spare]} would be spare and turn into marks` : ''}.</p>` : ''}<div class="row" style="margin-top:14px"><button class="btn dark grow" data-back>Back to the stall</button>${q ? `<button class="btn fire grow" data-buy>${price(q.id, q.usd)}</button>` : ''}</div></div>`,
      );
      d.querySelector('.close').onclick = d.querySelector('[data-back]').onclick = () => this.stall();
      const b = d.querySelector('[data-buy]');
      if (b) b.onclick = () => this.pay(q.id, b);
    },
    /* in a browser there is no store, so this stands where the store's own window would open */
    pretend: (id, [name, usd, each]) =>
      new Promise(done => {
        const d = U.sheet(
          `<div class="pad shop"><h2>${name}</h2><p style="font-size:26px;font-weight:800;margin:2px 0 8px">${price(id, usd)}${each}</p><p>Your store opens here in the finished game and asks you to pay. This is a test, so nothing is charged.</p><div class="row"><button class="btn dark grow" data-no>Don’t buy</button><button class="btn grow" data-yes>Buy it for nothing</button></div></div>`,
        );
        d.querySelector('[data-no]').onclick = () => done(null);
        d.querySelector('[data-yes]').onclick = () => done(shop().buy(id));
      }),
    async pay(id, button) {
      const S = LF.app.S;
      if (busy) return;
      button.disabled = true;
      LF.audio.play('tap');
      let r = null;
      if (shop().real) {
        busy = true;
        try {
          r = await shop().buy(id);
        } catch {}
        busy = false;
      } else r = await this.pretend(id, named(id));
      if (!r?.ok) {
        this.stall(W.plainCancelled);
        return;
      }
      const got = G.deliver(S, id, r.till ?? Date.now() + 30 * 24 * G.HOUR) || [];
      LF.save.store(S);
      LF.services.track('bought', { id, test: !!r.test });
      LF.audio.play('win');
      LF.services.haptic('heavy');
      LF.app.changed();
      this.build();
      this.handed(got, W.thanks);
    },
    /* new heroes walk in at the door. If nobody is new, Kraka says at the stall what was handed over */
    handed(got, words) {
      const news = got.filter(r => r.fresh).map(r => r.id);
      if (!news.length) {
        this.stall(words + more(got));
        return;
      }
      this.close();
      LF.app.welcome(news, () => this.kraka(words + more(got)));
    },
  });
})();
