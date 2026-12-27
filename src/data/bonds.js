/* Bonds: how many different heroes of one calling or one kin stand on the board. at[n] is the size of the bonus from n heroes.
   Sizes: measured by the economy thread over 960 bands. */
LF.bonds = {
  shieldwall: { name: 'Shieldwall', group: 'calling', at: { 2: .22, 4: .45 }, tell: v => `Shieldwall heroes take ${v} less damage beside a friend` },
  hunters: { name: 'Hunters', group: 'calling', at: { 2: .30, 4: .55 }, tell: v => `Hunters hit ${v} harder while no foe is beside them` },
  keepers: { name: 'Keepers', group: 'calling', at: { 2: .06, 4: .15 }, tell: v => `When a foe falls or an Oath is kept, the band heals ${v}` },
  aesir: { name: 'Æsir', group: 'kin', at: { 2: .20, 3: .35, 4: .50 }, tell: v => `Oaths charge ${v} faster` },
  vanir: { name: 'Vanir', group: 'kin', at: { 2: .12, 3: .20, 4: .30 }, tell: v => `Everyone starts with a shield worth ${v} of their health` },
  jotnar: { name: 'Jötnar', group: 'kin', at: { 2: .08, 3: .15, 4: .23 }, tell: v => `Foes walk and attack ${v} slower` },
};
/* counts bonds for a list of hero ids: { shieldwall: { n, level, value, next } } */
LF.countBonds = ids => {
  const out = {};
  for (const b in LF.bonds) {
    const B = LF.bonds[b], n = new Set(ids.filter(h => LF.heroes[h][B.group] === b)).size; let value = 0, level = 0, next = 0;
    for (const k in B.at) if (n >= k) { value = B.at[k]; level = +k; } else if (!next) next = +k;
    out[b] = { n, level, value, next };
  }
  return out;
};
