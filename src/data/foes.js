/* Foes. hp and dps are shares: a cairn's total health and damage (economy file) is split between everyone standing there by these weights.
   every: seconds between blows. reach: squares. walk: seconds a square. size: drawn size next to a hero. */
LF.foes = {
  drowned: { name: 'The Drowned', one: 'one of the Drowned', counted: '{n} of the Drowned', hp: 1.3, dps: .8, every: 1.5, reach: 1, walk: .6, size: 1 },
  wrecker: { name: 'Wreckers', one: 'a wrecker', counted: '{n} wreckers', hp: .8, dps: 1.1, every: 1.4, reach: 3, walk: .45, size: .98, throws: 'hook' },
  wolfgrey: { name: 'Grey wolves', one: 'a grey wolf', counted: '{n} grey wolves', hp: .75, dps: 1.05, every: 1, reach: 1, walk: .3, size: .95, leaps: true },
  wolfcoat: { name: 'Wolf-coats', one: 'a wolf-coat', counted: '{n} wolf-coats', hp: 1.15, dps: 1, every: 1.3, reach: 1, walk: .42, size: 1.04, frenzy: true },
  draugr: { name: 'The Unchosen', one: 'one of the Unchosen', counted: '{n} of the Unchosen', hp: 1, dps: 1, every: 1.4, reach: 1, walk: .5, size: 1, rises: 1 },
  barrowfire: { name: 'Barrow-fires', one: 'a barrow-fire', counted: '{n} barrow-fires', hp: .5, dps: 1.15, every: 1.5, reach: 4, walk: .6, size: 1, throws: 'flame' },
  swallowed: { name: 'The Swallowed', one: 'one of the Swallowed', counted: '{n} of the Swallowed', hp: 1.15, dps: 1.35, every: 1.35, reach: 1, walk: .42, size: 1.05 },
  jotunn: { name: 'Rime-wights', one: 'a rime-wight', counted: '{n} rime-wights', hp: 1.3, dps: .85, every: 1.7, reach: 1, walk: .6, size: .62, chills: true },
  hallfolk: { name: 'Bench-sitters', one: 'a bench-sitter', counted: '{n} bench-sitters', hp: 1.5, dps: .75, every: 1.7, reach: 1, walk: .7, size: 1 },
  feeder: { name: 'Feeders', one: 'a feeder', counted: '{n} feeders', hp: .85, dps: 1.15, every: 1.25, reach: 2, walk: .42, size: 1 },
  /* bosses: hp and dps are shares against the ones they bring along */
  ogmund: { name: 'Ogmund the Helmsman', boss: true, hp: 6, dps: 3, every: 1.8, reach: 1, walk: .6, size: 1.55, trick: { kind: 'sweep', first: 4, every: 7, power: 2.2, says: 'His oar comes round' } },
  geri: { name: 'Geri, Odin’s Wolf', boss: true, hp: 6, dps: 3.2, every: 1.4, reach: 1, walk: .3, size: 1.75, trick: { kind: 'leap', first: 2.5, every: 7, power: 2.6, says: 'He looks past the shields' } },
  barrowking: { name: 'King Audun the Unchosen', boss: true, hp: 5, dps: 2.6, every: 1.6, reach: 1, walk: .6, size: 1.35, trick: { kind: 'rise', first: 5, every: 6, power: 1.6, says: 'He tells them to get up' } },
  mist: { name: 'Mist, Odin’s Valkyrie', boss: true, hp: 6, dps: 3, every: 1.4, reach: 2, walk: .42, size: 1.25, trick: { kind: 'spear', first: 4, every: 7, power: 2.6, says: 'She sets her feet to throw' } },
  fenrir: { name: 'Fenrir', boss: true, hp: 1, dps: 1, every: 1.8, reach: 2, walk: 0, size: 1.12, box: [2, 3], trick: { kind: 'breath', first: 4, every: 8, power: 3, says: 'The mountain breathes in' } },
};
