/* sail.js: the river between the fights. After a win the boat waits on the map until the player sends it on to the next stop; from the top line the player can open the whole river and look along it.
   Every hall has a map of its own, painted in six pictures (assets/map). Everything that moves is drawn here, on a canvas of its own between the fight and the controls: the boat, the fires, names, light on the water, clouds.
   All drawing is in map pixels: 1080 wide, 10000 tall, y counted from the top (data/route.js). Names, notes and what is said on board are in data/stops.js.
   Stops are counted from 1 to 50 on every map, and 0 is where the boat comes in. A stage is counted through all the halls: go() and where() turn one into the other. */
(() => {
  const LF = globalThis.LF,
    S = Math.sin,
    clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
    lerp = (a, b, k) => a + (b - a) * k,
    ease = k => (k < 0.5 ? 4 * k * k * k : 1 - (2 - 2 * k) ** 3 / 2),
    smooth = k => k * k * (3 - 2 * k),
    $ = s => document.querySelector(s);
  const MAP = 1080,
    TALL = 10000,
    TILE = 2000,
    END = 11000; // five pictures of one TILE each from the top down, then the water below the first stop, half as tall
  const got = {},
    asked = {},
    src = n => `assets/map/${n}.webp`;
  const load = n =>
    (asked[n] ??= new Promise(ok => {
      const i = new Image();
      i.onload = () => {
        (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok((got[n] = i)));
      };
      i.onerror = () => {
        delete asked[n];
        ok(null);
      };
      i.src = src(n);
    }));
  /* ground and water of a stretch whose picture has not come yet */
  const PLAIN = {
    shore: ['#d9dfeb', '#a3aed2', '#3c7c98'],
    birch: ['#f0d9cc', '#c29cba', '#3c7a94'],
    barrows: ['#d8c8de', '#9283b0', '#41708e'],
    river: ['#a9bcc0', '#64808e', '#3f8490'],
    hall: ['#e2bfae', '#a1727b', '#5a7186'],
    landfast: ['#dfeaf0', '#a9c6e0', '#1d5c80'],
    waves: ['#b9e6dc', '#8fc4c8', '#147468'],
    seafloor: ['#b8ae8c', '#948a6c', '#2c6448'],
    queue: ['#c4ccd0', '#9cb0bc', '#2c5064'],
    keelroof: ['#b4dce8', '#84b0cc', '#145c68'],
    eaves: ['#cdbac6', '#a48cb0', '#34506c'],
    lanterns: ['#bab4a8', '#8c98ac', '#3c5c70'],
    hush: ['#dcdfee', '#b0b8dc', '#506c94'],
    moonroad: ['#b8bcf0', '#8488d0', '#2c489c'],
    brightholt: ['#d0bf94', '#a4966c', '#3c6c48'],
    tollgate: ['#a88c78', '#7c6058', '#2c4448'],
    forges: ['#8c90ac', '#585878', '#28486c'],
    scales: ['#9aa4b4', '#646c84', '#1c4c70'],
    windings: ['#c88c4c', '#945430', '#28564c'],
    silverdeep: ['#d0a048', '#9c6424', '#1f5c4c'],
  };
  /* what stands at every stop, hall by hall: its picture and how wide, what is lit there, what to tap, and whether the mast is up */
  const HALL = {
    fellsend: {
      art: n => (n <= 10 || n > 40 ? 'cairn' : 'cairn2'),
      wide: 88,
      one: 'fire',
      many: 'fires',
      tap: 'a cairn',
      mast: true,
    },
    keelroof: { art: () => 'basket', wide: 96, one: 'fire', many: 'fires', tap: 'a fire basket', mast: true },
    brightholt: { art: () => 'lantern', wide: 84, one: 'lantern', many: 'lanterns', tap: 'a lantern' },
    silverdeep: { art: () => 'ladder', wide: 92, one: 'torch', many: 'torches', tap: 'a ladder' },
  };
  /* the sheet of small things: cells of 240, their foot at 224. And what they float on: cells of 300 by 160, where the middle of a thing stands at 92 */
  const CELL = 240,
    FOOT = 224,
    FLOE = [300, 160, 92];
  /* the icon for what a boss guards, where it has another name */
  const GUARDED = {
    ship: 'boat',
    weapon: 'smithy',
    orders: 'look',
    burn: 'ember',
    lamp: 'hall',
    place: 'board',
    hour: 'sun',
    somebody: 'band',
  };
  const RIDE = 12,
    CHAINS = { silverdeep: [5, 12, 21, 31] }; // how long the ride home takes, and at which stops the ship is let down to the next lake
  const KEEP = [
    'hall',
    'base',
    'moon',
    'from',
    'to',
    'at',
    'lit',
    'fresh',
    'boss',
    'x',
    'y',
    'z',
    'head',
    'boatNow',
    'way',
  ]; // what makes up one picture of the map: kept while a wave carries it off
  const WORDS = 'Grenze, Georgia, serif';

  const Sail = {
    open: false,
    phase: '',
    hall: 'fellsend',
    base: 0,
    moon: false,
    at: 1,
    lit: 0,
    now: 0,
    t: 0,
    wake: 0,
    bits: [],
    x: 540,
    y: 9000,
    z: 0.5,
    then: 0,
    past: null,
    all: null,
    way: '',
    drop: 0, // way: 'home' and 'ashes' are the two trips that don't lead to the next stop
    stay: false,
    pass: null,
    by: null,
    still: [true, true],
    caught: 0,
    pulled: null, // what somebody has just fished out, on its way to the ship
    sums: [], // pass asks about the fire ahead, by is what happens as the ship goes past it, still: whether it lies still before and after this leg. sums: the silver that rises from each fire
    over: [], // what lies over the map at the bottom
    held: null, // stay: the boat waits for the player's word. held: where it waits while they look along the river
    init() {
      for (const r of Object.values(LF.routes)) for (const m of r.marks) m.x = clamp(m.x, m.w / 2, MAP - m.w / 2);
      const cv = (this.cv = $('#river'));
      this.c = cv.getContext('2d');
      this.hands(cv);
      this.light = document.createElement('canvas');
      $('#rivershut').onclick = () => {
        LF.audio.play('tap');
        this.leave();
      };
      $('#riverhere').onclick = () => {
        LF.audio.play('tap');
        this.drift = 0;
        this.look = this.hold(this.spot(this.at).y);
        this.tell('');
      };
      $('#rivergo').onclick = () => {
        LF.audio.play('tap');
        this.skip();
      };
      addEventListener('resize', () => this.open && this.fit());
    },
    get R() {
      return LF.routes[this.hall];
    },
    get H() {
      return HALL[this.hall];
    },
    /* the map and the stop on it that belong to a stage. base: how many stages came before this map */
    where(stage) {
      const C = LF.cairn(stage),
        n = LF.ui.cairnIn(stage);
      return { hall: C.hall.id, base: stage - n, moon: C.again, n };
    },
    go(stage) {
      const { n, ...q } = this.where(stage);
      Object.assign(this, q);
      return n;
    },
    /* how far up this map the player has ever won */
    get won() {
      return clamp(LF.app.S.best - this.base, 0, 50);
    },
    /* the stop the boat is at or on its way to. Past the fires they know, that's the one where they get out */
    get next() {
      return this.looking ? Math.max(1, Math.ceil(this.at)) : clamp((this.until || 0) - this.base, this.to, 50);
    },

    /* ---------- the river as a line ---------- */
    along(s) {
      const P = this.R.path;
      let a = 0,
        b = P.length - 1;
      while (b - a > 1) {
        const m = (a + b) >> 1;
        P[m][2] <= s ? (a = m) : (b = m);
      }
      const p = P[a],
        q = P[b],
        k = clamp((s - p[2]) / (q[2] - p[2] || 1), 0, 1);
      return { x: lerp(p[0], q[0], k), y: lerp(p[1], q[1], k) };
    },
    /* where the boat is at stop n, also between two stops */
    spot(n) {
      const stop = i => (i < 1 ? this.R.home : this.R.stops[Math.min(i, 50) - 1]),
        a = stop(Math.floor(n)),
        b = stop(Math.ceil(n)),
        s = lerp(a[2], b[2], n % 1);
      return { s, ...this.along(s) };
    },
    /* the other way round: which stop a point of the line belongs to, and how far past it */
    stopAt(s) {
      const at = i => (i < 1 ? this.R.home[2] : this.R.stops[i - 1][2]);
      let n = 50;
      while (n > 0 && at(n) > s) n--;
      return n > 49 ? 50 : n + clamp((s - at(n)) / (at(n + 1) - at(n)), 0, 1);
    },
    bank(y) {
      const Q = this.R.water;
      let a = 0,
        b = Q.length - 1;
      while (b - a > 1) {
        const m = (a + b) >> 1;
        Q[m][0] >= y ? (a = m) : (b = m);
      }
      const p = Q[a],
        q = Q[b],
        k = clamp((p[0] - y) / (p[0] - q[0] || 1), 0, 1);
      return [lerp(p[1], q[1], k), lerp(p[2], q[2], k)];
    },
    middle(y) {
      const [l, r] = this.bank(y);
      return (Math.max(0, l) + Math.min(MAP, r)) / 2;
    },
    /* a landmark that is coming into view pulls the camera over until all of it shows */
    pull(x, y) {
      const half = this.w / 2 / this.z;
      for (const m of this.R.marks) {
        const k = smooth(clamp(2.2 - Math.abs(m.y - m.h / 2 - y + 170) / 300, 0, 1));
        if (k) x += k * (m.x > MAP / 2 ? Math.max(0, m.x + m.w / 2 - x - half) : Math.min(0, m.x - m.w / 2 - x + half));
      }
      return x;
    },

    /* ---------- art ---------- */
    boat() {
      const q = LF.app.S;
      return q.best >= LF.economy.ship || q.runs ? 'ship' : 'rowboat';
    },
    /* the pictures for the crossing after a stage. Asked for early, so the boat is ready the moment the fight is won. After a hall's last boss the next map is needed too */
    needs(stage) {
      const { hall, base, n } = this.where(stage),
        R = LF.routes[hall],
        y = R.stops[n - 1][1],
        a = clamp(Math.floor((y - 1100) / TILE), 0, 5),
        b = clamp(Math.floor((y + 700) / TILE), 0, 5),
        list = [...R.tiles.slice(a, b + 1), ...(y < 1300 ? [R.over] : [])];
      if (n === 50) list.push(...LF.routes[this.where(stage + 1).hall].tiles.slice(4));
      return [
        ...list,
        'marks',
        ...(this.boat() === 'ship' || n >= 10 ? ['ship', 'ship-sail'] : []),
        ...(!base && n <= 10 ? ['rowboat'] : []),
      ];
    },
    /* the same for wherever they get out next. The maps of halls that are neither this one nor the next are let go */
    warm(stage, to = stage) {
      const { hall, n } = this.where(stage),
        near = [hall, ...(n > 45 ? [this.where(stage + 50).hall] : []), ...(this.open ? [this.hall] : [])];
      for (const h in LF.routes)
        if (!near.includes(h))
          for (const t of this.pieces(h)) {
            delete got[t];
            delete asked[t];
          }
      const y = LF.routes[hall].stops[n - 1][1];
      for (const m of LF.routes[hall].marks) if (m.y > y - 1300 && m.y - m.h < y + 900) load('landmark-' + m.id);
      if (this.homeward(stage)) for (const t of this.long) load(t);
      if (LF.game.inWater(LF.app.S, hall, Math.max(n, this.where(to).n) + 2).length) ['found', 'floes'].forEach(load);
      return Promise.all([...this.needs(stage), ...this.needs(to)].map(load));
    },
    ready(stage) {
      return this.needs(stage).every(k => got[k]);
    },
    /* a picture of the map's, for the shelf at home. Nothing until it has come */
    pic(n) {
      if (!got[n]) load(n);
      return got[n] || null;
    },

    /* the pictures a hall's map is made of */
    pieces(hall) {
      const R = LF.routes[hall];
      return [...R.tiles, R.over, ...R.marks.map(m => 'landmark-' + m.id)];
    },
    /* everything it takes to show a map from end to end */
    get long() {
      return [...this.pieces(this.hall), 'marks', 'ship', 'ship-sail', 'ship-home'];
    },
    /* somebody is about to start over from this stage: its map is fetched while they think about it */
    early(stage) {
      for (const t of this.pieces(this.where(stage).hall)) load(t);
    },
    /* the first river is won, for the first time */
    homeward(stage) {
      return stage > 48 && stage < 51 && !LF.app.S.runs && !LF.scene.calm;
    },

    /* ---------- sailing on after a win ---------- */
    /* from and to: two stages, one after the other. o.stay: the boat waits for the player's word. done is called as the picture gives way to the next fight.
       o.pass: on ground they know the ship goes past one fire after another. Asked at every one of them, it answers with what happens there, or with nothing when they get out. o.until: the stage where they get out if nothing stops them before */
    trip(stage, next, o = {}) {
      const from = this.go(stage),
        to = from < 50 ? this.where(next).n : from,
        boss = from % 10 === 0,
        way = o.first && from === 50 && this.homeward(stage) && this.long.every(t => got[t]) ? 'home' : '';
      this.show('trip');
      Object.assign(this, {
        from,
        to,
        then: from < 50 ? 0 : next,
        past: null,
        at: from,
        lit: from - 1,
        fresh: 0,
        phase: 'in',
        t: 0,
        done: o.done,
        boss,
        way,
        drop: 0,
        swap: 0,
        say: way ? [] : this.saying(from, o),
        sayIn: 0.15,
        head: null,
        boatNow: stage === LF.economy.ship && o.first && !LF.app.S.runs ? 'rowboat' : this.boat(),
        chains: 0,
        stay: !!o.stay,
        pass: o.pass,
        until: o.until,
        held: null,
      });
      const p = this.spot(from),
        q = this.R.cairns[from - 1];
      this.x = p.x * 0.5 + (q[0] + q[2] * 60) * 0.5;
      this.y = p.y;
      this.z = this.near * 1.12;
      this.bits = [];
      this.tell('');
      LF.audio.play('sail');
      const prize = this.stay && !this.then && this.guards(this.base + to);
      if (prize) this.say.push(['', prize, true]); // only while the ship waits
      const near = t => Math.abs(this.lies(t)[1] - p.y + 200) < 400;
      if (this.stay && this.afloat.some(near))
        LF.app.once('afloat', () => (this.say = [['kraka', LF.home.shelf.hint]])); // the first time, Kraka says what to do
    },
    /* off to the next stop. What hasn't been said on board yet is said on the way */
    cast() {
      const long = this.from ? (this.boss ? 3.4 : 1.9) : 3,
        words = (this.say = this.say.filter(q => !q[2])).reduce((n, q) => n + this.sayFor(q), 0);
      this.leg(true);
      if (!this.by) this.length = (words ? clamp(words + 0.3, long, this.boss ? 6 : 4) : long) + this.chains;
      if (this.stay) LF.audio.play('sail');
      this.stay = false;
      this.phase = 'sail';
      this.t = 0;
      if (LF.scene.calm) this.at = this.to;
    },
    /* the way to the next stop, and whether the ship stops there. Where it is let down on chains it lies still for that */
    leg(still) {
      const drops = n => !LF.scene.calm && !!CHAINS[this.hall]?.includes(n),
        P = LF.economy.timing.pass;
      this.by = this.pass?.();
      if (!this.by) this.until = 0;
      this.chains = drops(this.to) ? 1.5 : 0;
      this.drop = 0;
      const [a, b] = (this.still = [still || !!this.chains, !this.by || !!this.chains || drops(this.to + 1)]);
      this.length = (a && b ? 1.9 : a || b ? P * 2 : P) + this.chains;
    },
    /* past a fire they know. It catches as they go by, and pays what a fight there pays */
    goBy() {
      const q = this.R.cairns[this.to - 1],
        over = this.t - this.length;
      this.sums.push({ x: q[0], y: q[1] - 92, t: 0, text: this.by() });
      this.lit = this.fresh = this.from = this.to++;
      this.caught = this.now;
      this.boss = false;
      if (this.from === 4) this.tell(''); // the name of the hall, if they've just come in
      this.burst(q);
      LF.audio.play('feed', clamp((q[0] - this.x) / 540, -0.7, 0.7), 0.5);
      this.leg(this.still[1]);
      this.t = Math.max(0, over);
    },
    /* the same without the way in between: all the fires they'd pass, at once */
    dash() {
      if (this.phase !== 'sail') this.by = this.pass?.();
      for (; this.by; this.by = this.pass()) {
        this.by();
        this.from = this.to++;
      }
      this.boss &&= this.from % 10 === 0;
      this.pass = null;
    },
    /* the button that gives the boat its word, and says where to */
    /* what the next boss keeps from them, as long as he hasn't fallen */
    guards(n) {
      const list = LF.game.guarded(LF.app.S, n);
      if (!list.length) return '';
      const T = LF.text.guards,
        ico = LF.ui.ico,
        boss = LF.cairn(n).place.boss,
        [who] = LF.foes[boss].name.split(/, | the /);
      return `<span class="boss"><canvas width="100" height="100" data-face="${boss}"></canvas><span class="guards"><b>${LF.fill(/ and /.test(who) ? T.many : T.one, { who })}</b>${list
        .map(([k, v]) => {
          const p = k === 'named' && LF.pieces[v];
          return `<u>${ico(p ? p.kind : GUARDED[k] || k)}${p ? p.name : v ? T[k][v] || v : T[k]}</u>`;
        })
        .join('')}</span></span>`;
    },
    offer() {
      const on = this.stay && this.open && !this.looking && this.phase !== 'home',
        b = $('#rivergo'),
        n = this.to,
        key = on ? [this.hall, n, this.then].join() : '';
      if (b.dataset.to === key) return;
      b.dataset.to = key;
      b.hidden = !on;
      $('#sail').classList.toggle('waits', on);
      if (!on) {
        this.cover();
        return;
      }
      const boss = !this.then && n % 10 === 0 && LF.foes[LF.cairn(this.base + n).place.boss].name;
      b.innerHTML = `<span>Sail to <b>${this.then ? LF.cairn(this.then).hall.name : LF.stops[this.hall][n].name}</b></span>${boss ? `<small>${boss} ${/ and /.test(boss) ? 'are' : 'is'} waiting</small>` : ''}`;
      this.cover();
    },
    /* what lies over the map at the bottom: the button and what somebody says. No name is written half under them */
    cover() {
      const n = $('#rivernote');
      this.over = [
        [$('#rivergo'), 0, 0],
        [n.firstElementChild, n.offsetLeft, n.offsetTop],
      ]
        .filter(([q]) => q?.offsetWidth)
        .map(([q, x, y]) => ({ x: x + q.offsetLeft + q.offsetWidth / 2, w: q.offsetWidth, y: y + q.offsetTop }));
    },
    /* a hall's last fire is lit: a wave goes over the whole map and leaves the next one behind it, with nothing lit yet */
    turn() {
      this.past = Object.fromEntries(KEEP.map(k => [k, this[k]]));
      this.go(this.then);
      const p = this.spot(0),
        q = this.R.cairns[0];
      Object.assign(this, {
        then: 0,
        phase: 'turn',
        t: 0,
        from: 0,
        to: 1,
        at: 0,
        lit: 0,
        fresh: 0,
        boss: false,
        way: '',
        drop: 0,
        chains: 0,
        head: null,
        x: p.x * 0.5 + (q[0] + q[2] * 60) * 0.5,
        y: p.y,
        z: this.near * 1.12,
      });
      LF.audio.play('sail');
      const { name, note } = LF.stops[this.hall][0];
      this.tell(this.moon ? '' : `<span><b>${name}</b><i>${note}</i></span>`);
    },
    /* starting over: the fires go out one after another, from the far end down to where the boat sets out from. was: the last stage that was won. False when it can't be shown */
    ashes(was, done) {
      const n = this.go(LF.app.S.stage),
        high = clamp(was - this.base, 0, 50);
      if (LF.scene.calm || high < n || !got.marks || !got[this.boat()]) return false;
      for (const t of this.long) load(t);
      const q = this.R.cairns[high - 1];
      this.show('trip');
      Object.assign(this, {
        from: n,
        to: n,
        then: 0,
        past: null,
        at: n,
        lit: high,
        fresh: 0,
        phase: 'in',
        t: 0,
        wait: 2.5,
        done,
        boss: false,
        way: 'ashes',
        drop: 0,
        chains: 0,
        swap: 0,
        stay: false,
        held: null,
        say: [],
        high,
        length: clamp((high - n + 1) * 0.09, 1.4, 4.2),
        head: null,
        boatNow: this.boat(),
        x: this.middle(q[1]),
        y: q[1],
        z: this.near,
        bits: [],
      });
      this.tell(
        this.base
          ? ''
          : `<span>${LF.river.words.rekindle.replace(n === 1 && high === 50 ? '' : ', all fifty,', '')}</span>`,
      );
      return true;
    },
    sayFor: q => 0.7 + q[1].length * 0.032,
    /* two or three lines between people who are on board. Lines marked once are said on one crossing only; the others now and then, all of them before any comes round again */
    saying(n, o) {
      const q = LF.app.S,
        talk = LF.river.talk[this.hall];
      if (LF.scene.calm || this.moon || q.runs) return [];
      const T = q.told,
        on = id => id === 'all' || q.heroes[id],
        fits = t => n >= t.from && n <= t.to && t.needs.every(on) && !T['sail.' + t.id];
      const own = o.first && talk.find(t => t.once && n < 50 && fits(t));
      if (own) {
        T['sail.' + own.id] = 1;
        return own.say.slice();
      }
      if ((q.sailed = (q.sailed || 0) + 1) % 3) return [];
      const free = talk.filter(t => !t.once && n >= t.from && n <= t.to && t.needs.every(on));
      if (!free.length) return [];
      let left = free.filter(fits);
      if (!left.length) {
        for (const t of free) delete T['sail.' + t.id];
        left = free;
      }
      const t = left[Math.floor(Math.random() * left.length)];
      T['sail.' + t.id] = 1;
      return t.say.slice();
    },
    /* the whole river, to look along. The fight goes on underneath */
    browse() {
      if (this.phase === 'look') return;
      const held =
        this.stay && this.open && Object.fromEntries(KEEP.concat('done', 'then', 'chains').map(k => [k, this[k]]));
      if (this.open && !held) {
        const f = this.done;
        this.stop();
        f?.();
      }
      LF.audio.play('tap');
      const n = held ? held.from : this.go(LF.app.S.stage),
        p = this.spot(n),
        H = this.H;
      for (const t of [...this.pieces(this.hall), 'marks', this.boat(), 'ship-sail', 'found', 'floes']) load(t);
      this.show('look');
      Object.assign(this, {
        at: n,
        phase: 'look',
        t: 0,
        fresh: 0,
        head: null,
        drift: 0,
        finger: null,
        boss: false,
        way: '',
        drop: 0,
        past: null,
        then: 0,
        held,
        boatNow: this.boat(),
        look: p.y,
        x: this.middle(p.y),
        y: p.y,
        z: this.near,
        bits: [],
      });
      this.look = this.y = this.hold(p.y);
      this.lit = clamp(LF.app.S.runBest - this.base, 0, 50);
      this.count();
      this.tell(
        `<span>Tap ${H.tap} to read what Kraka wrote about it${LF.game.inWater(LF.app.S, this.hall, this.won).length ? ', and whatever floats to fish it out' : ''}.</span>`,
      );
    },
    /* the top line: how many fires burn on this river, and how much has been fished out of it */
    count() {
      const H = this.H,
        n = LF.game.foundIn(LF.app.S, this.hall),
        all = LF.game.finds(this.hall).length;
      $('#rivertop span').textContent =
        (this.lit === 1 ? `One ${H.one} lit` : `${this.lit} ${H.many} lit`) +
        (n || LF.game.inWater(LF.app.S, this.hall, this.won).length ? `, ${n} of ${all} found` : '');
    },
    show(how) {
      this.open = !!how;
      this.looking = how === 'look';
      this.pass = this.by = null;
      this.sums = [];
      this.pulled = null;
      if (how !== 'whole') this.all = null;
      const el = $('#sail');
      el.hidden = !how;
      el.className = how || '';
      $('#app').classList.toggle('sailing', how === 'trip');
      if (how) this.fit();
      else {
        this.phase = '';
        this.wait = 0;
        this.tell('');
        LF.app.offMap();
      }
    },
    leave() {
      if (this.phase !== 'look') return;
      if (this.held) {
        // the boat still waits where it was
        this.show('trip');
        this.tell('');
        Object.assign(this, this.held, { phase: 'wait', t: 0, stay: true, held: null, say: [], bits: [] });
        return;
      }
      this.phase = 'out';
      this.t = 0;
      this.done = null;
    },
    /* a tap sends the boat off, and after that it hurries it along: first to the landing, then into the fight */
    skip() {
      this.wait = 0;
      if (this.phase === 'out') return;
      if (this.stay && this.phase !== 'home') {
        this.lit = this.from;
        if (this.swap) this.boatNow = this.boat();
        this.swap = 0;
        if (this.way === 'home') this.ride();
        else if (this.then) this.turn();
        else if (this.phase === 'turn') {
          this.past = null;
          this.phase = 'wait';
          this.t = 0;
        } else this.cast();
        return;
      }
      if (this.phase === 'land') {
        this.t = 9;
        return;
      }
      if (this.phase === 'home') {
        this.turn();
        return;
      }
      if (this.way === 'home') {
        this.lit = this.from;
        this.ride();
        return;
      }
      if (this.then) this.turn();
      this.past = null;
      this.drop = 0;
      this.dash();
      this.lit = this.way === 'ashes' ? this.to - 1 : this.from;
      this.say = [];
      this.tell('');
      this.phase = 'land';
      this.t = 0;
      this.at = this.to;
      this.head = null;
      this.boatNow = this.boat();
    },
    /* the ride home begins: the current takes them past every fire they lit */
    ride() {
      this.phase = 'home';
      this.t = 0;
      this.say = [['ragna', 'Somebody’s left all the lights on.']];
      this.sayIn = 2;
      this.tell('');
      LF.audio.play('sail');
    },
    stop() {
      if (!this.open) return;
      this.done = this.past = this.held = null;
      this.then = 0;
      this.stay = false;
      this.show(null);
    },

    /* ---------- the whole river at once ---------- */
    /* once in every hall the camera pulls back until the fifty lights lie close together, and what they lie along shows through. tale.js leads it, line by line */
    whole(hall) {
      const stage = LF.halls.findIndex(h => h.id === hall) * 50 + LF.river.hidden[hall].at,
        S = LF.app.S;
      this.show('whole');
      this.all = { flare: 0, shown: 0 };
      const n = this.go(stage),
        p = this.spot(n),
        q = this.R.cairns[n - 1];
      for (const t of ['whole-' + hall, ...(this.awake ? ['eye'] : []), ...this.needs(stage)]) load(t);
      Object.assign(this, {
        phase: 'whole',
        t: 0,
        from: n,
        to: n,
        at: n,
        lit: clamp(Math.max(S.runBest - this.base, n - 1), 0, 50),
        fresh: 0,
        boss: false,
        way: '',
        drop: 0,
        past: null,
        then: 0,
        done: null,
        say: [],
        head: null,
        boatNow: this.boat(),
        x: p.x * 0.5 + (q[0] + q[2] * 60) * 0.5,
        y: p.y,
        z: this.near,
        bits: [],
      });
      LF.audio.play('sail');
    },
    /* the wolf's eye is open once the band has stood in front of him */
    get awake() {
      return this.hall === 'fellsend' && LF.app.S.best >= 50;
    },
    /* the ten lights of each place flare up in turn, while their names are read out */
    flare() {
      if (this.all) this.all.flare = this.t;
    },
    reveal() {
      if (this.all && !this.all.shown) {
        this.all.shown = this.t;
        LF.audio.play('boss');
      }
    },
    fold() {
      if (this.phase === 'whole') {
        this.phase = 'out';
        this.t = 0;
      }
    },

    /* ---------- the view ---------- */
    fit() {
      const b = this.cv.getBoundingClientRect();
      if (!b.width) return;
      const d = Math.min(2.5, LF.scene.sharp, devicePixelRatio || 1),
        Q = LF.scene;
      this.cv.width = Math.round(b.width * d);
      this.cv.height = Math.round(b.height * d);
      Object.assign(this, { d, w: b.width, h: b.height });
      const look = this.looking;
      this.top = look ? 64 : (Q.hudPx || 44) + 4;
      this.low = b.height - (look ? 150 : (Q.dockPx || 130) - 20);
      const room = Math.max(160, this.low - this.top);
      this.near = Math.max(b.width / MAP, room / (look ? 1560 : 1340));
      this.ay = this.top + room * (look ? 0.55 : 0.64);
      $('#rivergo').dataset.to = ' '; // it is measured again
    },
    /* the picture covers the fight completely, so the fight need not be drawn */
    get covers() {
      return this.open && this.phase !== 'in' && this.phase !== 'out' && !(this.all && this.t < 0.4);
    },
    update(dt) {
      if (!this.open) return;
      this.now += dt;
      this.t += dt;
      if (this.wait > 0) {
        if (this.long.every(t => got[t])) this.wait = 0;
        else {
          this.t = 0;
          if ((this.wait -= dt) <= 0) {
            const f = this.done;
            this.stop();
            f?.();
          }
          return;
        }
      } // the fires don't go out before the whole map is there
      const calm = LF.scene.calm,
        q = LF.scene.dockPx;
      if (q !== this.dockWas) {
        this.dockWas = q;
        this.fit();
      }
      const T = calm
        ? { in: 0.2, fire: 0.3, turn: 0.3, land: 0.5, out: 0.2 }
        : { in: 0.36, fire: this.boss ? 1.4 : 0.42, turn: 0.7, land: this.boss ? 0.9 : 0.34, out: 0.34 };
      let p = this.spot(this.at),
        zoom = this.near;
      if (this.phase === 'in') {
        if (this.t > T.in && this.way === 'ashes') {
          this.phase = 'ashes';
          this.t = 0;
        } else if (this.t > T.in) {
          this.phase = 'fire';
          this.t = 0;
          this.lit = this.fresh = this.from;
          this.caught = this.now;
          this.burst(this.R.cairns[this.from - 1]);
          LF.audio.play('feed');
          if (this.boatNow !== this.boat()) {
            this.swap = 1;
          }
        }
        zoom *= 1.12;
      } else if (this.phase === 'fire') {
        if (this.swap && this.t > T.fire * 0.5) {
          this.swap = 0;
          this.boatNow = this.boat();
          this.burst([p.x, p.y], 1);
          LF.audio.play('win');
        }
        if (this.t > T.fire) {
          if (this.way === 'home') this.ride();
          else if (this.then) this.turn();
          else if (this.stay) {
            this.phase = 'wait';
            this.t = 0;
          } else this.cast();
        }
        zoom *= this.boss ? 0.86 : 1.06;
      } else if (this.phase === 'turn') {
        if (this.t > T.turn) {
          this.past = null;
          if (this.stay) {
            this.phase = 'wait';
            this.t = 0;
          } else this.cast();
        }
      } else if (this.phase === 'home') {
        const k = clamp(this.t / RIDE, 0, 1),
          e = 0.14,
          far = (k < e ? (k * k) / 2 / e : k > 1 - e ? 1 - e - (1 - k) ** 2 / 2 / e : k - e / 2) / (1 - e);
        this.at = this.stopAt(lerp(this.R.stops[49][2], this.R.home[2], far));
        zoom *= 0.84;
        if (this.t > 8) this.tell('');
        if (this.t > RIDE + 0.5) this.turn();
      } else if (this.phase === 'ashes') {
        const left = Math.round(lerp(this.high, this.to - 1, clamp(this.t / this.length, 0, 1)));
        for (; this.lit > left; this.lit--) {
          const q = this.R.cairns[this.lit - 1];
          for (let i = 0; i < 7; i++)
            this.bits.push({
              x: q[0] + (Math.random() - 0.5) * 34,
              y: q[1] - 50 - Math.random() * 30,
              vx: (Math.random() - 0.5) * 40,
              vy: -60 - Math.random() * 70,
              t: 0,
              life: 0.7 + Math.random() * 0.7,
              smoke: true,
            });
          if (this.lit % 2) LF.audio.play('out', clamp((q[0] - this.x) / 540, -0.7, 0.7));
        }
        zoom *= 0.92;
        if (this.t > this.length + 1.6) {
          this.phase = 'land';
          this.t = 0;
          this.tell('');
        }
      } else if (this.phase === 'sail') {
        const go = this.length - this.chains,
          half = go / 2,
          k = calm ? 1 : clamp(this.t / this.length, 0, 1);
        if (this.chains) {
          const t = this.t,
            d = clamp((t - half) / this.chains, 0, 1);
          if (d > 0 && !this.drop) LF.audio.play('chain');
          this.drop = d;
          this.at = lerp(
            this.from,
            this.to,
            t < half
              ? smooth(t / half) / 2
              : t < half + this.chains
                ? 0.5
                : 0.5 + smooth(clamp((t - half - this.chains) / half, 0, 1)) / 2,
          );
          if (d > 0 && d < 1) zoom *= 1 + 0.16 * S(d * Math.PI);
        } else {
          const [a, b] = this.still;
          this.at = lerp(this.from, this.to, a && b ? smooth(k) : a ? k * k : b ? 1 - (1 - k) ** 2 : k);
        }
        if (k >= 1 && this.by) this.goBy();
        else if (k >= 1) {
          this.phase = 'land';
          this.t = 0;
          this.at = this.to;
          LF.audio.play('place');
        }
        if (this.boss || this.by) zoom *= 0.86;
      } else if (this.phase === 'land') {
        if (this.t > T.land) {
          this.phase = 'out';
          this.t = 0;
          const f = this.done;
          this.done = null;
          f?.();
        }
        zoom *= 1 + 0.1 * smooth(clamp(this.t / T.land, 0, 1));
      } else if (this.phase === 'out') {
        if (this.t > T.out) {
          this.show(null);
          return;
        }
        if (!this.looking) zoom *= 1.1;
      } else if (this.phase === 'look' && !this.held) {
        const q = this.where(LF.app.S.stage),
          n = q.n;
        if (q.base !== this.base) {
          this.leave();
          return;
        }
        if (n !== this.at) {
          const was = this.at;
          this.at = Math.abs(n - was) > 3 ? n : was + clamp(n - was, -dt * 0.5, dt * 0.5);
          if (this.at > was) this.lit = Math.max(this.lit, Math.floor(was));
        }
      }
      this.offer();
      if (['fire', 'wait', 'sail', 'home'].includes(this.phase)) {
        if ((this.sayIn -= dt) <= 0 && this.say.length) {
          const q = this.say.shift();
          this.sayIn = this.sayFor(q);
          this.tell(
            `${LF.heroes[q[0]] || q[0] === 'kraka' ? `<img src="${LF.ui.face(q[0])}" alt="">` : ''}<span>${q[1]}</span>`,
          );
        }
      }
      // the camera keeps the boat below the middle, so there is more to see ahead
      if (this.looking) {
        if (!this.finger && this.drift) {
          this.look = this.hold(this.look + this.drift * dt);
          this.drift *= Math.exp(-dt * 3);
          if (Math.abs(this.drift) < 10) this.drift = 0;
        }
        this.y += (this.look - this.y) * Math.min(1, dt * (this.finger || this.drift ? 30 : 7));
        this.x += (this.pull(this.middle(this.y - 120), this.y) - this.x) * Math.min(1, dt * 5);
      } else if (this.way === 'ashes' && (this.phase === 'in' || (this.phase === 'ashes' && this.lit >= this.to))) {
        const q = this.R.cairns[this.lit - 1];
        this.y += (q[1] - 60 - this.y) * Math.min(1, dt * 5);
        this.x += (this.pull(this.middle(q[1]), this.y) - this.x) * Math.min(1, dt * 4);
      } else {
        p = this.spot(this.at);
        const m = Math.min(1, dt * 6),
          n = clamp(Math.ceil(this.at), 1, 50),
          q = this.R.cairns[n - 1],
          aim = this.by ? this.middle(p.y - 160) : q[0] + q[2] * 60, // going past many of them, it doesn't swing from fire to fire
          lid = Math.min(this.h, ...this.over.map(q => q.y)),
          // going home, what's ahead lies below the boat. Otherwise it only has to keep clear of what is written over the map
          down =
            (this.phase === 'home'
              ? smooth(clamp(this.t / 1.8, 0, 1)) * (this.ay - this.top - (this.low - this.top) * 0.3)
              : Math.max(0, this.ay + 36 - lid)) / this.z;
        this.y += (Math.min(p.y + down, this.phase === 'home' ? END - (this.h - this.ay) / this.z : 1e9) - this.y) * m;
        this.x += (this.beside(this.pull(p.x * 0.5 + aim * 0.5, this.y), p.x) - this.x) * m * (this.by ? 0.4 : 0.7);
      }
      zoom = Math.max(zoom, this.w / MAP); // never so far away that the fight shows beside the map
      this.z = Math.max(this.z + (zoom - this.z) * Math.min(1, dt * 3.4), this.w / MAP);
      const half = this.w / 2 / this.z;
      this.x = half * 2 >= MAP ? MAP / 2 : clamp(this.x, half, MAP - half);
      const run = calm
        ? 0
        : this.phase === 'home'
          ? S(clamp(this.t / RIDE, 0, 1) * Math.PI) ** 0.4
          : this.phase === 'sail' && !(this.drop > 0 && this.drop < 1)
            ? this.under(clamp(this.t / this.length, 0, 1)) ** 0.6
            : 0;
      this.wake += (run - this.wake) * Math.min(1, dt * 5);
      for (const b of this.bits) {
        b.t += dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (!b.smoke) b.vy += 90 * dt;
      }
      this.bits = this.bits.filter(b => b.t < b.life);
      if (this.pulled && (this.pulled.t += dt) > 1) this.pulled = null;
      for (const s of this.sums) s.t += dt;
      this.sums = this.sums.filter(s => s.t < 1.3);
    },
    /* how fast the ship goes, k of the way to the next stop: 0 lying still, 1 as fast as it gets */
    under(k) {
      const [a, b] = this.still;
      return a && b ? S(k * Math.PI) : a ? k : b ? 1 - k : 1;
    },
    /* the old wolf walks along the bank for the rest of the first river */
    wolfOn: S => S.best >= 20 && S.stage <= 50,
    /* the camera may go from where the boat came in to the next boss */
    far() {
      return Math.min(50, Math.ceil((this.won + 1) / 10) * 10);
    },
    hold(y) {
      return clamp(
        y,
        Math.max(-360, this.cloudEdge(this.far()) - 170) + this.ay / this.z,
        (this.R.marks.find(m => !m.stop)?.y ?? TALL) + 60 - (this.low - this.ay) / this.z, // at Vaka the map goes on to their own door
      );
    },
    burst(c, big) {
      if (LF.scene.calm) return;
      for (let i = 0; i < (big || this.boss ? 44 : 18); i++) {
        const a = Math.random() * 6.28,
          v = 40 + Math.random() * (big ? 230 : 130);
        this.bits.push({
          x: c[0],
          y: c[1] - 60,
          vx: Math.cos(a) * v,
          vy: S(a) * v * 0.7 - 70,
          t: 0,
          life: 0.5 + Math.random() * 0.6,
        });
      }
    },
    tell(html) {
      const n = $('#rivernote');
      if (n.dataset.was === html) return;
      n.dataset.was = html;
      n.innerHTML = html ? `<div>${html}</div>` : '';
      this.mug = n.querySelector('[data-face]');
      this.cover();
    },

    /* ---------- drawing ---------- */
    draw() {
      if (!this.open || !this.w) return;
      if (this.mug && LF.ui.faceOn(this.mug, this.mug.dataset.face)) this.mug = null; // as soon as his picture has come
      const c = this.c,
        d = this.d,
        W = this.cv.width,
        H = this.cv.height,
        calm = LF.scene.calm;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 1;
      c.clearRect(0, 0, W, H);
      c.save();
      // a wave rises from below and takes the fight with it, and falls away again at the end
      const k =
        this.phase === 'in'
          ? clamp(this.t / (calm ? 0.2 : 0.36), 0, 1)
          : this.phase === 'out'
            ? 1 - clamp(this.t / (calm ? 0.2 : 0.34), 0, 1)
            : this.phase === 'turn'
              ? clamp(this.t / (calm ? 0.3 : 0.7), 0, 1)
              : this.all
                ? clamp(this.t / (calm ? 0.2 : 0.36), 0, 1)
                : 1;
      if (this.past) {
        const now = Object.fromEntries(KEEP.map(q => [q, this[q]]));
        Object.assign(this, this.past);
        this.view(c, d);
        this.past.head = this.head;
        Object.assign(this, now);
        c.setTransform(1, 0, 0, 1, 0, 0);
      }
      if (k < 1) {
        if (calm) c.globalAlpha = k;
        else {
          const y = H * (1 - ease(k) * 1.14),
            wave = off => {
              c.beginPath();
              c.moveTo(0, H);
              for (let i = 0; i <= 22; i++)
                c.lineTo(
                  (W * i) / 22,
                  y + off + S(i * 0.8 + this.t * 15) * H * 0.012 + S(i * 0.37 + 2 - this.t * 6) * H * 0.022,
                );
              c.lineTo(W, H);
              c.closePath();
            };
          wave(-H * 0.012);
          c.fillStyle = '#2b1838';
          c.fill();
          wave(0);
          c.fillStyle = '#eafaff';
          c.fill();
          wave(H * 0.016);
          c.clip();
        }
      }
      if (this.all) this.gather(c, d);
      else this.view(c, d);
      c.restore();
    },
    /* the river gets small and turns to parchment, its lights drift to where they lie in the picture, and then the picture comes up under them */
    gather(c, d) {
      const A = this.all,
        {
          spots,
          eye,
          paper: [over, under],
        } = LF.river.hidden[this.hall],
        im = got['whole-' + this.hall],
        w = this.w,
        h = this.h,
        calm = LF.scene.calm,
        t = calm ? 9 : this.t - 0.3,
        k = Math.min(w / 390, (h - 120) / 700),
        pw = 390 * k,
        ph = 700 * k,
        X = (w - pw) / 2,
        Y = Math.max(0, (h - 136 - ph) / 2),
        base = () => c.setTransform(d, 0, 0, d, 0, 0);
      const paper = (a, x = 0, y = 0, wide = w, high = h) => {
        base();
        const g = c.createRadialGradient(w / 2, h * 0.42, h * 0.1, w / 2, h * 0.42, h * 0.78);
        g.addColorStop(0, '#d8caa6');
        g.addColorStop(0.62, '#beb199');
        g.addColorStop(1, '#8d7f66');
        c.globalAlpha = a;
        c.fillStyle = g;
        c.fillRect(x, y, wide, high);
        c.globalAlpha = 1;
      };
      paper(1);
      const small = lerp(1, 0.4, ease(clamp(t / 1.7, 0, 1))),
        gone = smooth(clamp((t - 0.5) / 1.1, 0, 1));
      this.z = this.near * small;
      if (gone < 1) {
        this.view(c, d);
        const left = w / 2 - this.x * this.z,
          right = left + MAP * this.z,
          end = this.ay - this.y * this.z;
        if (end > 0) paper(1, 0, 0, w, end);
        for (let i = 0; i < 16; i++) {
          const a = 1 - smooth(i / 16),
            o = i * 5;
          if (left + o > -5) paper(a, left + o - 1, 0, 6);
          if (right - o < w + 5) paper(a, right - o - 5, 0, 6);
          if (end + o > -5) paper(a, 0, end + o - 1, w, 6);
        }
        paper(gone);
      }
      base(); // the painting ends in soft edges
      const shown = A.shown ? (calm ? 1 : smooth(clamp((this.t - A.shown) / 2, 0, 1))) : 0,
        b = calm ? 0 : S((this.now * 6.283) / 11); // it breathes: eleven counts, in and out
      if (im && shown) {
        c.globalAlpha = shown;
        const x = X - b * 1.4,
          y = Y - b * 2,
          W = pw + b * 2.8,
          H = ph + b * 4;
        c.fillStyle = `rgb(${under})`;
        c.fillRect(0, y + H - 2, w, h - y - H + 2);
        if (y > 0) {
          c.fillStyle = `rgb(${over})`;
          c.fillRect(0, 0, w, y + 1);
        }
        if (X > 0) {
          c.drawImage(im, 0, 0, 3, im.height, 0, y, x + 1, H);
          c.drawImage(im, im.width - 3, 0, 3, im.height, x + W - 1, y, w - x - W + 1, H);
        }
        const g = c.createLinearGradient(0, y + H - 34, 0, y + H);
        g.addColorStop(0, `rgba(${under},0)`);
        g.addColorStop(1, `rgb(${under})`);
        c.drawImage(im, x, y, W, H);
        c.fillStyle = g;
        c.fillRect(0, y + H - 34, w, 34);
        if (eye && this.awake && got.eye)
          c.drawImage(got.eye, x + (eye[0] * W) / 390, y + (eye[1] * H) / 700, (eye[2] * W) / 390, (eye[3] * H) / 700);
        c.globalAlpha = 1;
      }
      for (let n = 1; n <= 50; n++) {
        const q = this.R.cairns[n - 1],
          on = n <= this.lit,
          g = ease(clamp((t - 0.35 - n * 0.017) / 1.5, 0, 1)),
          x0 = w / 2 + (q[0] - this.x) * this.z,
          y0 = clamp(this.ay + (q[1] - 30 - this.y) * this.z, -90, h + 90),
          x = lerp(x0, X + spots[n][0] * k, g),
          y = lerp(y0, Y + spots[n][1] * k, g) - S(g * Math.PI) * 30 * ((n % 3) - 1);
        const f = A.flare ? S(clamp((this.t - A.flare - Math.floor((n - 1) / 10) * 0.6) / 0.8, 0, 1) * Math.PI) : 0,
          r =
            (on ? 10 : 5) *
            lerp(1.9, 1, g) *
            (1 + f * 1.3) *
            (1 + (calm ? 0 : 0.1 * S(this.now * 6 + n * 1.7))) *
            lerp(1, 0.8, shown);
        c.globalAlpha = clamp(t * 3, 0, 1) * (on ? lerp(1, 0.75, shown) : lerp(0.8, 0, shown));
        if (c.globalAlpha > 0.01) c.drawImage(this.spark(on), x - r, y - r, r * 2, r * 2);
      }
      c.globalAlpha = 1;
    },
    /* one light seen from far off: burning, or not lit yet */
    spark(on) {
      return ((this.sparks ??= {})[on] ??= (() => {
        const v = document.createElement('canvas');
        v.width = v.height = 64;
        const x = v.getContext('2d'),
          g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
        for (const [a, col] of on
          ? [
              [0, '#fffdf2'],
              [0.2, '#fff3cc'],
              [0.32, 'rgba(255,190,92,.95)'],
              [0.55, 'rgba(238,132,46,.5)'],
              [1, 'rgba(226,104,30,0)'],
            ]
          : [
              [0, '#6b6470'],
              [0.5, '#6b6470'],
              [0.62, 'rgba(107,100,112,0)'],
              [1, 'rgba(107,100,112,0)'],
            ])
          g.addColorStop(a, col);
        x.fillStyle = g;
        x.fillRect(0, 0, 64, 64);
        return v;
      })());
    },
    /* the map as the camera sees it */
    view(c, d) {
      const z = this.z,
        R = this.R,
        top = this.y - this.ay / z,
        bot = this.y + (this.h - this.ay) / z,
        left = this.x - this.w / 2 / z;
      c.setTransform(d * z, 0, 0, d * z, -left * d * z, -top * d * z);
      c.imageSmoothingQuality = 'high';
      this.up = top;
      this.down = bot;
      this.px = 1 / z; // px: one css pixel
      if (top < 0) {
        c.fillStyle = got[R.tiles[0]] ? '#1b1026' : PLAIN[R.tiles[0]][1];
        c.fillRect(0, top, MAP, 4 - top);
        if (got[R.over]) c.drawImage(got[R.over], 0, -1000, MAP, 1001.5);
      }
      for (let i = 0; i < 6; i++) {
        const y = i * TILE,
          tall = i < 5 ? TILE : END - TALL;
        if (y > bot || y + tall < top) continue;
        const im = got[R.tiles[i]];
        if (im) c.drawImage(im, 0, y, MAP, tall + 1.5);
        else this.plain(c, i, top, bot);
      }
      if (bot > END) {
        c.fillStyle = '#1b1430';
        c.fillRect(0, END, MAP, bot - END + 2);
      }
      this.water(c, top, bot);
      if (this.way !== 'home') this.course(c);
      this.landmarks(c, top, bot);
      const list = [],
        me = this.spot(this.at);
      for (let n = 1; n <= 50; n++) {
        const p = this.R.cairns[n - 1];
        if (p[1] > top - 60 && p[1] < bot + 170) list.push([p[1], () => this.cairn(c, n, p)]);
      }
      this.foam(c, me);
      list.push([me.y + 40, () => this.vessel(c, me)]);
      if (!this.base && LF.app.S.best >= 20) list.push([this.wolfAt()[1], () => this.wolf(c)]);
      if (!this.all)
        for (const t of this.afloat) {
          const p = this.lies(t);
          if (p[1] > top - 60 && p[1] < bot + 140) list.push([p[1], () => this.thing(c, t, p)]);
        }
      list.sort((a, b) => a[0] - b[0]);
      for (const l of list) l[1]();
      if (this.pulled) this.lift(c, me);
      this.fly(c);
      this.paid(c);
      const named =
        this.all || this.way === 'ashes' ? 0 : this.way === 'home' ? clamp(1 - (50 - this.at) * 3, 0, 1) : 1;
      if (named) {
        c.globalAlpha = named;
        this.names(c, top, bot);
        c.globalAlpha = 1;
      }
      this.clouds(c, top);
      if (this.drop > 0 && this.drop < 1) this.shaft(c, me);
      if (this.dawn) this.sunrise(c, top, bot);
      if (!this.all) this.edges(c, d);
    },
    /* they settled the first hall: on the way home the first daylight in nine years is on the water. 0 to 1. Later the Wolf's Hour brings some of it back every day */
    get dawn() {
      return this.way === 'home' && LF.app.S.choices.fellsend === 'settle'
        ? smooth(clamp((49 - this.at) / 14, 0, 1))
        : smooth(LF.scene.day) * 0.7;
    },
    sunrise(c, top, bot) {
      const k = this.dawn,
        g = c.createLinearGradient(0, top, 0, bot);
      g.addColorStop(0, `rgba(255,238,206,${0.5 * k})`);
      g.addColorStop(1, `rgba(255,196,104,${0.85 * k})`);
      c.save();
      c.globalCompositeOperation = 'soft-light';
      c.fillStyle = g;
      c.fillRect(0, top, MAP, bot - top);
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = `rgba(255,190,90,${0.09 * k})`;
      c.fillRect(0, top, MAP, bot - top);
      c.restore();
    },
    /* down to the next lake on chains: the map gives way to a shaft in the rock, its ledges slide up past the ship, and the lake below comes nearer */
    shaft(c, p) {
      const k = this.drop,
        a = smooth(clamp(Math.min(k / 0.16, (1 - k) / 0.16), 0, 1)),
        top = this.up - 4,
        bot = this.down + 4,
        rnd = LF.road.rnd,
        y0 = p.y + 20,
        deep = ease(k) * 6;
      const wide = d => 330 / Math.max(0.16, d - deep + 0.9); // how far the wall is from the ship at a depth. The ship itself goes from 0 to 6
      const at = (d, j) => {
        const w = ((j % 22) / 22) * 6.283,
          q = wide(d) * (0.92 + 0.2 * rnd(d * 2, 40 + (j % 22)));
        return [p.x + Math.cos(w) * q, y0 + S(w) * q * 0.86];
      };
      const ring = d => {
        c.beginPath();
        for (let j = 0; j < 22; j++) c[j ? 'lineTo' : 'moveTo'](...at(d, j));
        c.closePath();
      };
      c.save();
      c.globalAlpha *= a;
      c.fillStyle = '#5b4346';
      c.fillRect(0, top, MAP, bot - top);
      c.lineJoin = 'round';
      for (let d = Math.max(0, Math.floor(deep * 2) / 2 - 0.5); d < 7; d += 0.5) {
        const dark = clamp((d - deep + 0.4) / 5, 0, 1),
          near = 1 - dark;
        if (wide(d + 0.5) > 1500) continue;
        for (let j = 0; j < 22; j++) {
          const A = at(d, j),
            B = at(d, j + 1),
            C = at(d + 0.5, j + 1),
            D = at(d + 0.5, j),
            w = ((j + 0.5) / 22) * 6.283,
            l = 0.74 + 0.24 * Math.cos(w - 0.7) + 0.16 * (rnd(d * 2, 70 + j) - 0.5);
          c.fillStyle =
            c.strokeStyle = `rgb(${lerp(150, 26, dark) * l},${lerp(112, 22, dark) * l},${lerp(104, 40, dark) * l})`;
          c.lineWidth = 1.5;
          c.beginPath();
          c.moveTo(...A);
          c.lineTo(...B);
          c.lineTo(...C);
          c.lineTo(...D);
          c.closePath();
          c.fill();
          c.stroke();
        }
        ring(d);
        c.strokeStyle = `rgba(24,14,30,${0.5 * near})`;
        c.lineWidth = 3 + wide(d) * 0.03;
        c.stroke();
        c.strokeStyle = `rgba(255,220,186,${(d % 1 ? 0.16 : 0.5) * near})`;
        c.lineWidth = 1 + wide(d) * 0.011;
        c.stroke();
        if (d % 1)
          for (const o of [0, 11]) {
            const [x, y] = at(d, Math.floor(rnd(d, 5) * 11) + o),
              q = wide(d) * 0.3,
              g = c.createRadialGradient(x, y, 0, x, y, q * 1.6);
            g.addColorStop(0, `rgba(255,178,84,${0.6 * near})`);
            g.addColorStop(1, 'rgba(255,150,70,0)');
            c.fillStyle = g;
            c.fillRect(x - q * 1.6, y - q * 1.6, q * 3.2, q * 3.2);
            LF.place.flame(c, x, y, q * 0.55, this.now, d + o);
          }
      }
      const lake = wide(6.6);
      ring(6.6);
      const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, lake);
      g.addColorStop(0, '#37848a');
      g.addColorStop(1, '#143c46');
      c.fillStyle = g;
      c.fill();
      c.strokeStyle = 'rgba(206,240,240,.45)';
      c.lineWidth = 1 + lake * 0.012;
      c.stroke();
      for (const q of [0.4, 0.7]) {
        c.beginPath();
        c.ellipse(p.x, y0, lake * (q + 0.04 * S(this.now * 3)), lake * q * 0.8, 0, 0.4, 2.5);
        c.stroke();
      }
      c.globalAlpha /= a || 1;
      this.vessel(c, p);
      c.globalAlpha *= a;
      // four chains, two at the bow and two at the stern, up to where the light is
      const h = this.head / 57.3,
        bx = S(h) * 66,
        by = -Math.cos(h) * 47,
        nx = Math.cos(h) * 27,
        ny = S(h) * 19;
      for (const [e, o] of [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ]) {
        const x = p.x + bx * e + nx * o,
          y = p.y - 10 + by * e + ny * o,
          X = p.x + (x - p.x) * 2.2,
          n = Math.ceil((y - top) / 15);
        for (let i = 0; i <= n; i++) {
          const t = i / n,
            u = lerp(x, X, t),
            v = lerp(y, top, t),
            z = 1 + t * 0.5;
          for (const [col, w] of [
            ['#17121f', 6],
            ['#c3bccd', 2.6],
          ]) {
            c.strokeStyle = col;
            c.lineWidth = w * z;
            c.beginPath();
            if (i % 2) {
              c.moveTo(u, v - 6 * z);
              c.lineTo(u, v + 6 * z);
            } else c.ellipse(u, v, 4.2 * z, 8 * z, 0, 0, 7);
            c.stroke();
          }
        }
      }
      c.restore();
    },
    /* plain ground and river, for a stretch whose picture has not come yet */
    plain(c, i, top, bot) {
      const [a, b, deep] = PLAIN[this.R.tiles[Math.min(i, 4)]],
        y0 = i * TILE,
        g = c.createLinearGradient(0, 0, MAP, 0);
      g.addColorStop(0, a);
      g.addColorStop(1, b);
      c.save();
      c.beginPath();
      c.rect(0, y0, MAP, TILE + 1);
      c.clip();
      c.fillStyle = g;
      c.fillRect(0, y0, MAP, TILE + 1);
      const w = this.R.water.filter(q => q[0] >= Math.max(y0, top) - 90 && q[0] <= Math.min(y0 + TILE, bot) + 90),
        band = off => {
          c.beginPath();
          w.forEach((q, k) => c[k ? 'lineTo' : 'moveTo'](q[1] - off, q[0]));
          for (let k = w.length - 1; k >= 0; k--) c.lineTo(w[k][2] + off, w[k][0]);
          c.fill();
        };
      if (w.length > 1) {
        c.fillStyle = 'rgba(255,255,255,.55)';
        band(26);
        c.fillStyle = '#fff';
        band(9);
        c.fillStyle = deep;
        band(0);
      }
      const rnd = LF.road.rnd;
      for (let n = Math.floor(Math.max(y0, top) / 90) - 1; n * 90 < Math.min(y0 + TILE, bot) + 90; n++)
        for (const side of [0, 1]) {
          const p = rnd(n, 30 + side),
            y = n * 90 + p * 60,
            [l, r] = this.bank(y),
            x = side ? r + 110 + rnd(n, 34) * 260 : l - 110 - rnd(n, 33) * 260,
            s = 26 + p * 34;
          if (x < -40 || x > MAP + 40) continue;
          c.fillStyle = 'rgba(60,34,84,.2)';
          c.beginPath();
          c.ellipse(x + 8, y + 3, s * 1.25, s * 0.34, 0, 0, 7);
          c.fill();
          c.fillStyle = 'rgba(255,255,255,.5)';
          c.beginPath();
          c.ellipse(x, y, s, s * 0.52, 0, Math.PI, 0);
          c.fill();
        }
      c.restore();
    },
    /* light moving on the water */
    water(c, top, bot) {
      if (LF.scene.calm) return;
      const rnd = LF.road.rnd;
      c.lineCap = 'round';
      for (const [col, key, wide] of [
        ['rgba(236,251,255,.6)', 500, 3.6],
        ['rgba(255,226,190,.36)', 540, 3],
        ...(this.dawn ? [560, 580].map(q => [`rgba(255,214,112,${0.9 * this.dawn})`, q, 4.4]) : []),
      ]) {
        c.strokeStyle = col;
        c.lineWidth = wide;
        c.beginPath();
        for (let n = Math.floor(top / 64) - 1; n * 64 < bot; n++)
          for (let i = 0; i < 2; i++) {
            const p = rnd(n, key + i),
              a = S(this.now * (0.8 + p) + p * 40);
            if (a < 0.2) continue;
            const y = n * 64 + ((p * 64 + this.now * 12) % 64);
            if (y < 400) continue;
            const [l, r] = this.bank(y),
              L = Math.max(l, 0) + 34,
              Q = Math.min(r, MAP) - 34;
            if (Q - L < 40) continue;
            const x = lerp(L, Q, rnd(n, key + 20 + i)) + S(this.now * 0.6 + p * 9) * 8,
              w = (10 + p * 22) * a;
            c.moveTo(x - w, y);
            c.quadraticCurveTo(x, y - 6, x + w, y);
          }
        c.stroke();
      }
    },
    /* the way ahead, dotted, as far as the next boss */
    course(c) {
      const next = this.next,
        end = this.R.stops[Math.min(50, Math.ceil(next / 10) * 10) - 1][2];
      c.fillStyle = 'rgba(255,248,226,.85)';
      c.beginPath();
      for (let s = Math.ceil((this.spot(this.at).s + 150) / 36) * 36; s < end; s += 36) {
        const p = this.along(s);
        if (p.y < this.up - 20 || p.y > this.down + 20) continue;
        c.moveTo(p.x + 5.5, p.y);
        c.ellipse(p.x, p.y, 5.5, 4, 0, 0, 7);
      }
      c.fill();
    },
    mark(c, name, x, y, w) {
      const m = got.marks,
        b = LF.mapMarks[name];
      if (!m) return w * 0.7;
      const h = (w * b[3]) / b[2];
      c.drawImage(m, b[0], b[1], b[2], b[3], x - w / 2, y - h, w, h);
      return h;
    },
    cairn(c, n, p) {
      const [x, y] = p,
        H = this.H,
        boss = n % 10 === 0,
        lit = n <= this.lit,
        here = n === this.next,
        w = H.wide * (boss ? 1.45 : 1),
        name = H.art(n),
        b = LF.mapMarks[lit && LF.mapMarks[name + '-lit'] ? name + '-lit' : name],
        up = (w * b[3]) / b[2],
        f =
          b.length > 4
            ? [x + (b[4] / b[2] - 0.5) * w, y + 5 - (1 - b[5] / b[3]) * up]
            : name === 'lantern'
              ? [x + w * 0.19, y + 5 - up * 0.5]
              : [x, y + 8 - up * 0.93];
      if (boss && !lit && got['landmark-' + this.R.marks[n / 10 - 1].id]) {
        if (here) this.arrow(c, x, y - 90);
        return;
      }
      c.fillStyle = 'rgba(44,22,66,.26)';
      c.beginPath();
      c.ellipse(x + 6, y + 1, w * 0.52, w * 0.13, 0, 0, 7);
      c.fill();
      if (lit) this.shine(c, f[0], Math.min(f[1], y - w * 0.5), w * 1.35, 0.5 + 0.05 * S(this.now * 7 + n * 2));
      const h = this.mark(c, lit && LF.mapMarks[name + '-lit'] ? name + '-lit' : name, x, y + 5, w);
      if (lit && name !== 'lantern') {
        const grow = n === this.fresh ? ease(clamp((this.now - this.caught) * 2.6, 0, 1)) : 1;
        LF.place.flame(c, f[0], f[1], w * (name === 'ladder' ? 0.62 : 0.86) * grow, this.now, n);
      }
      if (here && !lit) this.arrow(c, x, y - h);
    },
    /* warm light around a fire */
    shine(c, x, y, r, a) {
      const g = c.createRadialGradient(x, y, 6, x, y, r);
      g.addColorStop(0, `rgba(255,186,84,${a})`);
      g.addColorStop(0.45, `rgba(255,150,70,${a * 0.42})`);
      g.addColorStop(1, 'rgba(255,140,70,0)');
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    },
    arrow(c, x, y) {
      const b = Math.abs(S(this.now * 3.2)) * 13 + 12;
      c.fillStyle = '#ffe7ac';
      c.strokeStyle = '#6d1f2c';
      c.lineWidth = 7;
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(x, y - b);
      c.lineTo(x - 20, y - 30 - b);
      c.lineTo(x + 20, y - 30 - b);
      c.closePath();
      c.stroke();
      c.fill();
    },
    /* how a stop's name is written: longer names stand in two lines, broken where they come out narrowest. wide: in css pixels */
    written(n, here) {
      const key = this.hall + n + here,
        kept = this.words?.get(key);
      if (kept) return kept;
      const size = here ? 18 : n % 10 ? 14 : 16,
        c = this.c,
        words = LF.stops[this.hall][n].name.split(' '),
        whole = words.join(' ');
      c.save();
      c.font = `${here ? 900 : 700} ${size}px ${WORDS}`;
      const wide = lines => Math.max(...lines.map(q => c.measureText(q).width));
      let lines = [whole];
      if (whole.length > 10)
        for (let i = 1; i < words.length; i++) {
          const two = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
          if (wide(two) < wide(lines)) lines = two;
        }
      const out = { lines, size, wide: wide(lines) };
      c.restore();
      if (document.fonts?.status !== 'loading') (this.words ??= new Map()).set(key, out);
      return out;
    },
    /* on which side of its cairn a name stands: on the land, or out over the water where the land is too narrow for it. It is worked out for the camera at rest, so a name never changes sides while the camera moves */
    aside(n, wide) {
      const p = this.R.cairns[n - 1],
        edge = p[0] + p[2] * (n % 10 ? 46 : 70);
      return (wide + 4) / this.near > (p[2] > 0 ? MAP - edge : edge) ? -p[2] : p[2];
    },
    /* the room a stop takes up with its fire: left, top, right, foot. cairn() draws it there */
    room(n) {
      const [x, y] = this.R.cairns[n - 1],
        w = this.H.wide * (n % 10 ? 1 : 1.45),
        name = this.H.art(n),
        b = LF.mapMarks[name],
        up = (w * b[3]) / b[2];
      if (name === 'lantern') return [x - w * 0.3, y + 5 - up, x + w * 0.42, y + 8];
      const high = w * (name === 'ladder' ? 0.62 : 0.86),
        fire = b.length > 4 ? x + (b[4] / b[2] - 0.5) * w : x,
        foot = b.length > 4 ? y + 5 - (1 - b[5] / b[3]) * up : y + 8 - up * 0.93;
      return [
        Math.min(x - w * 0.4, fire - high * 0.25),
        foot - high * 0.9,
        Math.max(x + w * 0.4, fire + high * 0.25),
        y + 8,
      ];
    },
    /* a name keeps clear of its neighbours' fires: how far up (less than 0) or down it goes for that. top and foot: where it would stand */
    clear(n, x, w, top, foot) {
      let by = 0;
      for (const m of [n - 1, n + 1]) {
        if (!this.R.cairns[m - 1]) continue;
        const [x0, y0, x1, y1] = this.room(m),
          up = y0 - foot,
          down = y1 - top;
        if (x + w / 2 > x0 && x - w / 2 < x1 && by > up && by < down) by = -up < down ? up : down;
      }
      return by;
    },
    /* names stand beside their cairn. The next stop's name comes first; the others give way to it, and to each other, and one that finds no room is left out */
    names(c, top, bot) {
      const next = this.next,
        seen = Math.max(next, this.won),
        u = this.px,
        L = this.x - (this.w / 2) * u,
        Q = L + this.w * u,
        shown = this.R.cairns
          .map((p, i) => i + 1)
          .filter(n => {
            const y = this.R.cairns[n - 1][1];
            return n <= seen && y > top - 60 && y < bot + 60;
          }),
        put = [],
        me = this.spot(this.at),
        alpha = c.globalAlpha;
      c.lineJoin = 'round';
      c.textAlign = 'center';
      shown.sort((a, b) => Math.abs(a - next) - Math.abs(b - next));
      for (const n of shown) {
        const p = this.R.cairns[n - 1],
          here = n === next,
          boss = n % 10 === 0,
          q = this.written(n, here),
          size = q.size * u,
          w = q.wide * u,
          tall = (q.lines.length - 1) * size * 0.98,
          side = this.aside(n, q.wide),
          at = p[0] + side * ((boss ? 70 : 46) + w / 2),
          on = clamp(at, L + w / 2 + 7 * u, Q - w / 2 - 7 * u),
          x = here || this.looking ? on : clamp(on, at - 12 * u, at + 12 * u),
          away = n < next ? 1 : -1;
        let y = p[1] - (boss ? 40 : 24) - tall / 2 + size * 0.32,
          push = 0;
        const fire = () => this.clear(n, x, w, y - size * 0.78, y + tall + size * 0.26),
          by = fire();
        if (Math.abs(by) < 112) y += by;
        for (const b of put) {
          const over = Math.min(x + w / 2, b.x1) - Math.max(x - w / 2, b.x0),
            deep = away > 0 ? b.y1 - (y - size * 0.78) : y + tall + size * 0.26 - b.y0,
            apart = away > 0 ? y + tall + size * 0.26 < b.y0 : y - size * 0.78 > b.y1;
          if (over <= 0 || deep <= 0 || apart) continue;
          const k = deep * Math.min(1, over / (5 * u));
          y += away * k;
          push += k;
        }
        let a = here
          ? 1
          : clamp(1 - Math.abs(x - on) / (w * 0.3), 0, 1) *
            clamp(1 - (push - 16 * u) / (10 * u), 0, 1) *
            clamp(2 - Math.abs(fire()) / (7 * u), 0, 1);
        if (side !== p[2]) {
          // out over the water it makes way for the boat
          const dx = Math.abs(x - me.x) - w / 2 - 62,
            dy = Math.abs(y + tall / 2 - me.y + 50) - tall / 2 - 100;
          a *= clamp(Math.max(dx, dy) / (12 * u) + 0.5, 0, 1);
        }
        for (const b of here ? [] : this.over) {
          const dx = Math.abs((x - this.x) * this.z + this.w / 2 - b.x) - (q.wide + b.w) / 2,
            dy = b.y - this.ay - (y + tall + size * 0.26 - this.y) * this.z;
          a *= clamp(1 + Math.max(dx, dy) / 8, 0, 1);
        }
        if (a <= 0) continue;
        put.push({ x0: x - w / 2, x1: x + w / 2, y0: y - size * 0.78, y1: y + tall + size * 0.26 });
        c.globalAlpha = alpha * a;
        c.font = `${here ? 900 : 700} ${size}px ${WORDS}`;
        c.lineWidth = 4.5 * u;
        c.strokeStyle = 'rgba(42,20,52,.92)';
        c.fillStyle = here ? '#ffe3a0' : n <= this.lit ? '#ffd6a6' : '#fff8ea';
        q.lines.forEach((s, i) => c.strokeText(s, x, y + i * size * 0.98));
        q.lines.forEach((s, i) => c.fillText(s, x, y + i * size * 0.98));
      }
      c.globalAlpha = alpha;
    },
    /* the camera moves over so far that the next stop's name fits beside its cairn, as long as the boat stays in the picture */
    beside(x, boat) {
      const n = this.next,
        p = this.R.cairns[n - 1];
      if (!p || this.way) return x;
      const half = this.w / 2 / this.z,
        { wide } = this.written(n, true),
        side = this.aside(n, wide),
        end = p[0] + side * ((n % 10 ? 46 : 70) + (wide + 10) / this.z),
        to = side > 0 ? Math.max(x, end - half) : Math.min(x, end + half),
        room = Math.max(0, half - 130);
      return clamp(to, boat - room, boat + room);
    },
    /* the big thing at the end of each place. Ogmund's ship is gone once it is ours */
    landmarks(c, top, bot) {
      for (const m of this.R.marks) {
        if (
          m.y < top - 60 ||
          m.y - m.h > bot ||
          (m.id === 'ogmund' && ((this.lit >= 10 && !this.swap) || LF.app.S.runs || this.way === 'home'))
        )
          continue;
        const im = got['landmark-' + m.id];
        if (!im) {
          load('landmark-' + m.id);
          continue;
        }
        const h = (m.w * im.height) / im.width;
        c.drawImage(im, m.x - m.w / 2, m.y - h, m.w, h);
        if (m.id === 'vaka')
          this.shine(
            c,
            m.x + m.w * 0.05,
            m.y - h * 0.32,
            130,
            0.3 + 0.06 * S(this.now * 6.3) + 0.04 * S(this.now * 11),
          ); // the longfire, through the open door
      }
    },

    /* the boat, turned the way the river runs, with a shield on the rail for every hero the player owns */
    vessel(c, p) {
      const ship = this.boatNow === 'ship',
        moving = this.phase === 'sail',
        home = this.phase === 'home' || (this.way === 'home' && this.at < 50),
        turned = this.way === 'home' && ship && got['ship-home'],
        ahead = this.along(p.s + (home ? -40 : 40)),
        back = this.along(p.s + (home ? 40 : -40)),
        want = Math.atan2(ahead.x - back.x, back.y - ahead.y) * 57.3,
        was = this.head ?? want;
      this.head = ((was + (((want - was + 540) % 360) - 180) * 0.1 + 540) % 360) - 180; // it comes round the short way
      const f = clamp(Math.round(Math.abs(this.head) / 20), 0, turned ? 9 : 4),
        front = f > 4,
        i = f % 5,
        D = front ? LF.mapShip.home : LF.mapShip,
        left = this.head < 0,
        bob = LF.scene.calm ? 0 : S(this.now * 1.7) * 3,
        roll = LF.scene.calm ? 0 : S(this.now * 1.25) * 0.018 + (moving ? S(this.now * 3.1) * 0.012 : 0),
        im = got[front ? 'ship-home' : ship ? 'ship' : 'rowboat'];
      if (!im) return;
      const F = ship ? 480 : 300,
        [mx, my] = LF.mapShip[ship ? 'ship' : 'rowboat'].middle,
        z = ship ? 0.66 : 0.82;
      const g = c.createRadialGradient(p.x, p.y, 4, p.x, p.y, 150);
      g.addColorStop(0, 'rgba(16,34,66,.42)');
      g.addColorStop(1, 'rgba(16,34,66,0)');
      c.save();
      c.translate(p.x, p.y);
      c.scale(1, 0.55);
      c.translate(-p.x, -p.y);
      c.fillStyle = g;
      c.fillRect(p.x - 150, p.y - 150, 300, 300);
      c.restore();
      c.save();
      c.translate(p.x, p.y + bob);
      c.rotate(roll);
      c.scale(left ? -z : z, z);
      c.translate(-mx, -my);
      c.drawImage(im, i * F, 0, F, F, 0, 0, F, F);
      this.crew(c, D, ship, i, left, front);
      // going home the current does the work, and the sail comes down
      const sail = home ? clamp(1 - this.t * 1.6, 0, 1) * (this.phase === 'home' ? 1 : 0) : 1;
      if (ship) {
        this.shields(c, D.rail[i], left);
        if (sail && !front && this.H.mast && got['ship-sail']) {
          c.globalAlpha *= sail;
          const b = LF.scene.calm ? 1 : 1 + this.wind() * 0.022;
          c.save();
          c.translate(mx, my - 40);
          c.scale(b, 1);
          c.translate(-mx, -my + 40);
          c.drawImage(got['ship-sail'], i * F, 0, F, F, 0, 0, F, F);
          c.restore();
        }
      }
      c.restore();
    },
    /* from stop 31 the wind fills the sail for eleven counts and lets it hang for eleven */
    wind() {
      return !this.base && this.at >= 31 ? S((this.now / 11) * Math.PI) : S(this.now * 2.1);
    },
    shields(c, rail, left) {
      const own = LF.heroOrder.filter(id => LF.app.S.heroes[id] && !LF.app.unmet(id));
      own.slice(0, 8).forEach((id, n) => {
        const i = [2, 3, 4, 5, 6, 7, 0, 1][n],
          r = rail[left ? i ^ 1 : i];
        if (!r) return;
        const [x, y, w0, h0] = r,
          w = w0 * 1.22,
          h = h0 * 1.22,
          [col, deep] = LF.heroes[id].field,
          ring = (q, k) => {
            c.fillStyle = q;
            c.beginPath();
            c.ellipse(x, y, (w / 2) * k, (h / 2) * k, 0, 0, 7);
            c.fill();
          };
        ring('#2a1430', 1.2);
        ring(deep, 1);
        c.save();
        c.beginPath();
        c.rect(x - w, y - h, w * 2, h);
        c.clip();
        ring(col, 1);
        c.restore();
        ring('#f6d991', 0.34);
      });
    },
    /* the people on board, small, seen from behind like on the board, and from the front on the way home */
    crew(c, D, ship, f, left, front) {
      const q = LF.app.S,
        [a, b] = LF.mapShip.rowboat.seats[f],
        places = ship ? D.seats[f] : [a, [a[0] * 1.9 - b[0] * 0.9, a[1] * 1.9 - b[1] * 0.9]],
        on = Object.keys(q.board),
        row = ship ? ['thyra', 'ragna'] : ['ragna', 'thyra', 'bersi'],
        order = [...row.filter(id => on.includes(id)), ...on.filter(id => !row.includes(id))].slice(0, places.length);
      order
        .map((id, i) => [id, places[i]])
        .sort((a, b) => a[1][1] - b[1][1])
        .forEach(([id, s]) => {
          const im = LF.scene.picture(id),
            d = LF.film[id];
          if (!im || !d?.up) return;
          const n = (front && (d.down?.front1 || d.down?.idle1)) || d.up.idle1,
            k = d.k || 1,
            K = ship ? 0.235 : 0.2,
            cut = 0.74;
          c.save();
          c.translate(s[0], s[1]);
          if (left) c.scale(-1, 1);
          c.scale(K, K);
          c.drawImage(
            im,
            n[0],
            n[1],
            n[2],
            n[3] * cut,
            n[4],
            n[5] + (n[3] / k) * (1 - cut),
            n[2] / k,
            (n[3] / k) * cut,
          );
          c.restore();
        });
    },
    /* the old wolf follows on the bank, one stop behind, after his cairn. Nobody ever sees him move. He won't go past stop 37 */
    wolfAt() {
      const n = clamp(this.next - 1, 20, 37),
        p = this.R.cairns[n - 1],
        [l, r] = this.bank(p[1] - 60);
      return [p[2] > 0 ? l - 74 : r + 74, p[1] - 60, n];
    },
    wolf(c) {
      const [x, y, n] = this.wolfAt(),
        im = LF.scene.picture('wolfgrey'),
        d = LF.film.wolfgrey;
      if (!im || !d || x < 20 || x > MAP - 20) {
        LF.scene.sheet('wolfgrey');
        return;
      }
      if (n !== this.wolfWas) {
        this.wolfWas = n;
        this.wolfSeen = 0;
      }
      this.wolfSeen = Math.min(1, this.wolfSeen + (this.phase === 'land' || this.phase === 'look' ? 0.04 : 0));
      const q = d.down.idle1,
        k = d.k || 1,
        K = 0.3;
      c.save();
      c.globalAlpha *= this.wolfSeen;
      c.translate(x, y);
      c.scale(K, K);
      c.drawImage(im, q[0], q[1], q[2], q[3], q[4], q[5], q[2] / k, q[3] / k);
      c.restore();
    },
    fly(c) {
      for (const b of this.bits) {
        const k = b.t / b.life;
        if (b.smoke) {
          c.globalAlpha = 0.5 * (1 - k);
          c.fillStyle = '#efe8f4';
          c.beginPath();
          c.arc(b.x, b.y, 9 + 20 * k, 0, 7);
          c.fill();
          continue;
        }
        c.globalAlpha = 1 - k;
        c.fillStyle = b.wet ? '#dff6ff' : k < 0.4 ? '#fff0c0' : '#ffae52';
        c.beginPath();
        c.arc(b.x, b.y, 6.5 * (1 - k * 0.6), 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
    },
    /* ---------- small things in the water ----------
       Six in every river (data/finds.js). The bow pushes them aside, and they drift back behind the ship */
    get afloat() {
      return got.found && !this.past ? LF.game.inWater(LF.app.S, this.hall, this.won) : [];
    },
    lies(t) {
      const [x, y] = LF.finds[this.hall][t.id],
        me = this.spot(this.at),
        [l, r] = this.bank(y),
        k = smooth(clamp(1.5 - Math.hypot(me.x - x, (me.y - y) * 0.9) / 120, 0, 1)),
        // always to the bank it lies nearer to, so that it never jumps across the bow
        to = x * 2 < l + r ? Math.max(l + 40, Math.min(x, me.x - 125)) : Math.min(r - 40, Math.max(x, me.x + 125));
      return [lerp(x, to, k), y + 40 * k];
    },
    /* one of them, foot at 0, 0 */
    picture(c, id, s) {
      const all = LF.game.finds(this.hall),
        i = all.findIndex(t => t.id === id),
        row = LF.halls.findIndex(h => h.id === this.hall);
      c.drawImage(got.found, i * CELL, row * CELL, CELL, CELL, -s / 2, (-s * FOOT) / CELL, s, s);
    },
    thing(c, t, [x, y]) {
      const now = this.now + t.stop * 1.7, // no two of them bob in step
        calm = LF.scene.calm,
        s = clamp(48 * this.px, 98, 150),
        bob = calm ? 0 : S(now * 1.9) * s * 0.03,
        g = c.createRadialGradient(x, y - s * 0.3, 4, x, y - s * 0.3, s * 1.15);
      g.addColorStop(0, `rgba(255,236,170,${calm ? 0.5 : 0.42 + 0.14 * S(now * 2.6)})`);
      g.addColorStop(1, 'rgba(255,220,140,0)');
      c.fillStyle = g;
      c.fillRect(x - s * 1.2, y - s * 1.5, s * 2.4, s * 2.4);
      for (const k of calm ? [0.4] : [0, 0.5]) {
        const f = (now * 0.42 + k) % 1,
          r = s * (0.72 + (calm ? 0.16 : f * 0.5));
        c.strokeStyle = `rgba(240,252,255,${0.6 * (calm ? 0.6 : 1 - f)})`;
        c.lineWidth = 3;
        c.beginPath();
        c.ellipse(x, y + s * 0.12, r, r * 0.4, 0, 0, 7);
        c.stroke();
      }
      c.save();
      c.translate(x, y + bob);
      if (!calm) c.rotate(S(now * 1.3) * 0.05);
      if (got.floes) {
        const [w, h, mid] = FLOE,
          k = (s * 1.5) / w;
        c.drawImage(got.floes, this.base % 200 < 100 ? 0 : w, 0, w, h, (-w / 2) * k, -mid * k, w * k, h * k);
      }
      c.fillStyle = 'rgba(24,14,40,.3)';
      c.beginPath();
      c.ellipse(0, 0, s * 0.33, s * 0.075, 0, 0, 7);
      c.fill();
      this.picture(c, t.id, s);
      c.restore();
      const w = (now * 0.5) % 1;
      if (!calm && w < 0.36) this.glint(c, x + s * 0.24, y - s * 0.66 + bob, s * 0.24 * S((w / 0.36) * Math.PI));
    },
    glint(c, x, y, r) {
      c.fillStyle = '#fffbe6';
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4,
          q = i % 2 ? r * 0.2 : r;
        c.lineTo(x + Math.cos(a) * q, y + S(a) * q);
      }
      c.fill();
    },
    /* up out of the water and over to the ship. From far away it only rises, and is gone */
    lift(c, me) {
      const p = this.pulled,
        k = clamp(p.t / 0.85, 0, 1),
        far = Math.hypot(me.x - p.x, me.y - p.y) > 700,
        s = clamp(48 * this.px, 98, 150) * (far ? 1 : lerp(1.25, 0.6, k)),
        e = smooth(k);
      c.save();
      c.globalAlpha = clamp((1 - k) * 4, 0, 1);
      if (LF.scene.calm || far) c.translate(p.x, p.y - 90 * e);
      else c.translate(lerp(p.x, me.x, e), lerp(p.y, me.y - 50, e) - S(k * Math.PI) * 150);
      this.picture(c, p.id, s);
      c.restore();
    },
    /* a finger on one of them fishes it out. Beside it, the tap means the map */
    grab(e) {
      if (!['in', 'fire', 'wait', 'sail', 'land', 'look'].includes(this.phase) || this.way) return false;
      const b = this.cv.getBoundingClientRect();
      for (const t of this.afloat) {
        const [x, y] = this.lies(t),
          X = (x - this.x) * this.z + this.w / 2,
          Y = (y - this.y) * this.z + this.ay - 14;
        if (Math.hypot(X - e.clientX + b.left, Y - e.clientY + b.top) > 36) continue;
        const q = LF.app.fish(this.hall, t.id);
        if (!q) return false;
        this.pulled = { id: t.id, x, y, t: 0 };
        if (!LF.scene.calm)
          for (let i = 0; i < 16; i++)
            this.bits.push({
              x: x + (Math.random() - 0.5) * 60,
              y,
              vx: (Math.random() - 0.5) * 150,
              vy: -70 - Math.random() * 120,
              t: 0,
              life: 0.5 + Math.random() * 0.4,
              wet: true,
            });
        this.sayIn = 5.5; // what is being said on board waits
        this.tell(LF.ui.foundNote(q));
        if (this.looking) this.count();
        return true;
      }
      return false;
    },
    /* what each fire paid comes aboard: it stands over the fire for a moment, then it's off to wherever the ship is by now. The size stays the same however far away the map is */
    paid(c) {
      if (!this.sums.length) return;
      const me = this.spot(this.at);
      c.textAlign = 'center';
      c.lineJoin = 'round';
      c.font = `800 ${17 * this.px}px ${WORDS}`;
      c.lineWidth = 4.5 * this.px;
      c.strokeStyle = '#2a1430';
      c.fillStyle = '#fff6e4';
      for (const s of this.sums) {
        const k = clamp((s.t - 0.5) / 0.8, 0, 1) ** 2,
          x = lerp(s.x, me.x, k),
          y = lerp(s.y, me.y - 60, k);
        c.globalAlpha = clamp(s.t * 6, 0, 1) * clamp((1 - k) * 3, 0, 1);
        c.strokeText(s.text, x, y);
        c.fillText(s.text, x, y);
      }
      c.globalAlpha = 1;
    },
    /* foam behind the boat, spreading along the way it came */
    foam(c, p) {
      const a = this.wake;
      if (a < 0.03) return;
      const ship = this.boatNow === 'ship',
        from = ship ? 70 : 52,
        dir = this.way === 'home' ? -1 : 1,
        P = [];
      for (let i = 0; i <= 14; i++) {
        const t = i / 14,
          s = p.s - dir * (from + t * 210 * (0.4 + a * 0.6)),
          q = this.along(s),
          n = this.along(s + 6 * dir),
          L = Math.hypot(n.x - q.x, n.y - q.y) || 1,
          w = (ship ? 13 : 10) + t * 54 + S(t * 16 - this.now * 9) * 2.2 * t;
        P.push([q.x, q.y, (-(n.y - q.y) / L) * w, ((n.x - q.x) / L) * w * 0.8]);
      }
      c.lineCap = 'round';
      for (const side of [-1, 1])
        for (let i = 0; i < 14; i++) {
          const u = P[i],
            v = P[i + 1],
            k = 1 - i / 14;
          c.strokeStyle = `rgba(238,251,255,${0.85 * k * a})`;
          c.lineWidth = 1.5 + 4 * k;
          c.beginPath();
          c.moveTo(u[0] + u[2] * side, u[1] + u[3] * side);
          c.lineTo(v[0] + v[2] * side, v[1] + v[3] * side);
          c.stroke();
        }
      c.strokeStyle = `rgba(214,242,250,${0.4 * a})`;
      c.lineWidth = 3;
      for (let i = 0; i < 5; i++) {
        const t = (i / 5 + this.now * 0.5) % 1,
          u = P[Math.floor(t * 13)];
        c.globalAlpha = 1 - t;
        c.beginPath();
        c.moveTo(u[0] - u[2] * 0.55, u[1] - u[3] * 0.55);
        c.quadraticCurveTo(u[0], u[1] + 7, u[0] + u[2] * 0.55, u[1] + u[3] * 0.55);
        c.stroke();
      }
      c.globalAlpha = 1;
    },
    /* what nobody has reached yet lies under cloud. The puffs are drawn once and then drift in rows */
    cloudEdge(far) {
      return far >= 50 ? -2000 : this.R.marks[far / 10 - 1].y - this.R.marks[far / 10 - 1].h - 40;
    },
    puffs() {
      if (this.row) return this.row;
      const rnd = LF.road.rnd;
      return (this.row = [0, 1, 2].map(r => {
        const cv = document.createElement('canvas'),
          k = 0.75;
        cv.width = 1300 * k;
        cv.height = 330 * k;
        const c = cv.getContext('2d');
        c.scale(k, k);
        const list = [];
        for (let i = 0; i < 13; i++)
          for (const off of [-1300, 0, 1300])
            list.push([i * 100 + rnd(i, 700 + r) * 60 + off, 176 + rnd(i, 710 + r) * 52, 62 + rnd(i, 720 + r) * 56]);
        const all = (col, dx, dy, k) => {
          c.fillStyle = col;
          c.beginPath();
          for (const [x, y, R] of list) {
            c.moveTo(x + dx + R * k, y + dy);
            c.arc(x + dx, y + dy, R * k, 0, 7);
          }
          c.fill();
        };
        all('rgba(120,92,168,.34)', 6, 13, 1);
        all('#cdb8de', 0, 0, 1);
        all('#e6d8ec', -2, -6, 0.965);
        for (const [x, y, R] of list) {
          const g = c.createRadialGradient(x - R * 0.16, y - R * 0.34, 0, x - R * 0.16, y - R * 0.34, R * 0.82);
          g.addColorStop(0, 'rgba(255,251,247,.98)');
          g.addColorStop(0.55, 'rgba(252,244,246,.7)');
          g.addColorStop(1, 'rgba(240,228,242,0)');
          c.fillStyle = g;
          c.beginPath();
          c.arc(x - R * 0.16, y - R * 0.34, R * 0.82, 0, 7);
          c.fill();
        }
        return cv;
      }));
    },
    clouds(c, top) {
      const now = this.next,
        far = Math.max(this.far(), Math.min(50, Math.ceil(now / 10) * 10));
      let y = this.cloudEdge(far);
      if (this.boss && !this.looking) {
        const k =
          this.phase === 'in' || this.phase === 'fire'
            ? 0
            : this.phase === 'sail'
              ? smooth(clamp(this.t / 1.8, 0, 1))
              : 1;
        y = lerp(this.cloudEdge(this.from), y, k);
      }
      if (y < top - 120) return;
      const rows = this.puffs(),
        t = LF.scene.calm ? 0 : this.now;
      const n = Math.max(3, Math.ceil((y - top + 160) / 96));
      c.fillStyle = '#e6d6ec';
      c.fillRect(0, top - 4, MAP, Math.max(0, y - 200 - top));
      for (let i = n - 1; i >= 0; i--) {
        const cv = rows[i % 3],
          x = -((t * (5 + (i % 3) * 4) + i * 420) % 1300),
          Y = y - 176 - i * 96 + S(t * 0.5 + i * 2) * 5;
        if (Y > this.down) continue;
        c.drawImage(cv, x, Y, 1300, 330);
        c.drawImage(cv, x + 1300, Y, 1300, 330);
      }
    },
    /* night at the edges, so the words at the top and the controls below stay easy to read */
    edges(c, d) {
      c.setTransform(d, 0, 0, d, 0, 0);
      const h = this.h;
      if (this.moon) {
        c.fillStyle = 'rgba(34,30,84,.42)';
        c.fillRect(0, 0, this.w, h);
      }
      const g = c.createLinearGradient(0, 0, 0, h),
        a = this.top / h,
        b = this.low / h;
      g.addColorStop(0, 'rgba(22,12,36,.8)');
      g.addColorStop(clamp(a, 0, 1), 'rgba(22,12,36,.34)');
      g.addColorStop(clamp(a + 0.09, 0, 1), 'rgba(22,12,36,0)');
      g.addColorStop(clamp(b - 0.1, 0, 1), 'rgba(22,12,36,0)');
      g.addColorStop(clamp(b, 0, 1), 'rgba(22,12,36,.4)');
      g.addColorStop(1, 'rgba(22,12,36,.86)');
      c.fillStyle = g;
      c.fillRect(0, 0, this.w, h);
    },

    /* ---------- fingers ---------- */
    hands(cv) {
      let p = null;
      cv.addEventListener('pointerdown', e => {
        if (this.phase !== 'look') {
          if (!this.grab(e)) this.skip();
          return;
        }
        p = this.finger = { y: e.clientY, x: e.clientX, look: this.y, t: e.timeStamp, last: e.clientY, v: 0, far: 0 };
        this.look = this.y;
        this.drift = 0;
        try {
          cv.setPointerCapture(e.pointerId);
        } catch {}
      });
      cv.addEventListener('pointermove', e => {
        if (!p) return;
        p.far = Math.max(p.far, Math.hypot(e.clientX - p.x, e.clientY - p.y));
        if (p.far < 6) return;
        this.look = this.hold(p.look - (e.clientY - p.y) / this.z);
        const dt = Math.max(1, e.timeStamp - p.t);
        p.v = lerp(p.v, ((p.last - e.clientY) / this.z / dt) * 1000, 0.4);
        p.last = e.clientY;
        p.t = e.timeStamp;
      });
      const up = e => {
        if (!p) return;
        const q = p;
        p = this.finger = null;
        if (this.phase !== 'look') return;
        if (q.far < 9) this.tap(e);
        else this.drift = e.timeStamp - q.t > 90 ? 0 : clamp(q.v, -5200, 5200);
      };
      cv.addEventListener('pointerup', up);
      cv.addEventListener('pointercancel', up);
      cv.addEventListener(
        'wheel',
        e => {
          if (this.phase === 'look') this.look = this.hold(this.look + e.deltaY / this.z);
        },
        { passive: true },
      );
    },
    /* tap a stop to read what Kraka wrote about it */
    tap(e) {
      if (this.grab(e)) return;
      const b = this.cv.getBoundingClientRect(),
        x = this.x + (e.clientX - b.left - this.w / 2) / this.z,
        y = this.y + (e.clientY - b.top - this.ay) / this.z;
      let best = 0,
        near = 46 / this.z;
      const top = Math.max(this.won, Math.ceil(this.at));
      for (let n = 1; n <= top; n++) {
        const p = this.R.cairns[n - 1],
          d = Math.min(Math.hypot(p[0] - x, p[1] - 30 - y), Math.hypot(p[0] - x, p[1] + 14 - y));
        if (d < near) {
          near = d;
          best = n;
        }
      }
      if (!best) {
        this.tell('');
        return;
      }
      const q = LF.stops[this.hall][best],
        word = LF.cairn(this.base + best).hall.marker;
      LF.audio.play('tap');
      this.tell(
        `<span><b>${q.name}</b><small>${word[0].toUpperCase() + word.slice(1)} ${best}${best <= this.lit ? ', lit' : ''}</small><i>${best <= this.won && q.after ? q.after : q.note}</i></span>`,
      );
      LF.services.track('river_read', { stop: this.base + best });
    },
  };
  LF.sail = Sail;
})();
