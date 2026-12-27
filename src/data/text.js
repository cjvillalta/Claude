/* On-screen words, in one place so they can be translated later. The story thread's words are laid over these by data/story.js. */
LF.fill = (text, slots) => text.replace(/\{(\w+)\}/g, (m, k) => slots[k] ?? m);
LF.text = {
  anger: 'The longer this takes, the harder they hit. Don’t be long.',
  /* the card after a defeat. Kraka has counted, so every number is right */
  beaten: {
    late: 'Time ran out.',
    closest: 'Closest yet',
    before: 'last time {pc}%',
    need: '<b>{n} more levels each</b>, and it ends the other way.',
    one: '<b>One more level each</b>, and it ends the other way.',
    have: 'You have the silver for it. Tap <b>All</b>.',
    cap: 'The longfire holds them at level {cap}. Feed it, and they can go on from there.',
    far: 'It takes more than levels. Look at who stands where, and at what they carry.',
    now: '<b>That’s enough.</b> Now it ends the other way.',
    ready: 'They’re strong enough for {cairn} now. I’ve counted.',
    readyBoss: '{who} falls this time. I’ve counted.',
    readyBosses: '{who} fall this time. I’ve counted.',
  },
  joins: {
    bersi: 'He was told to stay home, and didn’t.',
    thyra: 'She was already on the ice, looking for her crew.',
    yrsa: 'Three winters she has tracked one wolf through these trees.',
    dagny: 'She walked out of a barrow with a lantern and closed the door behind her.',
    jorunn: 'Someone in the Throat was calling. She came.',
  },
  places: {
    'The Tail': 'A spit of frozen shore, ships locked in the ice',
    'The Hackles': 'A ridge of birches standing on end',
    'The Ribs': 'Long barrows, evenly spaced',
    'The Throat': 'A gorge, a frozen river, a warm wind',
    Fellsend: 'A dark hall in a ring of tall pale stones',
  },
  bossBefore: {
    ogmund: ['thyra', 'That’s my ship he’s steering. Ogmund. Ogmund, we’ve landed.'],
    geri: ['yrsa', 'Three winters I’ve tracked him. Nobody told me he was old.'],
    barrowking: ['barrowking', 'Are you the one they sent? I’ve been ready for some time.'],
    mist: ['mist', 'No further. He’s still in there. I can hear him talking.'],
    fenrir: ['fenrir', 'The mountain opens one eye.'],
  },
  bossAfter: {
    ogmund: ['thyra', 'You can let go now. I’ve got her.'],
    geri: ['yrsa', 'He took it out of my hand. If anyone asks, he bit me.'],
    barrowking: ['ragna', 'Your seat’s this way, my lord. Take my arm.'],
    mist: ['jorunn', 'I heard you. I’m sorry it took so long.'],
  },
  foeHint: {
    drowned: 'slow, tough, stand in front',
    wrecker: 'throw hooks from 3 squares',
    wolfgrey: 'leap to whoever stands at the back',
    wolfcoat: 'faster the more they bleed',
    draugr: 'get up once',
    barrowfire: 'burn from 4 squares, fall fast',
    swallowed: 'hit hard',
    jotunn: 'their touch slows you',
    hallfolk: 'very tough, very slow',
    feeder: 'spears that reach 2 squares',
  },
  choice: {
    fellsend: {
      one: 'The mountain has put its head down on the snow. It isn’t dead.',
      two: '“Bersi has his hand in its mouth. Yrsa has an arrow on its eye. There’s time for one word, Firekeeper. One word is all a bird can carry.”',
      raid: [
        'Raid',
        'Yrsa shoots. The wolf’s hoard and Fellsend’s stores are yours tonight. His sons will remember the road.',
        'fenrir_raid',
      ],
      settle: [
        'Settle',
        'Yrsa lowers the bow, and Jorunn draws the sword out of his jaw. Twelve people come home to Vaka and work while you’re away.',
        'fenrir_settle',
      ],
    },
  },
  /* they would be on the board, but they went out with a boat */
  missed: {
    one: '{hero} belongs in this one, and {she}’s at sea. The harbour can call {obj} back.',
    more: '{heroes} belong in this one, and they’re at sea. The harbour can call them back.',
  },
  raiseFirst: '<b>Silver makes them stronger</b><br>Tap <b>All</b> to raise everybody, or tap one face.',
  gift: g => LF.fill(LF.text.gifts[(g.day - 1) % LF.text.gifts.length], { day: g.day, feathers: g.feathers }),
};
