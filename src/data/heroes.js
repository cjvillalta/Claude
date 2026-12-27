/* The Oathbearers. attack, every (seconds between blows) and hp come from the economy file; reach is in squares.
   To add a hero: an entry here, their pictures in art/film for tools/fresh.py to pack, and their Oath in engine/battle.js. */
globalThis.LF = globalThis.LF || {};
LF.heroes = {
  ragna: { name: 'Ragna Falconcloak', short: 'Ragna', she: 'She', her: 'her', obj: 'her', age: 34, god: 'Freyja', kin: 'vanir', calling: 'shieldwall', rank: 'godbound', join: 1, attack: 12, every: 1, hp: 150, reach: 2, field: ['#9a3025', '#4c1715'],
    oath: { name: 'The Choosing', says: 'Nobody stays in the field.', does: 'The band attacks 25% faster for 5 seconds, and foes within 2 squares turn on her.' },
    line: 'Freyja promised half the battle dead a seat in her hall. Nobody has carried them there since. Ragna does.' },
  bersi: { name: 'Bersi One-Hand', short: 'Bersi', she: 'He', her: 'his', obj: 'him', age: 63, god: 'Týr', kin: 'aesir', calling: 'shieldwall', rank: 'storied', join: 3, attack: 8, every: 1.25, hp: 235, reach: 1, field: ['#cf8d35', '#5c3114'],
    oath: { name: 'The Pledge', says: 'My hand on it.', does: 'For 4 seconds he takes half of what is meant for friends beside him, and takes 40% less himself.' },
    line: 'Lawspeaker for thirty winters. He was told to stay home, and didn’t.' },
  thyra: { name: 'Thyra Drownedsail', short: 'Thyra', she: 'She', her: 'her', obj: 'her', age: 57, god: 'Rán', kin: 'jotnar', calling: 'hunters', rank: 'storied', join: 6, attack: 12, every: 1.1, hp: 130, reach: 3, field: ['#3a6a64', '#112c30'],
    oath: { name: 'Rán’s Net', says: 'In you come.', does: 'Holds the thickest knot of foes still for 2.5 seconds. Stops a boss who is preparing a trick.' },
    line: 'Thirty-one lead weights on her net, one for each of her drowned crew.' },
  yrsa: { name: 'Yrsa Coldbow', short: 'Yrsa', she: 'She', her: 'her', obj: 'her', age: 29, god: 'Skaði', kin: 'jotnar', calling: 'hunters', rank: 'storied', join: 11, attack: 16, every: 1.25, hp: 95, reach: 5, field: ['#6a8b99', '#22323b'],
    oath: { name: 'Blood-Price', says: 'This one’s owed.', does: 'One arrow for 5 times her attack at the strongest foe, who is slowed by 40% for 4 seconds.' },
    line: 'She has tracked one wolf through the Hackles for three winters.' },
  dagny: { name: 'Dagny Half-Light', short: 'Dagny', she: 'She', her: 'her', obj: 'her', age: 41, god: 'Hel', kin: 'jotnar', calling: 'keepers', rank: 'godbound', join: 21, attack: 7, every: 1.25, hp: 120, reach: 4, heal: .017, field: ['#d6cbb2', '#8a8576'],
    oath: { name: 'Borrowed Breath', says: 'Not yet.', does: 'Takes life from the nearest foe and gives it to the weakest friend.' },
    line: 'She went to the door of Hel, and half of her stayed cold. The keys are Hel’s.' },
  jorunn: { name: 'Jorunn Anvilborn', short: 'Jorunn', she: 'She', her: 'her', obj: 'her', age: 38, god: 'Thor', kin: 'aesir', calling: 'keepers', rank: 'godbound', join: 31, attack: 21, every: 1.5, hp: 175, reach: 1, field: ['#4b4560', '#201c2d'],
    oath: { name: 'Called', says: 'I heard you.', does: 'Leaps to the weakest friend and strikes all eight squares around her, stunning for 1 second.' },
    line: 'Thor used to come when he was called. Now somebody else has to.' },
  hakon: { name: 'Hakon Longtable', short: 'Hakon', she: 'He', her: 'his', obj: 'him', age: 46, god: 'Ægir', kin: 'jotnar', calling: 'shieldwall', rank: 'sworn', attack: 6, every: 1.25, hp: 200, reach: 1, field: ['#7a5230', '#33200f'],
    oath: { name: 'The Long Table', says: 'Sit down.', does: 'Turns his table on its edge for 4 seconds: a wall three squares wide that no foe walks or throws through.' },
    promise: 'Next time, you’ll eat at mine.', line: 'Ægir ate for nine at his table and asked him to dinner. The world ended before the next time.' },
  skeggi: { name: 'Skeggi Oakless', short: 'Skeggi', she: 'He', her: 'his', obj: 'him', age: 39, god: 'Freyr', kin: 'vanir', calling: 'shieldwall', rank: 'sworn', attack: 10, every: 1.5, hp: 130, reach: 1, cleave: .5, field: ['#3f6242', '#17281a'],
    oath: { name: 'The Felling', says: 'It’ll grow back.', does: 'Swings right round for 3 times his attack on all eight squares. Anything left under 15% health falls over.' },
    promise: 'It’ll grow back.', line: 'The fire at the end of the world took his oak wood. He buries an acorn for every tree.' },
  valgard: { name: 'Valgard Runeskin', short: 'Valgard', she: 'He', her: 'his', obj: 'him', age: 28, god: 'Bragi', kin: 'aesir', calling: 'hunters', rank: 'storied', attack: 14, every: .8, hp: 130, reach: 1, slips: true, field: ['#2f4f8a', '#141f3d'],
    oath: { name: 'Written Down', says: 'What was the name?', does: 'Strikes for 4 times his attack. If that ends them he gets half his Oath back and hits 10% harder for the rest of the fight.' },
    promise: 'I’ll have all your names by supper.', line: 'Bragi was dead by noon. Valgard asked the dying for their names himself, and had nothing to write on but his arms.' },
  eldrid: { name: 'Eldrid Tarbraid', short: 'Eldrid', she: 'She', her: 'her', obj: 'her', age: 31, god: 'Njörðr', kin: 'vanir', calling: 'hunters', rank: 'sworn', attack: 8, every: 1.5, hp: 85, reach: 4, burn: { per: .3, seconds: 3 }, field: ['#3b3431', '#141010'],
    oath: { name: 'Leave It', says: 'It’ll burn itself out.', does: 'Throws the whole barrel: nine squares burn for 6 seconds, and so does whoever stands in them.' },
    promise: 'Leave it. It’ll burn itself out.', line: 'A god told her to leave a small fire. It took the yard, twenty-two ships and most of the town.' },
  ingolf: { name: 'Ingolf Lasthorn', short: 'Ingolf', she: 'He', her: 'his', obj: 'him', age: 52, god: 'Heimdall', kin: 'aesir', calling: 'keepers', rank: 'godbound', attack: 12, every: 1.25, hp: 160, reach: 2, field: ['#c99a97', '#5d4149'],
    oath: { name: 'The Last Horn', says: 'Up. Everybody up.', does: 'The band attacks 20% faster for 6 seconds. The first time in a fight, one fallen friend gets up again.' },
    promise: 'I’ll wake you in time.', line: 'He shut his eyes on watch once, six winters ago. He hasn’t lain down since.' },
  groa: { name: 'Groa Lightmother', short: 'Groa', she: 'She', her: 'her', obj: 'her', age: 71, god: 'Freyja', kin: 'vanir', calling: 'keepers', rank: 'sworn', attack: 5, every: 1.25, hp: 95, reach: 3, heal: .012, broth: true, field: ['#d8b25a', '#6b4a1c'],
    oath: { name: 'The Next One', says: 'Breathe. Now push.', does: 'Heals the whole band for a fifth of their health over 6 seconds, and the next hit each of them takes does half.' },
    promise: 'The next one’ll be easier.', line: 'She has caught four hundred and six children. None has been born since the gods died. She keeps her hands warm in case.' },
};
LF.heroOrder = ['ragna', 'bersi', 'thyra', 'yrsa', 'dagny', 'jorunn', 'valgard', 'hakon', 'skeggi', 'eldrid', 'groa', 'ingolf'];
LF.storyHeroes = LF.heroOrder.filter(id => LF.heroes[id].join);
LF.ranks = { sworn: { name: 'Sworn', col: '#b9a98c' }, storied: { name: 'Storied', col: '#9fc3d4' }, godbound: { name: 'Godbound', col: '#ffd48a' } };
