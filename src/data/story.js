/* Words on the screen. Written by tools/take-story.py from the story thread’s files. Change the words there, not here. */
Object.assign(LF.text, {
 "oneCairn": [
  "One {marker}. It took them all night, and they’d like that noted.",
  "One more fire on the bank. Just the one. It argued.",
  "One {marker}, and nobody hurt. I’ve known worse nights called better."
 ],
 "loot": {
  "weapon": [
   "The smithy is lit",
   "There’s a weapon now for every place on the board. Whoever stands there picks it up. Iron makes it better."
  ],
  "armour": [
   "Coats on the pegs",
   "Armour for every place. Whoever stands there wears it, and complains about the fit."
  ],
  "keepsake": [
   "Something to hold on to",
   "A comb, a ring, somebody’s tooth. One for every place. The better it is, the stronger the Oath of whoever’s holding it."
  ]
 },
 "feathersOpen": [
  "The feathers are ready",
  "Burn one and somebody out there sees the light and starts walking. I’ve kept one for you. Don’t ask where I get them."
 ],
 "hour": {
  "starts": "That’s the sun. You have it for an hour. Everybody’s gone outside to stand in it.",
  "on": "The sun is up. Silver comes in five times over for another {min} minutes.",
  "ready": "The sun’s ready when you are. One hour a day, and silver comes in five times over while it’s up.",
  "gone": "It’s gone down again. It’s back tomorrow. I’ve got that in writing now."
 },
 "hourBySettle": {
  "starts": "He’s opened his mouth. That’s the sun, and you have it for an hour."
 },
 "hourByRaid": {
  "starts": "It’s got itself over the hill again, on its own. You have it for an hour."
 },
 "firstCrossing": "That’s one. There’s a light on the bank now. Leave it lit, and they’ll know the way home.",
 "shipWon": "They’ve got a ship. I’ll need a longer skin.",
 "gifts": [
  "Day {day}. I kept a feather back for you.",
  "Day {day}. One feather. It’s a bit singed. So is everything in here.",
  "Day {day}. Here. I had it behind my ear.",
  "Day {day}. One feather, and nobody died of anything new.",
  "Day {day}. I found this one on the inside of a locked door. Take it.",
  "Day {day}. One more tomorrow and I’ll have run out of pockets.",
  "Day {day}. That’s a week’s worth of days. {feathers} feathers. I’ve gone a little thin on one side."
 ],
 "holesFirst": "Something that isn’t a seal has been keeping these open. Nothing comes up through a hole with somebody standing on it.",
 "changelingFirst": "There’s a small grey thing on the other side, and it’s looking at whoever is straight across from it. That’s who it’ll be when you start.",
 "goldFirst": "Some of the floor’s gold. It pays very well, and then it takes it back. Look who you put on it."
});
Object.assign(LF.text.places ??= {}, {
 "The Landfast": "Shore ice, and a village of upturned boats",
 "The Standing Sea": "A storm that stopped halfway through",
 "Low Water": "The bottom of the sea, with the sea gone out",
 "The Long Line": "The drowned, waiting their turn",
 "Keelroof": "A hall roofed with a ship, and a light that isn’t warm",
 "The Eaves": "The edge of the wood. It was further off last night",
 "The Lantern Walk": "Fifty lanterns, hung up to bring three children home",
 "The Hush": "Everybody who came in to look is asleep",
 "The Moon’s Road": "Bare hills, with the moon going over at the height of a mast",
 "Brightholt": "No roof, no door, and curtains",
 "The Toll Gate": "Everything’s for sale, and it goes up while you’re asking",
 "The Cold Forges": "Two hundred smiths with nothing to hit",
 "The Scales": "Where they weighed what a man was worth",
 "The Windings": "It goes left",
 "Silverdeep": "The richest place there is, and the coldest"
});
Object.assign(LF.text.bossBefore ??= {}, {
 "nykur": [
  "thyra",
  "Nobody get on the horse."
 ],
 "orri": [
  "thyra",
  "I’m married to him."
 ],
 "hrym": [
  "hrym",
  "Hold out your hands, all of you. I’m eleven planks short."
 ],
 "kolbein": [
  "kolbein",
  "Come in, come in. You’re letting the cold out."
 ],
 "blodughadda": [
  "blodughadda",
  "Put that fire out. Do you know what I’ve got over your heads?"
 ],
 "asgrim": [
  "asgrim",
  "It was only a pace."
 ],
 "hollow": [
  "hollow",
  "You’ll want to go left here."
 ],
 "mara": [
  "mara",
  "I’ve been coming to her for nine years. She’s never once been asleep."
 ],
 "hati": [
  "yrsa",
  "He’s not looking at us. Nobody shine."
 ],
 "angrboda": [
  "angrboda",
  "Keep your voices down. They’ve only just gone off."
 ],
 "alvis": [
  "alvis",
  "He said he’d just a few questions first."
 ],
 "fjalar": [
  "fjalar",
  "You look cold. Have a drink."
 ],
 "andvari": [
  "andvari",
  "I know that net."
 ],
 "regin": [
  "regin",
  "I only ever asked for half."
 ],
 "fafnir": [
  "fafnir",
  "You’ve brought a light. How much?"
 ]
});
Object.assign(LF.text.bossAfter ??= {}, {
 "nykur": [
  "bersi",
  "It’s a nykur. They can’t bear to hear it said."
 ],
 "orri": [
  "thyra",
  "I’m here. You found me. You can stop."
 ],
 "hrym": [
  "hrym",
  "It’s the best I’ve built. Nobody’s said what it’s for."
 ],
 "kolbein": [
  "kolbein",
  "I’ve never learned how to shut it."
 ],
 "asgrim": [
  "bersi",
  "It wants three hands. I’ve one."
 ],
 "hollow": [
  "odd",
  "You weren’t meant to look."
 ],
 "mara": [
  "ragna",
  "I’ve had practice."
 ],
 "hati": [
  "dagny",
  "I don’t think he’s thought about it."
 ],
 "alvis": [
  "alvis",
  "What’s she like?"
 ],
 "fjalar": [
  "thyra",
  "She’s rhyming."
 ],
 "andvari": [
  "andvari",
  "I said it’d be the death of everybody who had it. I was upset."
 ],
 "regin": [
  "regin",
  "Is he all right?"
 ]
});
Object.assign(LF.text.bossHint ??= {}, {
 "ogmund": "His oar comes round from one side of the road to the other and hits everyone in that row. Put one shield forward and keep the rest behind.",
 "geri": "He jumps over your front row to whoever stands furthest from him. Don’t leave your bow alone back there.",
 "barrowking": "His dead get up again for as long as he’s standing. Go for the king.",
 "mist": "Her spear flies straight down the road, through everyone in that line. Don’t stand one behind another.",
 "fenrir": "He breathes in and drags everyone one square closer, then bites the nearest. Let that be a shield.",
 "nykur": "It kneels for whoever’s nearest, then carries them off to its own side and leaves them there. Put someone in front who’ll enjoy it.",
 "orri": "His scream jumps from one hero to the next as long as they’re standing side by side. Leave gaps.",
 "hrym": "He walks to the High Seat and hits twice as hard from it. Have somebody sitting there first.",
 "kolbein": "There’s a door on your side of the board. Guests keep coming in until somebody stands in it.",
 "blodughadda": "The water comes up from the bottom of the board, one row at a time. Every wave hits whoever’s standing in it, and slows them down. Start high.",
 "asgrim": "He has to put that stone down somewhere, and he picks the line with the fewest people in it. Leave him an empty one.",
 "hollow": "She leads away anybody who’s standing by themselves. Keep everyone next to someone.",
 "mara": "It sits on whoever has done the most damage, and they sleep until it moves. Don’t let one hero do all the work.",
 "hati": "He goes for whoever’s brightest, and that’s your highest level. Put somebody right in front of them.",
 "angrboda": "She calls her three, always in the same order. The wolf jumps at your back row, the serpent sweeps the front, and the girl sends the fallen back up.",
 "alvis": "He asks one row a question, and everybody in it stops to work it out. He picks the row with the most people in it.",
 "fjalar": "They pour for whoever hits hardest, and that hero swings at whatever’s nearest. Make sure it’s a foe.",
 "andvari": "He comes up underneath the gold and bites whoever’s standing on it. Nobody has to stand on it.",
 "regin": "He takes half of what your healthiest hero has left. Bring somebody who can mend.",
 "fafnir": "Every few seconds another square on your side turns to gold, and then he breathes on it. It makes you strong and it burns. Be quick."
});
Object.assign(LF.text.foeHint ??= {}, {
 "breathless": "slow, tough, and more of them come up through the holes",
 "hookman": "throw hooks from 3 squares",
 "stormbound": "faster the more they’re hurt",
 "spindrift": "quick, frail, and their touch slows you",
 "sealouse": "very tough, very slow",
 "nailtaker": "leap to whoever stands at the back",
 "waiting": "get up once, and apologise",
 "linekeeper": "oars that reach 2 squares",
 "guest": "tough, and their handshake slows you",
 "redfoam": "quick and frail, and more of it comes up through the floor",
 "changeling": "take the shape of whoever stands opposite. With nobody there, they stay small",
 "stump": "very tough, very slow, and they were sitting down when you arrived",
 "charcoalman": "throw hot coals from 3 squares",
 "lanternman": "a light on a pole that reaches 2 squares, and leads the wrong way",
 "magpie": "fly to whoever stands at the back, and go for the buttons",
 "sleepwalker": "get up once, without waking",
 "sitter": "as big as a cat and as heavy as a cow. Whoever they sit on slows down",
 "moonhound": "faster the more they’re hurt",
 "straggler": "tough and slow. Too old for the chase, and not happy about it",
 "ironwife": "tough, and the broom reaches 2 squares",
 "carving": "root wolves that leap to whoever stands at the back",
 "tollman": "long gate hooks that reach 2 squares, and a small charge for each hit",
 "stonecousin": "very tough, very slow, and it was your fault",
 "forgehand": "cold to start with. Faster the more they’re hurt",
 "clinker": "lumps of slag that leap to whoever’s at the back, because that’s where the coal is",
 "weigher": "throw lead weights from 3 squares, to the ounce",
 "sinker": "went in after their lamps. They get up once, to look for them",
 "gilded": "gold all over. Their touch slows you, and it doesn’t wash off",
 "finder": "living men with shovels, quick and frail, and every one of them has the only map",
 "hoarder": "scales up to the elbow, and it’s spreading. Faster the more they’re hurt",
 "shedskin": "what he’s grown out of. Frail, and the tail reaches 2 squares"
});
Object.assign(LF.text.choice ??= {}, {
 "keelroof": {
  "one": "The fire is lit and the ice is going. Over the hall, the wave has started to lean.",
  "two": "“Blodughadda has it by the edge with both hands. Thyra’s behind her with a knife. There’s time for one word.”",
  "raid": [
   "Raid",
   "Thyra cuts her loose. The wave comes down on Keelroof and everyone in it, and leaves the sea’s own gold lying in the sand. Her sisters will remember the coast."
  ],
  "settle": [
   "Settle",
   "Thyra takes the other end. They let the wave down by hand, the way you’d lower a sail. Twelve boat people come home to Vaka, and they bring the boats."
  ]
 },
 "brightholt": {
  "one": "The fire is lit, and it’s warm in Brightholt for the first time in three winters. Angrboda is down on one knee, with her hand round something.",
  "two": "“She won’t open her hand. Vigdis is standing in front of her, and she won’t move either. One word, Firekeeper, and it’s got to do for both of them.”",
  "raid": [
   "Raid",
   "They take the children out from under her and set the Ironwood alight behind them. It’s a great deal of iron and a great deal of light."
  ],
  "settle": [
   "Settle",
   "Vigdis has to say she’s given up. Then the children can come out, and Bersi knows a word for what happens next. Twelve woodcutters come home to Vaka."
  ]
 },
 "silverdeep": {
  "one": "The fire is lit. By the light of it you can see that he isn’t lying on the gold. He’s lying round it.",
  "two": "“He won’t get off it, and Yrsa’s had an arrow on him since the door. One word, Firekeeper. She’s asked me to say it isn’t about the money.”",
  "raid": [
   "Raid",
   "Yrsa knows where to aim. There’s more gold down there than the ship can carry. Some of it’s cursed, and nobody can say which."
  ],
  "settle": [
   "Settle",
   "Yrsa puts down what she was paid for her father, and asks him to do the same. Twelve dwarves come home to Vaka, and they bring an anvil."
  ]
 }
});
Object.assign(LF.text.after ??= {}, {
 "keelroof": {
  "raid": "It stopped a field short of our door. I went down and measured. The gold’s real. So are the shoes.",
  "settle": "It took them all night. Thyra swore the whole time, and it came down as quiet as a cat. There’s a tide this morning, Firekeeper. It went out, and then it came back."
 },
 "brightholt": {
  "raid": "The wood’s still burning. You can see it from our door. The children have been told how pretty it is. They haven’t turned round.",
  "settle": "The moon took nine hours to cross last night. Ragna slept through all of it. Nobody’s to mention it."
 },
 "silverdeep": {
  "raid": "The gold’s in the yard. Nobody’s killed anybody over it yet. It’s been a day.",
  "settle": "They put an otter in the river last night. I’ve made a list of who cried. It’s the same as the list of who was there."
 }
});
LF.pieces = {
 "40": {
  "place": 0,
  "kind": "weapon",
  "name": "Mist’s Spear",
  "line": "She said she’d no more use for it. She was sitting down when she said it."
 },
 "50": {
  "place": 1,
  "kind": "armour",
  "name": "A Belt of Ribbon",
  "line": "Silk, as wide as a finger. It held a wolf longer than anything has held anything."
 },
 "60": {
  "place": 2,
  "kind": "keepsake",
  "name": "The Nykur’s Halter",
  "line": "Say its name and this is what’s left in your hand."
 },
 "70": {
  "place": 3,
  "kind": "weapon",
  "name": "Half an Oar",
  "line": "Orri’s. The other half went with the other half."
 },
 "80": {
  "place": 4,
  "kind": "armour",
  "name": "Hrym’s Apron",
  "line": "Eleven pockets. They’re all for nails."
 },
 "90": {
  "place": 5,
  "kind": "weapon",
  "name": "Kolbein’s Door-Bar",
  "line": "Good oak, and not a mark on it. He never once used it."
 },
 "100": {
  "place": 0,
  "kind": "keepsake",
  "name": "Blodughadda’s Comb",
  "line": "Whalebone. There’s still some red in it."
 },
 "110": {
  "place": 6,
  "kind": "armour",
  "name": "Asgrim’s Gloves",
  "line": "Worn through at the palms. The stone always won."
 },
 "120": {
  "place": 1,
  "kind": "weapon",
  "name": "Heartwood",
  "line": "It’s the piece that was missing from the middle of her. She says somebody should get the use of it."
 },
 "130": {
  "place": 2,
  "kind": "armour",
  "name": "The Mara’s Blanket",
  "line": "Moss, tucked in at the sides. It weighs nothing at all. I’ve checked."
 },
 "140": {
  "place": 3,
  "kind": "keepsake",
  "name": "A Piece of the Moon",
  "line": "He’d got that much of it. It was stuck in a tooth."
 },
 "150": {
  "place": 4,
  "kind": "weapon",
  "name": "Angrboda’s Ladle",
  "line": "Iron, and as long as an oar. It’s fed wolves."
 },
 "160": {
  "place": 5,
  "kind": "armour",
  "name": "Alvis’s Wedding Coat",
  "line": "Worn once. Nearly."
 },
 "170": {
  "place": 6,
  "kind": "keepsake",
  "name": "The Friend’s Cup",
  "line": "It’s empty. Smell it, and you’ll say something clever."
 },
 "180": {
  "place": 0,
  "kind": "armour",
  "name": "One of Andvari’s Scales",
  "line": "As big as a shield. He says he’s got others."
 },
 "190": {
  "place": 1,
  "kind": "keepsake",
  "name": "Half a Coin",
  "line": "It’s the only half Regin ever got."
 },
 "200": {
  "place": 2,
  "kind": "weapon",
  "name": "Fafnir’s Claw",
  "line": "He turned the gold over with it, a piece at a time. It’s worn very smooth."
 }
};
