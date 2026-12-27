/* Words for what opens at home. Written by tools/take-story.py from the story thread’s files. Change the words there, not here. */
LF.home = {
 "harbour": {
  "name": "The Harbour",
  "boats": [
   {
    "name": "Steinvor’s Kitchen",
    "note": "It was her roof for two winters. It still smells of soup."
   },
   {
    "name": "Two Cousins",
    "note": "Nobody has met the cousins."
   },
   {
    "name": "Not For Sale",
    "note": "It was a gift."
   },
   {
    "name": "Third Time Lucky",
    "note": "There’s a good deal of new wood in it."
   }
  ],
  "opensLine": "The boats are the right way up. Everybody’s gone down to look at the bottoms of them.",
  "out": [
   "{boat} went out on the tide with {hero} in it. {She} waved. I’ve written it down as waving.",
   "{hero} has taken {boat} and a loaf. Back on the next tide."
  ],
  "back": [
   "{boat}’s in. {hero} has {found}, and a sunburn, and nobody can explain the sunburn.",
   "{hero} came home with {found}. {She} says the fish were bigger. They always were.",
   "{boat}’s in, with {found} and more seaweed than {hero} can account for.",
   "{hero} brought back {found}, and a stranger’s hat.",
   "{boat} was gone six hours. {hero} has told me nine hours’ worth. {found}, it comes to."
  ],
  "early": "{boat}’s back early, with exactly what it took out. {hero} says you called.",
  "feather": [
   "There’s a feather in the bottom of {boat}. Somebody had been sitting on the mast.",
   "{boat}’s in, with a feather on the oar bench. Nobody saw it land."
  ]
 },
 "cub": {
  "name": "The Cub",
  "sizes": [
   {
    "name": "A lapful",
    "atMeal": 1,
    "moreHoursAway": 1,
    "line": "He fits in a boot. He’s been in most of them."
   },
   {
    "name": "A benchful",
    "atMeal": 4,
    "moreHoursAway": 2,
    "line": "He’s taken a place on the bench. Hakon’s asked him to move up, and he didn’t."
   },
   {
    "name": "A doorful",
    "atMeal": 8,
    "moreHoursAway": 4,
    "line": "He lies in the doorway now. It’s stopped the draught. Nobody can get in."
   },
   {
    "name": "A roofful",
    "atMeal": 12,
    "moreHoursAway": 6,
    "line": "He’s outgrown the hall. He puts his head in at mealtimes. I’ve moved the lamps."
   }
  ],
  "naming": {
   "asks": "He needs a name. I’ve been calling him Butter, because of what happened to the butter.",
   "default": "Butter",
   "done": "{cub}. I’ve written it in the book, on the page with the people."
  },
  "fed": [
   "{cub} has eaten eleven pieces of silver and a spoon. He looks well on it.",
   "He’s had his silver. He’s looking at my rings.",
   "{cub} says that’s the first thing he’s eaten all day. I’ve got his whole day written down."
  ],
  "full": "He looked at the silver and put his head down. He’s full. I’ve written the date in the book.",
  "home": [
   "{cub} went out for them. He came back with everybody, and somebody’s hat.",
   "{cub} found {hero} asleep under the ship and brought {her} home by the collar.",
   "They’d have stayed out longer. {cub} sat on the map."
  ],
  "gifts": {
   "mark": "{cub}’s brought you three things. Only one of them’s been chewed.",
   "iron": "{cub}’s brought you an anchor. He’s very pleased with it.",
   "boot": "{cub}’s brought you a boot. It’s a left one. That makes {n}.",
   "rightBoot": "{cub}’s brought you a boot. It’s a right one. Nobody knows what to say. There’s a feather in it."
  },
  "afterSettle": "His grandmother says he’s to be in before dark. I’ve explained about the dark."
 },
 "forge": {
  "name": "The Forge",
  "smith": {
   "settle": "Sindri, with eleven more dwarves and Jorunn, who won’t go home.",
   "raid": "Jorunn, on her own anvil, with a book of Sindri’s that she bought at the gate. It’s in his handwriting."
  },
  "opensLine": {
   "settle": "There are twelve dwarves in the yard and they’ve asked who built the smithy. Nobody’s owned up.",
   "raid": "Jorunn has lit the forge. She’s been hitting things since supper. She’s very happy."
  },
  "quench": [
   {
    "id": "sea",
    "name": "In the sea",
    "does": "Keen. It hits harder.",
    "line": "It went in screaming. It came out with an edge on it."
   },
   {
    "id": "snow",
    "name": "In snow",
    "does": "Stubborn. Whoever has it can take more.",
    "line": "It took all night to cool. It won’t be hurried now."
   },
   {
    "id": "soup",
    "name": "In soup",
    "does": "Impatient. The Oath comes round sooner.",
    "line": "That was Bersi’s soup. It couldn’t get out fast enough."
   }
  ],
  "asks": "It wants a name. Things that have a name get looked after.",
  "suggestions": [
   "Leg-Biter",
   "Good Morning",
   "The Last Word",
   "Mother-in-Law",
   "Ask Nicely",
   "Second Opinion",
   "Not Yours",
   "Sorry",
   "Wait Here",
   "Cold Supper",
   "Grandmother",
   "Half Price",
   "The Neighbours",
   "Bad News",
   "Mind Your Head",
   "Old Friend",
   "Quiet Now",
   "Nine Winters",
   "Thirty-One",
   "Butter Knife"
  ],
  "named": [
   "{thing}. I’ve written it in the book, on the page with the people.",
   "{thing}. {hero} has said it four times now. Louder each time."
  ],
  "lines": [
   "{hero} did for {n} of them with {thing}. I had to write that with a straight face.",
   "There’s a notch in {thing}. {hero} knows which one it was.",
   "{hero} dropped {thing} in the river, went in after it, and came out with it and a fish.",
   "{hero} and {thing} came home last, both dented, both pleased.",
   "{hero} has asked me to write that it was {thing} who did it.",
   "Somebody asked {hero} what it was called. {She} said {thing}. They ran."
  ]
 },
 "giant": {
  "name": "Utgard",
  "rule": "Ninety seconds, and a new one every week. Nobody’s ever won. Go as often as you like, and I’ll write down the best one.",
  "opens": {
   "id": "the_gate",
   "where": "The road",
   "lines": [
    [
     "*",
     "There’s a gate across the road that wasn’t there yesterday. Ragna leans right back, and she still can’t see the top of it."
    ],
    [
     "The Host",
     "One of us comes out each week, for ninety seconds. You won’t win. Thor didn’t, and he tried three times in one evening."
    ],
    [
     "Ragna",
     "Then why would we bother?"
    ],
    [
     "The Host",
     "We still talk about how well he did."
    ],
    [
     "*",
     "He looks past them, down the road."
    ],
    [
     "The Host",
     "Is he not with you?"
    ],
    [
     "Jorunn",
     "No."
    ]
   ]
  },
  "giants": [
   {
    "id": "skrymir",
    "name": "Skrymir",
    "look": "jotunn",
    "before": "He’s asleep. Thor hit him on the head with the hammer, and he asked if that was a leaf. Mind out when he turns over.",
    "best": "He’s asked if that was an acorn."
   },
   {
    "id": "logi",
    "name": "Logi",
    "look": "charcoalman",
    "before": "He ate the meat, the bones and the trough they came in. He’s looking at the board.",
    "best": "He’s stopped chewing. I’ve written down the time."
   },
   {
    "id": "hugi",
    "name": "Hugi",
    "look": "stormbound",
    "before": "There’s nothing quicker. I knew one whose name was two letters longer. He went out one morning and didn’t come back.",
    "best": "He had to look round to see where you were."
   },
   {
    "id": "cat",
    "name": "The Grey Cat",
    "look": "sitter",
    "before": "They say it’s a cat. Thor got one paw off the floor, and the whole room went quiet.",
    "best": "It’s had to move a paw. It won’t forget it."
   },
   {
    "id": "elli",
    "name": "Elli",
    "look": "ironwife",
    "before": "She’s the old nurse. Thor went down on one knee to her. Everybody does, in the end.",
    "best": "She says you’re holding up very well."
   },
   {
    "id": "host",
    "name": "The Host",
    "look": "jotunn",
    "before": "He says you’ve met. He was asleep at the time.",
    "best": "He says if he’d known, he’d never have let you in."
   }
  ],
  "results": {
   "first": [
    "That’s the first number on the gate. It’s your best. It’s also your worst."
   ],
   "best": [
    "That’s the best you’ve done. They’ve all gone in to talk about it.",
    "Somebody behind the gate has stopped laughing.",
    "They’ve written the new number on the gate. You’ll need a ladder to read it."
   ],
   "same": [
    "Ninety seconds. The gate’s still there, and so are you.",
    "They’ve seen you do better. So have I. I’ve got the number.",
    "Not your best. Your best is still written on the gate."
   ],
   "down": [
    "On your backs in {seconds} seconds. They do a very good breakfast.",
    "{seconds} seconds. They helped you up, and they were very nice about it.",
    "{seconds} seconds. Move somebody and go again. Nobody’s counting but me."
   ]
  }
 },
 "book": {
  "name": "Kraka’s Book",
  "opens": "I’ve sewn the pages into a book. It holds thirty, and then I scrape the oldest one clean. Star a page and I’ll leave it alone.",
  "starred": "That one stays. I’ve told the knife.",
  "unstarred": "Back with the others, then. I’ve told the knife that as well.",
  "empty": "Nothing’s starred yet. Star a page, and the knife can’t have it.",
  "share": "This makes a picture of the page. Any names you’ve typed are on it too.",
  "foot": "From Kraka’s book. She counted twice."
 },
 "shop": {
  "name": "Kraka’s Stall",
  "top": "Everything on this stall costs real money. You can get to the end without any of it. I’ve counted it both ways.",
  "ring": "While you wear it, they can stay out two hours longer, the sun comes up twice a day, and I’ll have eight marks ready the first time you look in each day.",
  "ringPlain": "Time away pays for two more hours. A second Wolf’s Hour every day. Eight marks with your first return of the day.",
  "ringSmall": "A subscription, {price} a month. It renews every month until you cancel it in your {store} account. You don’t need it to play. Marks you’ve already had stay yours.",
  "ringManage": "Manage or cancel",
  "four": "Hakon, Skeggi, Eldrid and Groa together: a table, an axe, a pot of tar and a garden. Three verses each, and that’s two stars.",
  "heroes": "You see who it is before you pay. Each one brings three verses, and three verses make two stars.",
  "feathers": "Feathers are never for sale. You earn them by playing. I should know, they’re mine.",
  "thanks": "Thank you. That keeps our fire going as well.",
  "plainCancelled": "Nothing was paid, and nothing has changed.",
  "restored": "I had it written down. It’s all back where it was.",
  "restoredAlready": "It’s all here already. I’ve counted.",
  "restoredNone": "I’ve been through every page twice. Nothing’s been bought with this store account.",
  "plainNoHeroes": "There are no heroes for sale here. They come when you burn a feather."
 },
 "shelf": {
  "name": "The Shelf",
  "opens": "I’ve put up a shelf by the door, for what the river doesn’t want.",
  "hint": "There’s something in the water by the ship. Tap it, and they’ll fish it out.",
  "full": "Twenty-four. The shelf’s full, and I’ve asked the river to stop.",
  "empty": "Nothing here yet. I’ve dusted the place for it.",
  "missed": "It’s still in the water by {stop}.",
  "halls": {
   "fellsend": {
    "six": "That’s six. The river’s got nothing else of ours.",
    "things": [
     {
      "id": "horse",
      "stop": 8,
      "name": "A wooden horse",
      "line": "One leg’s newer than the other three. Somebody sat up late over that.",
      "settle": "A man from Fellsend is very glad about the horse. He’s fifty-one, and he’s asked me to leave him out of it."
     },
     {
      "id": "whistle",
      "stop": 17,
      "name": "A bone whistle",
      "line": "It’s for calling a dog. I blew it, and what answered wasn’t a dog."
     },
     {
      "id": "skate",
      "stop": 23,
      "name": "One bone skate",
      "line": "It’s cut from a horse’s shin, and there’s only the one. The ice up there is covered in circles."
     },
     {
      "id": "king",
      "stop": 28,
      "name": "The king from a board game",
      "line": "Somebody’s bitten him. They were losing."
     },
     {
      "id": "spoon",
      "stop": 37,
      "name": "A spoon",
      "line": "It says SIGNY along the handle. So there’s somebody up there eating with her fingers.",
      "settle": "Signy’s one of the twelve from Fellsend. She eats with it and puts it back, and she’s counted the rest of ours.",
      "raid": "It says SIGNY along the handle. Nobody here’s called Signy."
     },
     {
      "id": "candle",
      "stop": 47,
      "name": "A candle end",
      "line": "It’s as long as my thumbnail. They’d been saving it.",
      "settle": "They were saving it for the end of the winter. They’ve asked me to go on saving it."
     }
    ]
   },
   "keelroof": {
    "six": "That’s six. The sea doesn’t give things back, so I’ve had it witnessed.",
    "things": [
     {
      "id": "scoop",
      "stop": 7,
      "name": "A bailing scoop",
      "line": "It’s for getting the water out of a boat. There’s a hole in it. That’s the whole story."
     },
     {
      "id": "vane",
      "stop": 17,
      "name": "A gilded vane",
      "line": "It’s off the top of a mast, and it turns when there isn’t any wind. I’ve put a nail through it."
     },
     {
      "id": "queen",
      "stop": 27,
      "name": "A queen",
      "line": "She’s walrus tooth, and she’s holding her face in one hand. She saw the king’s last move."
     },
     {
      "id": "shoe",
      "stop": 37,
      "name": "A shoe",
      "line": "It was wet when we got it out, and it’s still wet. I’ve stood it in a bowl.",
      "settle": "It dried out by itself, the morning the tide came back. I’ve kept the bowl.",
      "raid": "There are four hundred and nine more on the sand. I’ve tried it against every one."
     },
     {
      "id": "collar",
      "stop": 43,
      "name": "A dog’s collar",
      "line": "There was a name on it. He’s chewed it off himself.",
      "settle": "The dog came in off the boats, went along the whole shelf, and put his head through it. He hangs it up at night.",
      "raid": "I’ve put it at the end nearest the door. Nobody’s come in for it."
     },
     {
      "id": "plate",
      "stop": 46,
      "name": "A plate",
      "line": "It’s got Thyra’s name on the rim. Nobody’s ever eaten off it, and nobody’s going to.",
      "settle": "It’s got Thyra’s name on the rim. She has her herring off it now. She says it’d be a waste.",
      "raid": "It’s got Thyra’s name on the rim. She’s turned it to the wall."
     }
    ]
   },
   "brightholt": {
    "six": "That’s six. The wood’s been through its pockets.",
    "things": [
     {
      "id": "stick",
      "stop": 7,
      "name": "A stick with runes on it",
      "line": "GYDA SAYS YOU’RE TO COME HOME. Four men have read it and gone red. Ragna’s read it twice."
     },
     {
      "id": "mitten",
      "stop": 16,
      "name": "The other red mitten",
      "line": "It goes with the one on the tree, and it’s been darned in the same place.",
      "settle": "The Ironwives have knitted a new pair. Bersi sleeps in one of them.",
      "raid": "It goes with the one on the tree. There isn’t a tree now."
     },
     {
      "id": "top",
      "stop": 23,
      "name": "A spinning top",
      "line": "I gave it a spin, to see. Two hundred and eleven turns, and nobody woke up."
     },
     {
      "id": "cap",
      "stop": 27,
      "name": "A nightcap",
      "line": "We got it out of a river in the middle of winter, and it was warm."
     },
     {
      "id": "pail",
      "stop": 36,
      "name": "A small pail",
      "line": "The moon’s in it. I’ve tipped it out twice, and it’s still in it."
     },
     {
      "id": "lantern",
      "stop": 46,
      "name": "A lantern, number fifty-one",
      "line": "Vigdis hung fifty. This one’s small, and it isn’t her writing.",
      "settle": "Vigdis hung fifty. Tove made this one. She says it was a hint.",
      "raid": "Vigdis hung fifty. This one’s small. Nobody’s told her whose writing it is."
     }
    ]
   },
   "silverdeep": {
    "six": "That’s six, and nobody’s charged us for one of them. I’ve checked twice.",
    "things": [
     {
      "id": "token",
      "stop": 6,
      "name": "A toll token",
      "line": "GOOD FOR ONE PERSON, IN. It doesn’t mention out."
     },
     {
      "id": "hammer",
      "stop": 17,
      "name": "Thor’s hammer, very small",
      "line": "Somebody’s made this one with the handle right.",
      "settle": "Sindri’s seen it. He didn’t say whose it was. He’s asked if it could go at the back."
     },
     {
      "id": "weight",
      "stop": 26,
      "name": "A lead weight",
      "line": "It says HONEST on the bottom. I weighed it. It is."
     },
     {
      "id": "map",
      "stop": 33,
      "name": "The only map",
      "line": "That’s what it says at the top. It’s the tenth one I’ve seen."
     },
     {
      "id": "glove",
      "stop": 37,
      "name": "A gold glove",
      "line": "It was leather once. I looked inside before I put it up."
     },
     {
      "id": "fish",
      "stop": 43,
      "name": "A wooden fish",
      "line": "There are tooth marks in it. They’re small, and they’re all by the tail.",
      "settle": "They put it in the river with him. It was on our jetty in the morning, so here it is.",
      "raid": "There are tooth marks in it. Nobody can say whose."
     }
    ]
   }
  }
 }
};
