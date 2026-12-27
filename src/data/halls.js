/* A hall is fifty cairns of road in five places, a boss at every tenth cairn, and its own lines.
   waves: nine boards for each place, top row first, three columns nearest the band first. a and b are the place's two foes, B is the boss. */
LF.halls = [{
  id: 'fellsend', name: 'Fellsend', marker: 'cairn', markers: 'cairns',
  places: [
    { name: 'The Tail', realm: 'shore', foes: { a: 'drowned', b: 'wrecker' }, boss: 'ogmund',
      waves: ['...|a..|...|a..|...', '...|a..|.b.|a..|...', '...|a..|.b.|a..|...', 'a..|...|.b.|...|a..', '...|a..|a.b|a..|...', '..b|a..|...|a..|..b', 'a..|...|a..|...|a..', '..b|a..|...|a..|..b', '..b|a..|a..|a..|..b'], bossWave: 'a..|...|.B.|...|a..' },
    { name: 'The Hackles', realm: 'birch', foes: { a: 'wolfcoat', b: 'wolfgrey' }, boss: 'geri',
      waves: ['...|a..|.b.|a..|...', '.b.|...|a..|...|.b.', '...|a..|a.b|a..|...', '.b.|a..|...|a..|.b.', '..b|...|a..|...|..b', 'a..|.b.|...|.b.|a..', '.b.|a..|a..|...|.b.', '..b|a..|.b.|a..|...', '..b|a..|.b.|a..|..b'], bossWave: '...|.b.|B..|.b.|...' },
    { name: 'The Ribs', realm: 'barrows', foes: { a: 'draugr', b: 'barrowfire' }, boss: 'barrowking',
      waves: ['...|a..|..b|a..|...', 'a..|...|a..|...|a..', '..b|a..|...|a..|..b', '...|a..|a..|a..|..b', 'a..|..b|...|..b|a..', '..b|a..|a..|a..|...', '..b|...|a..|...|..b', 'a..|.a.|..b|.a.|a..', '..b|a..|a..|a..|..b'], bossWave: 'a..|...|a.B|...|a..' },
    { name: 'The Throat', realm: 'river', foes: { a: 'swallowed', b: 'jotunn' }, boss: 'mist',
      waves: ['...|a..|.b.|a..|...', 'b..|...|a..|...|b..', '...|b..|.a.|b..|...', 'a..|.b.|...|.b.|a..', '.a.|b..|...|b..|.a.', 'b..|...|.a.|...|b..', 'a..|b..|...|b..|a..', '.a.|b..|.a.|b..|...', '.a.|b..|a..|b..|.a.'], bossWave: '...|a..|.B.|b..|...' },
    { name: 'Fellsend', realm: 'hall', foes: { a: 'hallfolk', b: 'feeder' }, boss: 'fenrir',
      waves: ['...|a..|.b.|a..|...', '.b.|a..|...|a..|.b.', 'a..|...|a..|...|a..', '...|a..|a.b|a..|.b.', '.b.|a..|.b.|a..|...', 'a..|.b.|...|.b.|a..', '.b.|a..|a..|a..|.b.', 'a..|.b.|a..|.b.|a..', '.b.|a..|a.b|a..|.b.'], bossWave: '...|B..|...|...|...' },
  ],
}];
/* which place and which board belong to a cairn (1, 2, 3...) */
LF.cairn = n => {
  const H = LF.halls, i = Math.floor((n - 1) / 50), hall = H[i % H.length], again = i >= H.length, k = (n - 1) % 50, p = Math.floor(k / 10), step = k % 10, place = hall.places[p], boss = step === 9;
  return { n, hall, again, p, place, step, boss, hallBoss: k === 49, wave: boss ? place.bossWave : place.waves[step], holes: (boss ? place.bossHoles : place.holes?.[step]) || [], gold: (boss ? place.bossGold : place.gold?.[step]) || [] };
};
