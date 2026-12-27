/* Prices, odds and pay. Source: the economy thread's full-game.json. The long table of cairns is in cairns.js. LF.build.pace picks between the quick numbers and the real ones. */
const PACE =
  LF.build.pace === 'full'
    ? {
        rekindleFrom: 100,
        rekindle: n => Math.floor(250 * 1.05 ** (n - 100)),
        iron: 1,
        marks: 1,
        raid: { hours: 72 },
        settle: { hours: 6, people: 12 },
        tide: 6,
        ahead: 24 * 3600,
        worth: 1,
        least: 3,
        sure: true,
      }
    : {
        rekindleFrom: 50,
        rekindle: n => Math.floor(1200 * (n > 100 ? 1.08 ** (n - 100) : (n / 100) ** 4)), // more and more, or the last hall would be nothing but waiting
        iron: 12,
        marks: 12,
        silver: 1.3,
        raid: { minutes: 5, embers: 40, iron: 600, marks: 40 },
        settle: { minutes: 0.5, embers: 10, iron: 60, marks: 5, people: 12 },
        tide: 0.1,
        ahead: 15 * 60,
        worth: 2,
        least: 1,
        sure: false,
      };
LF.economy = {
  level: { growth: 1.05, every: 10, jump: 1.3, cost: 8, costGrowth: 1.08, bendAt: 12, bend: 2.6 },
  timing: { march: 2.4, pause: 0.9, limit: 30, clear: 10, trip: 4.1, bossTrip: 10, pass: 0.8 }, // seconds. trip: from one win, over the map, to the next march. pass: from fire to fire on ground they know
  // bosses, from Fenrir on: how much harder their side hits every second (hall: the last boss of a hall). From cairn 101 half of every blow
  // reaches whoever stands right beside the hero it hits, from 151 all of it
  anger: { from: 50, each: 1.1, hall: 1.08, half: 101, full: 151 },
  fire: {
    cost: 5,
    costGrowth: 1.3,
    power: 1.12,
    silver: 1.1,
    cap: 50,
    capStep: 10,
    hours: 12,
    hoursStep: 0.25,
    hoursMax: 18,
  },
  ship: 10, // the stage of whoever holds on to Thyra's ship
  boss: { embers: 5, iron: 160, feathers: 1 },
  hallBoss: { embers: 15, iron: 600, feathers: 3 }, // the first time each falls; iron grows 1% a cairn
  /* begins at half your best; silver counts three times up to the old best */
  rekindle: {
    from: PACE.rekindleFrom,
    embers: PACE.rekindle,
    startAt: 0.5,
    last: 3, // the last stops they got to are fought again. What lies before those is ground they know
    hours: 2,
    silver: 3,
    // Kraka looks so many seconds ahead, and advises it if that gets them so many stops further, and whoever beat them wouldn't fall in so many seconds anyway
    ahead: PACE.ahead,
    worth: PACE.worth,
    least: PACE.least, // and only when the ashes bring the fire so many levels
    sure: PACE.sure, // so many levels always pay in the end. From the third month on the way back takes longer than she looks ahead, and without this she'd say nothing for weeks
    wait: 120,
  },
  orders: {
    from: 20,
    guard: { silver: 1, iron: 0.5, marks: 0.5 },
    forage: { silver: 0.5, iron: 1.5, marks: 0.5 },
    scout: { silver: 0.5, iron: 0.5, marks: 1.5 },
  },
  gear: {
    from: 10,
    each: 1.05,
    costGrowth: 1.2,
    kinds: { weapon: { boss: 10, cost: 25 }, armour: { boss: 20, cost: 25 }, keepsake: { boss: 30, cost: 10 } },
    namedFrom: 40,
    named: 1.1,
  },
  stars: { at: [1, 3, 9, 27], power: 1.5, oath: 0.5, gift: 2 }, // copies needed for each star; a relit hall gives the story heroes two
  marks: {
    price: { sworn: 10, storied: 30, godbound: 75 },
    spare: { sworn: 5, storied: 15, godbound: 37 },
    hour: 0.55,
  },
  draws: { from: 30, first: 'valgard', odds: { sworn: 0.66, storied: 0.3, godbound: 0.04 }, sure: 40 }, // feathers are only ever earned: nothing that is sold may lead here
  daily: { feathers: 1, iron: 60, every: 7, more: { feathers: 4, marks: 25, iron: 400 } },
  wolfsHour: { times: 5, ms: 3600e3 },
  people: { each: 0.02, jobs: ['nets', 'smithy', 'birds'] },
  choice: { raid: PACE.raid, settle: PACE.settle },
  flow: { iron: PACE.iron, marks: PACE.marks },
  /* what opens at home after halls two, three and four. Hours mean hours of the pay for time away */
  harbour: {
    tide: PACE.tide,
    seats: 3,
    boats: { settle: [0, 1, 2], raid: [3] },
    brings: { shieldwall: { iron: 2 }, hunters: { iron: 1, marks: 2 }, keepers: { marks: 4 } },
    feathers: 1,
  },
  cub: {
    sizes: [
      { meals: 1, hours: 1 },
      { meals: 4, hours: 2 },
      { meals: 8, hours: 4 },
      { meals: 12, hours: 6 },
    ],
    marks: 3,
    iron: 1,
    rightBoot: 30,
  },
  forge: { first: 3, again: 1, sea: 0.2, snow: 0.12, soup: 0.2 },
  giant: { seconds: 90, week: { feathers: 2, marks: 20 }, step: 0.25, marks: 5, most: 5, starts: 0.3, swells: 1.03 },
  found: { fights: 3, feathers: 1 }, // what somebody fishes out of the river pays as much as so many fights, and the sixth thing from one river brings a feather
  /* a magpie flies by with a purse that holds as much as so many fights. from: the first stop where she can come, soon: seconds until she does the first time they have to earn, wall: seconds between two visits while they earn, road: and while they get on */
  magpie: { fights: 3, from: 12, soon: 7, wall: [26, 40], road: [140, 240] },
  /* a boss told again (engine/telling.js). marks: for each of the nine tellings the first time it is won, feathers: for the ninth, misses: after so many lost in a row Kraka gives something away */
  retold: { nine: 9, most: 30, marks: 2, feathers: 1, misses: 3 },
  /* real money, and never a feather for it. The product names have to match the ones in the two stores */
  shop: {
    from: 30,
    verses: 3,
    price: { sworn: 2.99, storied: 7.99, godbound: 14.99 },
    bundle: { id: 'bundle_starter', usd: 4.99, heroes: ['hakon', 'skeggi', 'eldrid', 'groa'] },
    ring: { id: 'ring_monthly', usd: 4.99, hours: 2, wolfsHours: 1, marks: 8 },
  },
  doubleFrom: 11,
  retryAfter: 4,
  places: 5, // and one more with each hall that burns again
  mostPlaces: 7,
  payers: 5, // so many of them are raised with silver. Whoever is below the fifth comes along
};
/* one cairn's numbers. Past the end of the table the last fifty cairns repeat, grown by as much as those fifty grew.
   The growth is read off an ordinary cairn, because every boss's health and damage are measured for him alone. */
LF.stageRow = n => {
  const at = (T, col) => {
    const M = T.length,
      turns = Math.max(0, Math.ceil((n - M) / 50));
    return T[n - turns * 50 - 1][col] * (T[M - 2][col] / T[M - 52][col]) ** turns;
  };
  const R = LF.cairns.rows,
    F = LF.build.pace === 'fast' && LF.cairns.fast;
  return {
    hp: at(R, 1),
    dps: at(R, 2),
    silver: F ? at(F, 0) * PACE.silver : at(R, 3),
    hour: F ? at(F, 1) * PACE.silver : at(R, 4),
  };
};
