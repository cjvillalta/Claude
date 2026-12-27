/* Short scenes. n is the cairn, when is before or after its fight, or settle, raid or end once the hall is won. Each line is [who, words], and * is what everyone sees. Written by tools/take-story.py from the story thread’s files. Change the words there, not here. */
LF.scenes = {
 "fellsend": [
  {
   "id": "prologue",
   "n": 1,
   "when": "before",
   "where": "Vaka",
   "lines": [
    [
     "*",
     "Vaka. Eight cold lamps over the door, and one fire."
    ],
    [
     "Kraka",
     "There you are. You let it get low."
    ],
    [
     "Kraka",
     "Nine halls had a fire when the gods died. One goes out every midwinter. Never two. Never none."
    ],
    [
     "Kraka",
     "Eight winters. Eight halls. I’m good at counting, Firekeeper. So are you."
    ],
    [
     "Kraka",
     "Fellsend went last. You could see its light from this door until a year ago."
    ],
    [
     "Ragna",
     "I can still see where it was."
    ],
    [
     "Ragna",
     "Fifty cairns up the water. I’ll take a coal from your fire and put it in their hearth."
    ],
    [
     "Kraka",
     "And then?"
    ],
    [
     "Ragna",
     "Then there’s two of us. Let’s see the winter count that."
    ],
    [
     "*",
     "You put the coal in her pot with your bare hands. Nobody says anything about it."
    ]
   ]
  },
  {
   "id": "first_drowned",
   "n": 1,
   "when": "before",
   "where": "The Tail",
   "after": "prologue",
   "lines": [
    [
     "Ragna",
     "They’re not coming for me. They’re looking at the coal."
    ]
   ]
  },
  {
   "id": "bersi_joins",
   "n": 3,
   "when": "before",
   "where": "The Tail",
   "joins": "bersi",
   "lines": [
    [
     "*",
     "Something under the folded sail coughs."
    ],
    [
     "Ragna",
     "I told you to stay by the fire."
    ],
    [
     "Bersi",
     "You did. I’ve looked into it, and you can’t."
    ],
    [
     "Ragna",
     "Can’t what?"
    ],
    [
     "Bersi",
     "Tell me. The law takes three summers to say out loud. Nobody’s heard it in nine years. Strictly speaking, nobody can tell anybody anything."
    ],
    [
     "Ragna",
     "You’ve one hand, Bersi."
    ],
    [
     "Bersi",
     "It’s the one with the shield in it."
    ]
   ]
  },
  {
   "id": "thyra_joins",
   "n": 6,
   "when": "before",
   "where": "The Tail",
   "joins": "thyra",
   "lines": [
    [
     "*",
     "A woman is hooking drowned men out of a hole in the ice. She looks at each one and lays him down straight."
    ],
    [
     "Thyra",
     "Not mine."
    ],
    [
     "Thyra",
     "Ragna."
    ],
    [
     "Ragna",
     "Thyra. You got old."
    ],
    [
     "Thyra",
     "You didn’t get any nicer."
    ],
    [
     "Thyra",
     "Thirty-one went in. I’ve put thirty back to bed. Ogmund’s still got my ship."
    ],
    [
     "Thyra",
     "You still counting yours?"
    ],
    [
     "Ragna",
     "Forty."
    ],
    [
     "Thyra",
     "Still forty?"
    ],
    [
     "Ragna",
     "Still forty."
    ]
   ]
  },
  {
   "id": "ogmund_before",
   "n": 10,
   "when": "before",
   "where": "The Tail",
   "lines": [
    [
     "Thyra",
     "That’s my ship he’s steering."
    ],
    [
     "Thyra",
     "Ogmund. Ogmund, we’ve landed."
    ]
   ]
  },
  {
   "id": "ogmund_after",
   "n": 10,
   "when": "after",
   "where": "The Tail",
   "lines": [
    [
     "Thyra",
     "You can let go now. I’ve got her."
    ],
    [
     "Thyra",
     "That’s thirty-one."
    ],
    [
     "Ragna",
     "What’ll you do now?"
    ],
    [
     "Thyra",
     "I don’t know. I’d never got as far as thirty-one. What do people do in the mornings?"
    ],
    [
     "Ragna",
     "There aren’t any mornings."
    ],
    [
     "Thyra",
     "Good. I’d be no use at it."
    ],
    [
     "*",
     "She kicks the ice off the steering oar. The ship moves."
    ],
    [
     "Bersi",
     "What’s she called?"
    ],
    [
     "Thyra",
     "Home Before Dark."
    ],
    [
     "Ragna",
     "It got dark, Thyra."
    ],
    [
     "Thyra",
     "I noticed."
    ]
   ]
  },
  {
   "id": "yrsa_joins",
   "n": 11,
   "when": "before",
   "where": "The Hackles",
   "joins": "yrsa",
   "lines": [
    [
     "*",
     "A wolf-coat falls over with somebody else’s arrow in him."
    ],
    [
     "Yrsa",
     "That’s mine. So’s the next one. You can have the one after."
    ],
    [
     "Ragna",
     "Come down."
    ],
    [
     "Yrsa",
     "Come up."
    ],
    [
     "Yrsa",
     "There’s a wolf on this ridge that used to belong to Odin. I’ve been after him three winters. You’re loud, you’re all in one boat, and one of you is singing."
    ],
    [
     "Thyra",
     "That was me."
    ],
    [
     "Yrsa",
     "It was nearly good."
    ],
    [
     "*",
     "She sees who’s holding the shield."
    ],
    [
     "Yrsa",
     "Lawspeaker."
    ],
    [
     "Bersi",
     "Yrsa. I remember all of it."
    ],
    [
     "Yrsa",
     "Eleven pieces of silver. Do you remember that?"
    ],
    [
     "Bersi",
     "Yes."
    ],
    [
     "Yrsa",
     "I’ll sit in the bow. I don’t want to have to look at him."
    ]
   ]
  },
  {
   "id": "trees_stand",
   "n": 15,
   "when": "before",
   "where": "The Hackles",
   "lines": [
    [
     "Thyra",
     "I’ve never seen trees do that."
    ],
    [
     "Yrsa",
     "They lie flat most days. They stood up when you lot came."
    ]
   ]
  },
  {
   "id": "geri_before",
   "n": 20,
   "when": "before",
   "where": "The Hackles",
   "lines": [
    [
     "*",
     "He’s as tall as a house, and every rib shows. There’s a silver collar on him."
    ],
    [
     "Yrsa",
     "Three winters I’ve tracked him. Nobody told me he was old."
    ]
   ]
  },
  {
   "id": "geri_after",
   "n": 20,
   "when": "after",
   "where": "The Hackles",
   "lines": [
    [
     "Bersi",
     "Odin fed two wolves off his own plate, every night. It’s nine years since anybody laid that table."
    ],
    [
     "Yrsa",
     "I didn’t ask you."
    ],
    [
     "Yrsa",
     "Has anybody got any meat?"
    ],
    [
     "Ragna",
     "You said he was yours."
    ],
    [
     "Yrsa",
     "He is. Has anybody got any meat?"
    ],
    [
     "*",
     "The old wolf takes it out of her hand, carefully, as if there were still somebody to be polite to."
    ],
    [
     "Yrsa",
     "If anyone asks, he bit me."
    ]
   ]
  },
  {
   "id": "dagny_joins",
   "n": 21,
   "when": "before",
   "where": "The Ribs",
   "joins": "dagny",
   "lines": [
    [
     "*",
     "A woman backs out of a grave mound, closes the door behind her and locks it."
    ],
    [
     "Dagny",
     "Sorry. They’re light sleepers."
    ],
    [
     "Ragna",
     "Who are you?"
    ],
    [
     "Dagny",
     "Dagny. I look after the dead. You’re standing on several."
    ],
    [
     "Bersi",
     "Are you alive?"
    ],
    [
     "Dagny",
     "On this side."
    ],
    [
     "Dagny",
     "I went to Hel, nine winters ago. I knocked. Nobody was in. So I took the keys."
    ],
    [
     "Yrsa",
     "And what do they open?"
    ],
    [
     "Dagny",
     "One door. Once."
    ],
    [
     "*",
     "Nobody says anything."
    ],
    [
     "Dagny",
     "That’s usually when people go quiet. Is that a longfire? May I sit next to it? I can only feel it on the left."
    ]
   ]
  },
  {
   "id": "roll_call",
   "n": 25,
   "when": "before",
   "where": "The Ribs",
   "lines": [
    [
     "*",
     "The dead are standing in line, as if somebody had called the roll."
    ],
    [
     "Ragna",
     "Ketil. Asa. Old Finn. The other Finn."
    ],
    [
     "*",
     "She says every name. They lie down as she gets to them."
    ],
    [
     "Ragna",
     "Thirty-nine."
    ],
    [
     "*",
     "There’s a gap in the line, about as wide as one person."
    ]
   ]
  },
  {
   "id": "audun_before",
   "n": 30,
   "when": "before",
   "where": "The Ribs",
   "lines": [
    [
     "Audun",
     "Are you the one they sent? I’ve been ready for some time."
    ],
    [
     "Ragna",
     "Who did they say would come?"
    ],
    [
     "Audun",
     "Somebody in a feather cloak."
    ],
    [
     "*",
     "Everybody looks at Ragna’s cloak."
    ],
    [
     "Audun",
     "I was told to expect a test. I’d hate to be let in out of pity."
    ]
   ]
  },
  {
   "id": "audun_after",
   "n": 30,
   "when": "after",
   "where": "The Ribs",
   "lines": [
    [
     "Audun",
     "Was that all right?"
    ],
    [
     "Ragna",
     "That was very good. Your seat’s this way, my lord. Take my arm."
    ],
    [
     "*",
     "It’s a flat stone and a horn of bad beer."
    ],
    [
     "Audun",
     "It’s just as they said."
    ],
    [
     "*",
     "One by one, the others come and sit down in the snow."
    ],
    [
     "Dagny",
     "That’s the most people I’ve seen go quietly in nine years."
    ]
   ]
  },
  {
   "id": "jorunn_joins",
   "n": 31,
   "when": "before",
   "where": "The Throat",
   "joins": "jorunn",
   "lines": [
    [
     "*",
     "A big woman with a hammer walks out of the fog."
    ],
    [
     "Jorunn",
     "Did you shout?"
    ],
    [
     "Ragna",
     "No."
    ],
    [
     "Jorunn",
     "Somebody did. There. Hear it? I’ve been walking towards that for six days."
    ],
    [
     "Yrsa",
     "Why?"
    ],
    [
     "Jorunn",
     "Because they’re shouting."
    ],
    [
     "Jorunn",
     "You’re all frozen. Come here."
    ],
    [
     "*",
     "She hugs everyone on the ship. It takes a while."
    ],
    [
     "Yrsa",
     "Does she do that to everyone?"
    ],
    [
     "Dagny",
     "She did both sides. Nobody does both sides."
    ]
   ]
  },
  {
   "id": "eleven",
   "n": 35,
   "when": "before",
   "where": "The Throat",
   "lines": [
    [
     "Thyra",
     "In for eleven. Out for eleven. I’ve never met a wind that kept time."
    ],
    [
     "Bersi",
     "Who named this river?"
    ],
    [
     "Thyra",
     "Nobody. It’s always been the Hope."
    ],
    [
     "Bersi",
     "No. Somebody named it."
    ]
   ]
  },
  {
   "id": "mist_before",
   "n": 40,
   "when": "before",
   "where": "The Throat",
   "lines": [
    [
     "*",
     "Somebody is calling from the top of the gorge. “Here! He’s here! Down here!”"
    ],
    [
     "Jorunn",
     "That’s her. We heard you!"
    ],
    [
     "Mist",
     "No further. He’s still in there. I can hear him talking."
    ],
    [
     "Jorunn",
     "You were calling for help."
    ],
    [
     "Mist",
     "I was calling for him. I brought him his horn. He hadn’t finished. I’ve kept it level."
    ]
   ]
  },
  {
   "id": "mist_after",
   "n": 40,
   "when": "after",
   "where": "The Throat",
   "lines": [
    [
     "*",
     "The horn tips. It’s only a mouthful. It runs away between the stones."
    ],
    [
     "Mist",
     "Oh."
    ],
    [
     "Jorunn",
     "I heard you. I’m sorry it took so long."
    ],
    [
     "Mist",
     "Nine years. Nobody came."
    ],
    [
     "Jorunn",
     "I know. I came."
    ],
    [
     "Mist",
     "You’ll want to be quiet after this. He’s a light sleeper."
    ],
    [
     "Ragna",
     "Who, Odin?"
    ],
    [
     "Mist",
     "No."
    ]
   ]
  },
  {
   "id": "the_map",
   "n": 41,
   "when": "before",
   "where": "Vaka",
   "special": "The river map pulls back here. See story/river/river-route.md.",
   "lines": [
    [
     "Kraka",
     "There. The whole road on one skin. Nobody’s done it before."
    ],
    [
     "Kraka",
     "The Tail. The Hackles. The Ribs. The Throat. Fellsend, in among the Teeth."
    ],
    [
     "*",
     "Her pen stops."
    ],
    [
     "Kraka",
     "Firekeeper. Come and look at this."
    ],
    [
     "Kraka",
     "They passed the Throat an hour ago."
    ],
    [
     "Kraka",
     "Feed the fire. It’s the only thing either of us can do from here."
    ]
   ]
  },
  {
   "id": "torfi",
   "n": 45,
   "when": "before",
   "where": "Fellsend",
   "lines": [
    [
     "*",
     "Twelve people round a very small fire."
    ],
    [
     "Torfi",
     "You’ll be wanting to see the gorge. Everybody does. It’s warm."
    ],
    [
     "Ragna",
     "We’ve seen it."
    ],
    [
     "Torfi",
     "And came out?"
    ],
    [
     "Dagny",
     "How many did you send in?"
    ],
    [
     "Torfi",
     "We never hurt anyone."
    ],
    [
     "Dagny",
     "That isn’t what I asked."
    ],
    [
     "Torfi",
     "Thirty-four. It kept the mountain quiet. There were two hundred of us, and then there were twelve. What would you have done?"
    ],
    [
     "Yrsa",
     "I took eleven pieces of silver, once. Don’t ask me."
    ]
   ]
  },
  {
   "id": "fenrir_before",
   "n": 50,
   "when": "before",
   "where": "Fellsend",
   "lines": [
    [
     "*",
     "The mountain opens one eye."
    ],
    [
     "Bersi",
     "Don’t run. He’s been lied to by experts."
    ],
    [
     "Bersi",
     "That pillar’s a sword. They put it there so he couldn’t close his mouth. And then they stood round and laughed."
    ],
    [
     "Fenrir",
     "I swallowed your All-Father whole. I had to. There was a sword in the way."
    ],
    [
     "Fenrir",
     "Nine years, and he hasn’t stopped talking."
    ],
    [
     "Fenrir",
     "Well? Finish it, or say something new."
    ]
   ]
  },
  {
   "id": "fenrir_after",
   "n": 50,
   "when": "after",
   "where": "Fellsend",
   "lines": [
    [
     "Bersi",
     "You were told that if you couldn’t break it, you’d be untied."
    ],
    [
     "Fenrir",
     "I was told it was a game."
    ],
    [
     "Bersi",
     "I can’t undo it. I can take the sword out."
    ],
    [
     "Fenrir",
     "And how would I know which way you meant to push it?"
    ],
    [
     "*",
     "Bersi puts his hand in the wolf’s mouth."
    ],
    [
     "Bersi",
     "Same as last time."
    ],
    [
     "Fenrir",
     "The last one was lying. He knew it, too. That’s why it was him."
    ],
    [
     "Fenrir",
     "And you? What was the last lie you told with a hand on it?"
    ],
    [
     "Bersi",
     "Her father. He was shot in the back. I knew it. I let it be called a fair fight, because the man had sixty spears."
    ],
    [
     "Bersi",
     "I didn’t lose the other hand in the battle. I took it off."
    ],
    [
     "*",
     "Yrsa has an arrow on the wolf’s eye."
    ]
   ]
  },
  {
   "id": "settle",
   "n": 50,
   "when": "settle",
   "where": "Fellsend",
   "lines": [
    [
     "*",
     "The raven says one word. Settle."
    ],
    [
     "Yrsa",
     "That’s his debt. Not yours. You and I aren’t finished."
    ],
    [
     "Bersi",
     "No."
    ],
    [
     "Jorunn",
     "Hold still. Both of you."
    ],
    [
     "*",
     "One blow. The sword comes out. The wolf closes his mouth on Bersi’s hand."
    ],
    [
     "*",
     "Then he opens it, and it’s morning."
    ],
    [
     "Fenrir",
     "You’ve still got your hand."
    ],
    [
     "Bersi",
     "So I have."
    ],
    [
     "Fenrir",
     "Count it again when you’re home. I’d like it to be a story."
    ],
    [
     "Thyra",
     "So that’s a morning. What do we do with it?"
    ],
    [
     "Fenrir",
     "An hour a day. Any longer and he’ll climb out."
    ]
   ]
  },
  {
   "id": "raid",
   "n": 50,
   "when": "raid",
   "where": "Fellsend",
   "lines": [
    [
     "*",
     "The raven says one word. Raid."
    ],
    [
     "*",
     "Yrsa shoots. The jaws close on the sword, and it holds. That’s the only reason Bersi has a hand."
    ],
    [
     "*",
     "They cut the sun out. It goes up crooked, about as high as a barn, and stays for an hour."
    ],
    [
     "Bersi",
     "He’d have let us."
    ],
    [
     "Yrsa",
     "You don’t get to say that to me."
    ],
    [
     "*",
     "In the morning there’s one set of footprints leading out of the ribs. Nobody had gone in."
    ]
   ]
  },
  {
   "id": "the_hearthstone",
   "n": 50,
   "when": "end",
   "where": "Fellsend",
   "lines": [
    [
     "*",
     "At Vaka, one of the eight lamps over the door lights itself."
    ],
    [
     "*",
     "In the cold hearth at Fellsend, under the ash, the last keeper has carved four words."
    ],
    [
     "*",
     "I GAVE IT BACK."
    ],
    [
     "Ragna",
     "Gave what back?"
    ],
    [
     "Thyra",
     "Back to who?"
    ],
    [
     "Kraka",
     "It says ‘I gave it back.’ Halla wrote it. That’s all I’m going to tell you about it."
    ]
   ]
  },
  {
   "id": "two_women",
   "n": 50,
   "when": "end",
   "where": "A hill, a long way off",
   "after": "the_hearthstone",
   "lines": [
    [
     "The woman with the lamp",
     "Two."
    ],
    [
     "The woman with the lamp",
     "Oh, no. It was nearly over."
    ],
    [
     "The woman with the spear",
     "That’ll be Ragna."
    ],
    [
     "The woman with the lamp",
     "You know her?"
    ],
    [
     "The woman with the spear",
     "I was number forty."
    ]
   ]
  }
 ],
 "keelroof": [
  {
   "id": "landfast",
   "n": 51,
   "when": "before",
   "where": "The Landfast",
   "lines": [
    [
     "*",
     "The river runs out into the sea, and the sea is solid. There’s one dark channel through it, and the ship is in it."
    ],
    [
     "*",
     "Forty-one boats lie upside down on the ice, with a chimney through each."
    ],
    [
     "A voice under a boat",
     "If you’re dead, it’s straight on."
    ],
    [
     "Ragna",
     "We’re not dead."
    ],
    [
     "A voice under a boat",
     "Then you’d better come in. It’s only the living out here."
    ],
    [
     "Ragna",
     "Why aren’t you in your own hall?"
    ],
    [
     "Steinvor",
     "It’s full."
    ],
    [
     "Ragna",
     "Full of what?"
    ],
    [
     "Steinvor",
     "Guests."
    ]
   ]
  },
  {
   "id": "the_boom",
   "n": 55,
   "when": "before",
   "where": "The Landfast",
   "lines": [
    [
     "Yrsa",
     "What’s that noise?"
    ],
    [
     "Thyra",
     "Ice."
    ],
    [
     "*",
     "It booms again, nearer, and then somewhere else."
    ],
    [
     "Thyra",
     "That wasn’t ice."
    ]
   ]
  },
  {
   "id": "nykur_before",
   "n": 60,
   "when": "before",
   "where": "The Landfast",
   "lines": [
    [
     "*",
     "A grey horse is standing by the water with its head down, as if somebody had left it there."
    ],
    [
     "Thyra",
     "Nobody get on the horse."
    ],
    [
     "Jorunn",
     "It looks tired."
    ],
    [
     "Thyra",
     "Look at its feet."
    ],
    [
     "*",
     "They’re on backwards."
    ]
   ]
  },
  {
   "id": "nykur_after",
   "n": 60,
   "when": "after",
   "where": "The Landfast",
   "lines": [
    [
     "Bersi",
     "It’s a nykur. They can’t bear to hear it said."
    ],
    [
     "*",
     "At the word it throws up its head, goes down through the ice and doesn’t come back."
    ],
    [
     "Thyra",
     "You knew that the whole time?"
    ],
    [
     "Bersi",
     "Nobody asked for an opinion."
    ]
   ]
  },
  {
   "id": "two_notes",
   "n": 61,
   "when": "before",
   "where": "Vaka",
   "lines": [
    [
     "Kraka",
     "Keelroof has a light in it. They can see it from the ship."
    ],
    [
     "*",
     "Over the door at Vaka, Keelroof’s lamp is still dark."
    ],
    [
     "Kraka",
     "Keelroof’s lamp is out. I’ve written both."
    ]
   ]
  },
  {
   "id": "stand_down",
   "n": 65,
   "when": "before",
   "where": "The Standing Sea",
   "lines": [
    [
     "*",
     "A ship hangs halfway down a wave. The crew are bailing, and shouting orders at each other."
    ],
    [
     "Thyra",
     "Stand down. It’s over."
    ],
    [
     "A drowned captain",
     "Who says?"
    ],
    [
     "Thyra",
     "It stopped nine years ago."
    ],
    [
     "A drowned captain",
     "Nobody told us."
    ],
    [
     "Thyra",
     "I’m telling you."
    ],
    [
     "*",
     "One by one they put down their buckets."
    ]
   ]
  },
  {
   "id": "orri_before",
   "n": 70,
   "when": "before",
   "where": "The Standing Sea",
   "lines": [
    [
     "*",
     "Half a boat comes out of the fog, front end only. A man is rowing it, and shouting the one name he’s been shouting for nine years."
    ],
    [
     "Thyra",
     "Oh, for pity’s sake."
    ],
    [
     "Ragna",
     "You know him?"
    ],
    [
     "Thyra",
     "I’m married to him."
    ]
   ]
  },
  {
   "id": "orri_after",
   "n": 70,
   "when": "after",
   "where": "The Standing Sea",
   "lines": [
    [
     "Thyra",
     "Nine years, Orri. I told you it was only half a boat when you bought it."
    ],
    [
     "Orri",
     "I’ve been looking for you."
    ],
    [
     "Thyra",
     "I know. I’m here. You found me. You can stop."
    ],
    [
     "*",
     "He lays the oar across his knees, the way you do when you’ve come in."
    ],
    [
     "Ragna",
     "Are you all right?"
    ],
    [
     "Thyra",
     "I’ve been a widow twice. I know where everything is."
    ]
   ]
  },
  {
   "id": "the_bottom",
   "n": 71,
   "when": "before",
   "where": "Low Water",
   "lines": [
    [
     "*",
     "The sea has gone out. All of it. The river’s still running, along the bottom, between the wrecks."
    ],
    [
     "Yrsa",
     "What’s the wall for?"
    ],
    [
     "Bersi",
     "It isn’t for anything."
    ],
    [
     "Yrsa",
     "Somebody built it."
    ],
    [
     "Bersi",
     "No."
    ]
   ]
  },
  {
   "id": "nine_steps",
   "n": 75,
   "when": "before",
   "where": "Low Water",
   "lines": [
    [
     "*",
     "Nine footprints in the sea floor, each as long as a boat. There isn’t a tenth."
    ],
    [
     "Jorunn",
     "These are his."
    ],
    [
     "*",
     "She walks in them, one to the next. She has to jump."
    ],
    [
     "Ragna",
     "He got nine steps."
    ],
    [
     "Jorunn",
     "That’s nine more than he had to."
    ],
    [
     "*",
     "Where the tenth would be, two goats are waiting. One of them is lame."
    ],
    [
     "Jorunn",
     "Oh, look at you."
    ]
   ]
  },
  {
   "id": "hrym_before",
   "n": 80,
   "when": "before",
   "where": "Low Water",
   "lines": [
    [
     "*",
     "A shipyard on the sea floor, with one ship on the stocks. It’s beautiful. It isn’t made of wood."
    ],
    [
     "Hrym",
     "Hold out your hands, all of you. I’m eleven planks short."
    ],
    [
     "Bersi",
     "You can have this one. The other’s gone."
    ]
   ]
  },
  {
   "id": "hrym_after",
   "n": 80,
   "when": "after",
   "where": "Low Water",
   "lines": [
    [
     "Thyra",
     "It’s a good ship."
    ],
    [
     "Hrym",
     "It’s the best I’ve built. The first one went out, and nobody came back to say how it did."
    ],
    [
     "Thyra",
     "What’s this one for?"
    ],
    [
     "Hrym",
     "Nobody’s said."
    ],
    [
     "Thyra",
     "Can you work in wood?"
    ],
    [
     "Hrym",
     "It’s been a while."
    ]
   ]
  },
  {
   "id": "the_line",
   "n": 81,
   "when": "before",
   "where": "The Long Line",
   "lines": [
    [
     "*",
     "People are standing along the bank, one behind the other, soaked through. The line goes out of sight."
    ],
    [
     "A drowned woman",
     "There’s a line."
    ],
    [
     "Ragna",
     "We’re not here to sit down."
    ],
    [
     "A drowned woman",
     "That’s what they all say."
    ],
    [
     "Dagny",
     "How long have you been waiting?"
    ],
    [
     "A drowned woman",
     "What year is it?"
    ],
    [
     "Dagny",
     "Not long, then."
    ]
   ]
  },
  {
   "id": "the_kept_seat",
   "n": 85,
   "when": "before",
   "where": "The Long Line",
   "lines": [
    [
     "A drowned bosun",
     "Drownedsail? Thyra Drownedsail? You’re not in the line."
    ],
    [
     "Thyra",
     "I’m not drowned."
    ],
    [
     "A drowned bosun",
     "There’s a place kept for you. It’s got your name on it. It’s by the fire."
    ],
    [
     "Thyra",
     "I know. She told me."
    ],
    [
     "Ragna",
     "You can go and look, if you want."
    ],
    [
     "Thyra",
     "I’ve been going to look for nine years. Keep rowing."
    ]
   ]
  },
  {
   "id": "kolbein_before",
   "n": 90,
   "when": "before",
   "where": "The Long Line",
   "lines": [
    [
     "*",
     "A man is holding a door open, with the light behind him."
    ],
    [
     "Kolbein",
     "Come in, come in. You’re letting the cold out."
    ],
    [
     "Ragna",
     "How many have you got in there?"
    ],
    [
     "Kolbein",
     "I’ve never liked to count."
    ]
   ]
  },
  {
   "id": "kolbein_after",
   "n": 90,
   "when": "after",
   "where": "The Long Line",
   "lines": [
    [
     "Bersi",
     "Shut the door, Kolbein."
    ],
    [
     "Kolbein",
     "I’ve never learned how."
    ]
   ]
  },
  {
   "id": "not_a_fire",
   "n": 91,
   "when": "before",
   "where": "Keelroof",
   "lines": [
    [
     "*",
     "Every bench is full, and nobody’s dry. In the middle, where the fire should be, there’s a heap of gold as high as a man, shining."
    ],
    [
     "Dagny",
     "It’s not a fire."
    ],
    [
     "Jorunn",
     "It’s gold."
    ],
    [
     "Dagny",
     "I can’t feel it on either side."
    ],
    [
     "A guest",
     "Sit down, sit down. Are you dead?"
    ],
    [
     "Ragna",
     "Not yet."
    ],
    [
     "A guest",
     "Take your time."
    ]
   ]
  },
  {
   "id": "door_court",
   "n": 95,
   "when": "before",
   "where": "Keelroof",
   "lines": [
    [
     "Bersi",
     "This is a court. Twelve of you sit there. I’ll need somebody living to stand witness."
    ],
    [
     "Yrsa",
     "I’ll stand."
    ],
    [
     "*",
     "He looks at her for a moment. Then he does it properly."
    ],
    [
     "Bersi",
     "You’re charged with sitting in a house you weren’t asked to stay in."
    ],
    [
     "A guest",
     "He never asked us to go."
    ],
    [
     "Bersi",
     "I’m asking."
    ],
    [
     "A guest",
     "I’d have gone sooner, if anyone had said. It was a good seat."
    ],
    [
     "Dagny",
     "Mind the step."
    ],
    [
     "*",
     "They go out one at a time, and every one of them says thank you."
    ],
    [
     "Yrsa",
     "So that’s what it’s meant to look like."
    ]
   ]
  },
  {
   "id": "not_weed",
   "n": 98,
   "when": "before",
   "where": "Keelroof",
   "special": "The sea map pulls back after this scene, at stop 99.",
   "lines": [
    [
     "*",
     "Something red is coming down through the roof, yards and yards of it."
    ],
    [
     "Ragna",
     "Weed."
    ],
    [
     "Thyra",
     "That’s not weed. It’s been combed."
    ]
   ]
  },
  {
   "id": "red_before",
   "n": 100,
   "when": "before",
   "where": "Keelroof",
   "lines": [
    [
     "*",
     "There’s a wave over the hall, taller than a mountain, and a woman is holding it up by the edge."
    ],
    [
     "Blodughadda",
     "Put that fire out. Do you know what I’ve got over your heads?"
    ],
    [
     "Thyra",
     "You’re one of Rán’s girls. The red one."
    ],
    [
     "Blodughadda",
     "There were nine of us coming in. I’d got one foot down when it all stopped. The others are still in there."
    ],
    [
     "Thyra",
     "And you’ve held it since."
    ],
    [
     "Blodughadda",
     "Nobody’s come to say I could put it down."
    ]
   ]
  },
  {
   "id": "red_before_hakon",
   "n": 100,
   "when": "before",
   "where": "Keelroof",
   "after": "red_before",
   "needs": [
    "hakon"
   ],
   "lines": [
    [
     "Blodughadda",
     "You. Longtable. My father asked you to dinner."
    ],
    [
     "Hakon",
     "When?"
    ],
    [
     "Blodughadda",
     "Nine years ago."
    ],
    [
     "Hakon",
     "What was he cooking?"
    ]
   ]
  },
  {
   "id": "settle",
   "n": 100,
   "when": "settle",
   "where": "Keelroof",
   "lines": [
    [
     "*",
     "The raven says one word. Settle."
    ],
    [
     "Thyra",
     "Right. Shove over. Not there. Take it from underneath."
    ],
    [
     "Blodughadda",
     "You’ll drop it."
    ],
    [
     "Thyra",
     "I’ve brought more sail down in the dark than you’ve had dinners. On three."
    ],
    [
     "*",
     "They let the wave down by hand, a little at a time. It takes all night, and Thyra swears the whole way."
    ],
    [
     "*",
     "In the morning it’s a sea."
    ],
    [
     "Blodughadda",
     "What do I do with my hands?"
    ],
    [
     "Thyra",
     "Come and eat. We’ll find you something to carry."
    ]
   ]
  },
  {
   "id": "raid",
   "n": 100,
   "when": "raid",
   "where": "Keelroof",
   "lines": [
    [
     "*",
     "The raven says one word. Raid."
    ],
    [
     "Thyra",
     "Sorry, girl."
    ],
    [
     "*",
     "She cuts through the red hair, and the sea’s daughter lets go."
    ],
    [
     "*",
     "Home Before Dark rides out on the front of it. Behind them the wave comes down on Keelroof and everyone still inside."
    ],
    [
     "Jorunn",
     "Kolbein was in the doorway."
    ],
    [
     "Thyra",
     "I know where he was."
    ],
    [
     "*",
     "By morning the water has gone back out, and the sand is covered in gold. And shoes."
    ]
   ]
  },
  {
   "id": "the_hearthstone",
   "n": 100,
   "when": "end",
   "where": "Keelroof",
   "lines": [
    [
     "*",
     "At Vaka, a second lamp lights itself."
    ],
    [
     "*",
     "Under the gold, in the hearth at Keelroof, somebody has carved six words."
    ],
    [
     "*",
     "SHE WAS SO KIND ABOUT IT."
    ]
   ]
  },
  {
   "id": "the_other_spear",
   "n": 100,
   "when": "end",
   "where": "Keelroof",
   "after": "the_hearthstone",
   "teller": {
    "settle": "Kolbein",
    "raid": "Steinvor"
   },
   "lines": [
    [
     "{teller}",
     "A woman came, two winters back, with a lamp that wasn’t lit. She sat with the keeper all night."
    ],
    [
     "{teller}",
     "There was another with her who wouldn’t come in. A tall one. With a spear."
    ],
    [
     "Ragna",
     "What sort of spear?"
    ],
    [
     "{teller}",
     "That sort."
    ],
    [
     "*",
     "It’s hers they’re pointing at."
    ]
   ]
  },
  {
   "id": "the_door_settle",
   "n": 100,
   "when": "end",
   "where": "Keelroof",
   "after": "the_other_spear",
   "only": "settle",
   "lines": [
    [
     "*",
     "Kolbein shuts the door. It’s the first time he’s ever done it. He says goodnight to it first."
    ]
   ]
  },
  {
   "id": "the_door_raid",
   "n": 100,
   "when": "end",
   "where": "Keelroof",
   "after": "the_other_spear",
   "only": "raid",
   "lines": [
    [
     "*",
     "Out on the sand the door is still standing in its frame, with nothing round it. It’s open."
    ]
   ]
  }
 ],
 "brightholt": [
  {
   "id": "iron_wood",
   "n": 101,
   "when": "before",
   "where": "The Eaves",
   "lines": [
    [
     "*",
     "The river goes in under the trees, and the trees are iron. When the wind gets up, the leaves ring."
    ],
    [
     "*",
     "On the first branch there’s a lantern. It’s out. Somebody has scratched a number on it."
    ],
    [
     "Bersi",
     "Fifty."
    ],
    [
     "Ragna",
     "Fifty what?"
    ],
    [
     "*",
     "On the next tree there’s another one. Forty-nine."
    ],
    [
     "Yrsa",
     "They’re counting down to somebody’s door."
    ]
   ]
  },
  {
   "id": "both_hands",
   "n": 102,
   "when": "before",
   "where": "The Eaves",
   "lines": [
    [
     "*",
     "A small grey thing is sitting on a stump, looking at Bersi. Then it’s Bersi."
    ],
    [
     "Ragna",
     "It’s got both hands."
    ],
    [
     "Bersi",
     "Yes. I’d noticed."
    ]
   ]
  },
  {
   "id": "the_oil",
   "n": 105,
   "when": "before",
   "where": "The Eaves",
   "lines": [
    [
     "*",
     "Three men, black from head to foot, are pouring lanterns out into a barrel."
    ],
    [
     "Jorunn",
     "Whose are those?"
    ],
    [
     "A charcoal man",
     "Some woman’s. She hung them up for her children. They’ve been in here three winters, so."
    ],
    [
     "Jorunn",
     "So?"
    ],
    [
     "A charcoal man",
     "So they won’t be needing the oil."
    ],
    [
     "Ragna",
     "Who buys it?"
    ],
    [
     "A charcoal man",
     "Dwarves. They’ll buy anything that burns."
    ]
   ]
  },
  {
   "id": "stone_before",
   "n": 110,
   "when": "before",
   "where": "The Eaves",
   "lines": [
    [
     "*",
     "A dead man comes through the trees backwards, dragging a stone as tall as he is. It slips. He screams at it."
    ],
    [
     "Bersi",
     "That’s a boundary stone."
    ],
    [
     "Asgrim",
     "It was only a pace."
    ],
    [
     "Bersi",
     "Every year?"
    ],
    [
     "Asgrim",
     "Every spring. For thirty years. It was good land, and she wasn’t using it."
    ],
    [
     "Bersi",
     "Who wasn’t?"
    ],
    [
     "*",
     "Behind him, a long way in, something moves that’s taller than the trees."
    ]
   ]
  },
  {
   "id": "stone_after",
   "n": 110,
   "when": "after",
   "where": "The Eaves",
   "lines": [
    [
     "Asgrim",
     "I take it back every night. It always slips. I’ve only the two hands."
    ],
    [
     "Bersi",
     "It wants three."
    ],
    [
     "*",
     "They carry it between them, thirty paces. Bersi sets it straight with his foot."
    ],
    [
     "Asgrim",
     "Is that all there is to it?"
    ],
    [
     "Bersi",
     "That’s the law. The rest is only shouting. You can lie down now."
    ]
   ]
  },
  {
   "id": "the_count",
   "n": 111,
   "when": "before",
   "where": "The Lantern Walk",
   "lines": [
    [
     "*",
     "There’s a lantern on every tree now, and every one of them is out. A long way in, a child is counting."
    ],
    [
     "Ragna",
     "Somebody’s alive in here."
    ],
    [
     "Yrsa",
     "Listen."
    ],
    [
     "Ragna",
     "How far have they got?"
    ],
    [
     "Yrsa",
     "It isn’t numbers."
    ]
   ]
  },
  {
   "id": "the_mitten",
   "n": 113,
   "when": "before",
   "where": "The Lantern Walk",
   "lines": [
    [
     "*",
     "There’s a red mitten on a twig."
    ],
    [
     "Ragna",
     "Somebody’s dropped that."
    ],
    [
     "Dagny",
     "Somebody’s hung it up. Look how low it is."
    ]
   ]
  },
  {
   "id": "hollow_before",
   "n": 120,
   "when": "before",
   "where": "The Lantern Walk",
   "lines": [
    [
     "*",
     "A tall woman in green has been walking ahead of the ship all night. Backwards."
    ],
    [
     "The Hollow Lady",
     "You’ll want to go left here."
    ],
    [
     "Yrsa",
     "What’s behind you?"
    ],
    [
     "The Hollow Lady",
     "Nothing."
    ],
    [
     "Yrsa",
     "She’s very good. That was nearly true."
    ]
   ]
  },
  {
   "id": "hollow_after",
   "n": 120,
   "when": "after",
   "where": "The Lantern Walk",
   "lines": [
    [
     "*",
     "She turns round. There’s no back to her. She’s hollow, like an old tree, and in the hollow there’s a small boy with his hands over his eyes."
    ],
    [
     "The boy",
     "You weren’t meant to look."
    ],
    [
     "Ragna",
     "Sorry."
    ],
    [
     "The boy",
     "Did Tove send you?"
    ],
    [
     "Ragna",
     "Who’s Tove?"
    ],
    [
     "The boy",
     "My sister. She’s winning."
    ],
    [
     "*",
     "He climbs down and he’s off into the trees before anybody has breathed out."
    ],
    [
     "The Hollow Lady",
     "He said it was the best place in the wood. Nobody’s ever wanted to be in there before."
    ],
    [
     "*",
     "Jorunn puts her arms round her. They go all the way."
    ]
   ]
  },
  {
   "id": "the_sleepers",
   "n": 121,
   "when": "before",
   "where": "The Hush",
   "lines": [
    [
     "*",
     "People are lying in rows under the trees, with moss pulled up to their chins."
    ],
    [
     "Ragna",
     "Dagny."
    ],
    [
     "Dagny",
     "They’re not mine."
    ],
    [
     "Ragna",
     "What’s wrong with them, then?"
    ],
    [
     "Dagny",
     "Nothing. They’re asleep."
    ],
    [
     "*",
     "Somebody has tucked in every one of them, and lined up their boots."
    ]
   ]
  },
  {
   "id": "the_runt",
   "n": 125,
   "when": "before",
   "where": "The Hush",
   "lines": [
    [
     "*",
     "Something about the size of a loaf has got hold of Bersi’s bootlace, and is growling."
    ],
    [
     "Bersi",
     "Whose is he?"
    ],
    [
     "Yrsa",
     "Somebody’s who runs faster than he does."
    ],
    [
     "Ragna",
     "Nobody feed him."
    ],
    [
     "*",
     "Thyra has her hand in her pocket. She takes it out again. It’s empty, and it’s being licked."
    ]
   ]
  },
  {
   "id": "mara_before",
   "n": 130,
   "when": "before",
   "where": "The Hush",
   "lines": [
    [
     "*",
     "Ragna has sat down. Ragna never sits down."
    ],
    [
     "*",
     "By the time they get to her she’s flat on her back in the moss, and there’s a small grey thing sitting on her chest."
    ],
    [
     "Jorunn",
     "I’ll lift it off."
    ],
    [
     "Dagny",
     "You won’t. It weighs what she’s done."
    ],
    [
     "The Mara",
     "I’ve been coming to her for nine years. She’s never once been asleep."
    ]
   ]
  },
  {
   "id": "mara_after",
   "n": 130,
   "when": "after",
   "where": "The Hush",
   "lines": [
    [
     "*",
     "Ragna gets up, with forty people on her chest."
    ],
    [
     "The Mara",
     "Nobody gets up from that."
    ],
    [
     "Ragna",
     "I’ve had practice."
    ],
    [
     "*",
     "All along the hill people are sitting up and asking what time it is. The last is a woman with burnt hands and a dead lantern."
    ],
    [
     "Vigdis",
     "Have you seen three children?"
    ],
    [
     "Ragna",
     "One of them. He was losing."
    ]
   ]
  },
  {
   "id": "what_she_burned",
   "n": 131,
   "when": "before",
   "where": "The Moon’s Road",
   "lines": [
    [
     "Vigdis",
     "I burned the benches first, so they’d have something to walk towards. Then the doors. Then I had the roof off."
    ],
    [
     "Thyra",
     "And they didn’t come."
    ],
    [
     "Vigdis",
     "I took the last of the longfire in my hands and went in after them. It lasted as far as that hill."
    ],
    [
     "*",
     "Everybody looks at her hands. Bersi looks at his."
    ]
   ]
  },
  {
   "id": "the_well",
   "n": 134,
   "when": "before",
   "where": "The Moon’s Road",
   "lines": [
    [
     "*",
     "The moon comes over, very low and going far too fast. Two children are running behind it with a bucket on a pole."
    ],
    [
     "Jorunn",
     "Is that them?"
    ],
    [
     "Vigdis",
     "No. Those are somebody else’s."
    ],
    [
     "Bersi",
     "They were sent for water. It’s an old story."
    ],
    [
     "Jorunn",
     "Did nobody go and get them?"
    ],
    [
     "*",
     "Bersi starts to say something, and doesn’t."
    ]
   ]
  },
  {
   "id": "hati_before",
   "n": 140,
   "when": "before",
   "where": "The Moon’s Road",
   "lines": [
    [
     "*",
     "The moon goes over. The wolf goes over after it. He’s all ribs."
    ],
    [
     "Yrsa",
     "He’s not looking at us. Nobody shine."
    ],
    [
     "*",
     "Everybody looks at Ragna’s hair."
    ]
   ]
  },
  {
   "id": "hati_after",
   "n": 140,
   "when": "after",
   "where": "The Moon’s Road",
   "lines": [
    [
     "*",
     "He gets up, shakes himself, and goes after the moon again on three legs."
    ],
    [
     "Yrsa",
     "What does he do if he catches it?"
    ],
    [
     "Dagny",
     "I don’t think he’s thought about it."
    ]
   ]
  },
  {
   "id": "feet",
   "n": 141,
   "when": "before",
   "where": "Brightholt",
   "lines": [
    [
     "*",
     "The hall has no roof, no benches and no door. Somebody has put up curtains."
    ],
    [
     "*",
     "They knock on the doorpost. A troll-woman the size of a haystack looks out."
    ],
    [
     "An Ironwife",
     "Feet."
    ],
    [
     "Ragna",
     "What?"
    ],
    [
     "An Ironwife",
     "Wipe them."
    ]
   ]
  },
  {
   "id": "skadis_bow",
   "n": 143,
   "when": "before",
   "where": "Brightholt",
   "lines": [
    [
     "An Ironwife",
     "That’s our Skaði’s bow."
    ],
    [
     "Yrsa",
     "It’s mine now."
    ],
    [
     "An Ironwife",
     "She was one of ours, before she married down. You’re thin. Have they been feeding you?"
    ],
    [
     "Yrsa",
     "No."
    ],
    [
     "Ragna",
     "We have."
    ]
   ]
  },
  {
   "id": "three_at_table",
   "n": 145,
   "when": "before",
   "where": "Brightholt",
   "lines": [
    [
     "*",
     "Three small grey things are sitting at the one table that’s left, in children’s clothes, with their hands in their laps."
    ],
    [
     "Vigdis",
     "They came the same night mine went. They sat down where mine sit."
    ],
    [
     "Jorunn",
     "What did you do?"
    ],
    [
     "Vigdis",
     "I couldn’t look at them. I went out and started on the benches."
    ],
    [
     "Jorunn",
     "Have they eaten?"
    ],
    [
     "*",
     "Nobody says anything. Jorunn gets the bread out."
    ]
   ]
  },
  {
   "id": "the_rules",
   "n": 148,
   "when": "before",
   "where": "Brightholt",
   "lines": [
    [
     "*",
     "There’s one beam left of the roof. Three children are sitting along it with their feet hanging down."
    ],
    [
     "Tove",
     "You can’t come out till they say they’ve given up. That’s the rule."
    ],
    [
     "Odd",
     "She walked right past us. Every night. It was brilliant."
    ],
    [
     "Ari",
     "She never said it."
    ],
    [
     "Vigdis",
     "I hadn’t."
    ]
   ]
  },
  {
   "id": "why_they_went",
   "n": 148,
   "when": "before",
   "where": "Brightholt",
   "after": "the_rules",
   "lines": [
    [
     "Ragna",
     "Why did you go into the wood?"
    ],
    [
     "Tove",
     "A lady came and told Mam where the summer went. So we went to get it."
    ],
    [
     "Ragna",
     "Where did it go?"
    ],
    [
     "Tove",
     "I don’t know. Mam was crying, so we only got half."
    ]
   ]
  },
  {
   "id": "three_lights",
   "n": 149,
   "when": "before",
   "where": "Brightholt",
   "special": "The wood’s map pulls back after this scene, at stop 149.",
   "lines": [
    [
     "*",
     "The beam’s empty. Further in, three small lights are burning, close together, with no wind on them."
    ],
    [
     "Vigdis",
     "I’ve walked every step of that. There’s nothing in there to keep the wind off."
    ],
    [
     "Yrsa",
     "It’s not in the wood. The wood’s in it."
    ]
   ]
  },
  {
   "id": "gone_off",
   "n": 150,
   "when": "before",
   "where": "Brightholt",
   "lines": [
    [
     "*",
     "What they’d taken for the end wall of the hall turns its head."
    ],
    [
     "Angrboda",
     "Keep your voices down. They’ve only just gone off."
    ],
    [
     "Vigdis",
     "Those are mine."
    ],
    [
     "Angrboda",
     "They came to me. They were cold."
    ],
    [
     "Angrboda",
     "I had three once. Some men came and said they’d be well looked after."
    ],
    [
     "*",
     "She’s seen the keys on Dagny’s belt."
    ],
    [
     "Angrboda",
     "Those are my daughter’s."
    ],
    [
     "Dagny",
     "There was nobody in."
    ],
    [
     "Angrboda",
     "She was always in."
    ]
   ]
  },
  {
   "id": "my_eldest_settled",
   "n": 150,
   "when": "before",
   "where": "Brightholt",
   "after": "gone_off",
   "only_if": {
    "hall": "fellsend",
    "choice": "settle"
   },
   "lines": [
    [
     "Angrboda",
     "And you smell of my eldest."
    ],
    [
     "Bersi",
     "We took the sword out."
    ],
    [
     "*",
     "She doesn’t say anything for some time."
    ],
    [
     "Angrboda",
     "Then I’m sorry about this. But they’re not going out in that cold."
    ]
   ]
  },
  {
   "id": "my_eldest_raided",
   "n": 150,
   "when": "before",
   "where": "Brightholt",
   "after": "gone_off",
   "only_if": {
    "hall": "fellsend",
    "choice": "raid"
   },
   "lines": [
    [
     "Angrboda",
     "And you smell of my eldest."
    ],
    [
     "*",
     "Nobody says anything."
    ],
    [
     "Angrboda",
     "I see."
    ]
   ]
  },
  {
   "id": "settle",
   "n": 150,
   "when": "settle",
   "where": "Brightholt",
   "lines": [
    [
     "*",
     "The raven says one word. Settle."
    ],
    [
     "Vigdis",
     "All right. I give up."
    ],
    [
     "*",
     "There’s some whispering. Then three children come out from behind the giantess’s hand."
    ],
    [
     "Bersi",
     "There’s a word for this, and it isn’t stealing. It’s fostering. You take in somebody’s children, and after that you’re kin."
    ],
    [
     "Angrboda",
     "That’s what they told me they were doing with mine."
    ],
    [
     "Bersi",
     "They left out the half where you get to see them."
    ],
    [
     "Ragna",
     "Well? What do you want?"
    ],
    [
     "*",
     "The children go into the corner and talk about it for a long time."
    ],
    [
     "Tove",
     "Winters here. Summers at home."
    ],
    [
     "Vigdis",
     "There isn’t a summer."
    ],
    [
     "Angrboda",
     "Then somebody had better see about one."
    ],
    [
     "*",
     "The moon comes over, with the wolf behind it."
    ],
    [
     "Angrboda",
     "Hati. Leave it."
    ],
    [
     "*",
     "He sits. The moon goes on a little way, and slows down, and looks back."
    ]
   ]
  },
  {
   "id": "raid",
   "n": 150,
   "when": "raid",
   "where": "Brightholt",
   "lines": [
    [
     "*",
     "The raven says one word. Raid."
    ],
    [
     "Ragna",
     "Get the children. Don’t look at her."
    ],
    [
     "*",
     "Jorunn takes two of them under one arm. The eldest bites her."
    ],
    [
     "Angrboda",
     "You said they’d be well looked after. You said it last time."
    ],
    [
     "*",
     "They fire the wood behind them. It’s iron, and it burns anyway."
    ],
    [
     "Vigdis",
     "They won’t look at me."
    ],
    [
     "Dagny",
     "They will."
    ],
    [
     "Vigdis",
     "When?"
    ],
    [
     "*",
     "Up on the hills the wolf has stopped running. He’s listening for somebody. The moon goes on a little way, and slows down, and looks back."
    ]
   ]
  },
  {
   "id": "her_three",
   "n": 150,
   "when": "end",
   "where": "Brightholt",
   "only": "settle",
   "lines": [
    [
     "Angrboda",
     "The long one. In the sea. Was it quick?"
    ],
    [
     "Jorunn",
     "Yes."
    ],
    [
     "*",
     "Jorunn has never told a lie before, and she isn’t good at it. The giantess pats her hand."
    ],
    [
     "Angrboda",
     "And you. My girl’s house. Was it tidy?"
    ],
    [
     "Dagny",
     "Very. The floor was swept. There was one bed made up."
    ],
    [
     "Angrboda",
     "Who for?"
    ],
    [
     "Dagny",
     "Me."
    ],
    [
     "Angrboda",
     "Then you’re one of hers. Sit down."
    ]
   ]
  },
  {
   "id": "the_keys",
   "n": 150,
   "when": "end",
   "where": "Brightholt",
   "only": "raid",
   "lines": [
    [
     "*",
     "Dagny is the last to leave. The keys are ringing on her belt, all by themselves, and she can’t make them stop."
    ]
   ]
  },
  {
   "id": "the_hearthstone",
   "n": 150,
   "when": "end",
   "where": "Brightholt",
   "lines": [
    [
     "*",
     "At Vaka, a third lamp lights itself."
    ],
    [
     "*",
     "In the hearth at Brightholt, under the leaves, somebody has carved six words."
    ],
    [
     "*",
     "MINE WOULD HAVE HAD A SUMMER."
    ],
    [
     "Ragna",
     "What does it mean?"
    ],
    [
     "Vigdis",
     "Ask your keeper."
    ],
    [
     "*",
     "At Vaka, Kraka stops writing."
    ]
   ]
  },
  {
   "id": "forty",
   "n": 150,
   "when": "end",
   "where": "Home Before Dark",
   "after": "the_hearthstone",
   "special": "Plays on the run home, while the ship passes the fifty lit lanterns from the hall outwards. A lantern for a name.",
   "lines": [
    [
     "*",
     "All fifty lanterns are lit. The children count them on the way home, one name for each."
    ],
    [
     "Odd",
     "Ketil, Asa, Finn and Finn. Hall the red and Hall the thin."
    ],
    [
     "*",
     "Ragna has stopped rowing."
    ],
    [
     "Tove",
     "Bodil, Bo, who dropped his shield. Stig and Stig’s wife held the field."
    ],
    [
     "Ragna",
     "Thirty-nine."
    ],
    [
     "Tove",
     "Thirty-nine lay down in snow. Forty got up. Off you go."
    ],
    [
     "Ragna",
     "What did you say?"
    ],
    [
     "Tove",
     "That’s how it goes. The tall one taught us. She’s got the same spear as you."
    ]
   ]
  },
  {
   "id": "forty_valgard",
   "n": 150,
   "when": "end",
   "where": "Home Before Dark",
   "after": "forty",
   "needs": [
    "valgard"
   ],
   "lines": [
    [
     "Valgard",
     "That’s my list."
    ],
    [
     "Ragna",
     "It’s mine."
    ],
    [
     "Valgard",
     "It’s one longer than mine."
    ]
   ]
  }
 ],
 "silverdeep": [
  {
   "id": "the_cousins",
   "n": 151,
   "when": "before",
   "where": "The Toll Gate",
   "lines": [
    [
     "*",
     "The river goes into the side of a hill. Eleven dwarves are standing outside the gate with their hands up to their eyes. They’re stone."
    ],
    [
     "A tollman",
     "Cousins of mine. They’d gone out to look at the weather. There hadn’t been a sun for nine years."
    ],
    [
     "Ragna",
     "And then?"
    ],
    [
     "A tollman",
     "Then somebody put it back."
    ],
    [
     "*",
     "Nobody on the ship says anything."
    ],
    [
     "A tollman",
     "That’ll be extra."
    ]
   ]
  },
  {
   "id": "what_burns",
   "n": 153,
   "when": "before",
   "where": "The Toll Gate",
   "lines": [
    [
     "A tollman",
     "What have you got?"
    ],
    [
     "Ragna",
     "Fish."
    ],
    [
     "A tollman",
     "What have you got that burns?"
    ],
    [
     "*",
     "In the bow there’s a clay pot with a coal from Vaka in it. Everybody moves a little closer to the pot."
    ]
   ]
  },
  {
   "id": "the_chains",
   "n": 155,
   "when": "before",
   "where": "The Toll Gate",
   "lines": [
    [
     "*",
     "The first lake is at the top of a cliff. The second one is at the bottom."
    ],
    [
     "Thyra",
     "No."
    ],
    [
     "A tollman",
     "She goes down on chains. It’s quite safe. We’ve only ever lost two."
    ],
    [
     "Thyra",
     "Two ships?"
    ],
    [
     "A tollman",
     "Two cliffs."
    ]
   ]
  },
  {
   "id": "alvis_before",
   "n": 160,
   "when": "before",
   "where": "The Toll Gate",
   "lines": [
    [
     "*",
     "At the last gate there’s a dwarf dressed for a wedding. He’s stone from the waist down."
    ],
    [
     "Alvis",
     "They promised me his daughter. He said he’d just a few questions first. He kept me talking till the sun came up."
    ],
    [
     "Jorunn",
     "Who did?"
    ],
    [
     "Alvis",
     "Thor."
    ],
    [
     "Jorunn",
     "Ah."
    ]
   ]
  },
  {
   "id": "alvis_after",
   "n": 160,
   "when": "after",
   "where": "The Toll Gate",
   "lines": [
    [
     "Alvis",
     "Nine years of dark, it took to wear off. I’d got as far as the gate. I had the ring in my hand."
    ],
    [
     "*",
     "Nobody looks at anybody."
    ],
    [
     "Alvis",
     "What’s she like?"
    ],
    [
     "Jorunn",
     "I never met her."
    ],
    [
     "Alvis",
     "No. Nor did I."
    ]
   ]
  },
  {
   "id": "cold_forges",
   "n": 161,
   "when": "before",
   "where": "The Cold Forges",
   "lines": [
    [
     "*",
     "Two hundred anvils, and not one of them ringing."
    ],
    [
     "A forge-hand",
     "We had an ember off the keeper every week. The price went up. Then she hadn’t got any."
    ],
    [
     "Jorunn",
     "What did you do?"
    ],
    [
     "A forge-hand",
     "We offered more."
    ]
   ]
  },
  {
   "id": "short_handle",
   "n": 165,
   "when": "before",
   "where": "The Cold Forges",
   "lines": [
    [
     "*",
     "A very old dwarf is looking at Jorunn’s hammer."
    ],
    [
     "Sindri",
     "That’s an anvil with a handle on it."
    ],
    [
     "Jorunn",
     "Yes."
    ],
    [
     "*",
     "He walks all the way round it."
    ],
    [
     "Sindri",
     "The last one I made came out short in the handle. I’ve never heard the end of it."
    ]
   ]
  },
  {
   "id": "mead_before",
   "n": 170,
   "when": "before",
   "where": "The Cold Forges",
   "lines": [
    [
     "*",
     "Two dwarves have set out a table, with a cup for everyone."
    ],
    [
     "Fjalar",
     "You look cold. Have a drink."
    ],
    [
     "Galar",
     "It’s an old recipe."
    ],
    [
     "Dagny",
     "What’s in it?"
    ],
    [
     "Fjalar",
     "A friend of ours."
    ]
   ]
  },
  {
   "id": "mead_after",
   "n": 170,
   "when": "after",
   "where": "The Cold Forges",
   "lines": [
    [
     "*",
     "Jorunn had drunk hers before anybody could stop her."
    ],
    [
     "Jorunn",
     "I feel quite well. My head is clear."
    ],
    [
     "Jorunn",
     "There’s not a drop of verse in here."
    ],
    [
     "Thyra",
     "She’s rhyming."
    ],
    [
     "Dagny",
     "It wears off."
    ],
    [
     "Jorunn",
     "What does?"
    ],
    [
     "Dagny",
     "There."
    ]
   ]
  },
  {
   "id": "the_price",
   "n": 171,
   "when": "before",
   "where": "The Scales",
   "lines": [
    [
     "*",
     "A pair of scales hangs over a black lake. Each pan is big enough for a ship. The walls are slate, and the slates overlap."
    ],
    [
     "Bersi",
     "This is where they weighed what a man was worth."
    ],
    [
     "Yrsa",
     "How much?"
    ],
    [
     "Bersi",
     "A hundred of silver. And a hundred was a hundred and twenty."
    ],
    [
     "*",
     "Yrsa puts her hand up to the cord round her neck. There are eleven pieces on it."
    ]
   ]
  },
  {
   "id": "hundred_and_nine",
   "n": 175,
   "when": "before",
   "where": "The Scales",
   "lines": [
    [
     "Bersi",
     "I owe you a hundred and nine."
    ],
    [
     "Yrsa",
     "You owe me a father."
    ],
    [
     "Bersi",
     "Yes."
    ],
    [
     "*",
     "They row for a while. They’re in time."
    ]
   ]
  },
  {
   "id": "andvari_before",
   "n": 180,
   "when": "before",
   "where": "The Scales",
   "lines": [
    [
     "*",
     "Something as long as the ship goes by underneath. It has a beard."
    ],
    [
     "Andvari",
     "I know that net."
    ],
    [
     "Thyra",
     "It was Rán’s."
    ],
    [
     "Andvari",
     "A man with scars round his mouth borrowed it, and took everything I had. I asked if I could keep one ring, to start again with."
    ],
    [
     "Thyra",
     "What did he say?"
    ],
    [
     "Andvari",
     "He said, what ring?"
    ]
   ]
  },
  {
   "id": "andvari_after",
   "n": 180,
   "when": "after",
   "where": "The Scales",
   "lines": [
    [
     "Andvari",
     "I said it’d be the death of everybody who had it. I was upset."
    ],
    [
     "Dagny",
     "It worked."
    ],
    [
     "Andvari",
     "I know. I’ve been trying to take it back. Somebody has to give me the ring first."
    ]
   ]
  },
  {
   "id": "turning_left",
   "n": 181,
   "when": "before",
   "where": "The Windings",
   "lines": [
    [
     "Bersi",
     "We’ve been turning left since yesterday."
    ],
    [
     "Thyra",
     "So has the river."
    ],
    [
     "Bersi",
     "We should have met ourselves by now."
    ]
   ]
  },
  {
   "id": "the_same_map",
   "n": 183,
   "when": "before",
   "where": "The Windings",
   "lines": [
    [
     "*",
     "Nine men with shovels are standing in a tunnel, looking at a map. Each of them has his own."
    ],
    [
     "A finder",
     "Mine’s the real one. She told me it was the only one she had."
    ],
    [
     "*",
     "They all look at each other."
    ]
   ]
  },
  {
   "id": "the_left_boot",
   "n": 188,
   "when": "before",
   "where": "The Windings",
   "lines": [
    [
     "*",
     "There are footprints in the gold dust. Two people, going down."
    ],
    [
     "Ragna",
     "That’s her. She’s always walked on the outside of the left one."
    ],
    [
     "Dagny",
     "How old are they?"
    ],
    [
     "Ragna",
     "Yesterday’s."
    ],
    [
     "*",
     "Ragna doesn’t wait for the ship."
    ]
   ]
  },
  {
   "id": "regin_before",
   "n": 190,
   "when": "before",
   "where": "The Windings",
   "lines": [
    [
     "*",
     "A dead smith is sitting by the last door with his head in his lap. The head does the talking."
    ],
    [
     "Regin",
     "I only ever asked for half."
    ],
    [
     "Ragna",
     "Of what?"
    ],
    [
     "Regin",
     "Our father’s money. The old man had started spending it, and my brother put a stop to that. Then I asked, and he showed me the door. So I hired a man."
    ],
    [
     "Bersi",
     "And who did that?"
    ],
    [
     "Regin",
     "The man I hired."
    ]
   ]
  },
  {
   "id": "regin_after",
   "n": 190,
   "when": "after",
   "where": "The Windings",
   "lines": [
    [
     "Regin",
     "Is he still down there?"
    ],
    [
     "Dagny",
     "Yes."
    ],
    [
     "*",
     "The head doesn’t say anything for a while."
    ],
    [
     "Regin",
     "Is he all right?"
    ]
   ]
  },
  {
   "id": "fair_price",
   "n": 191,
   "when": "before",
   "where": "Silverdeep",
   "lines": [
    [
     "*",
     "At the bottom of everything there’s a hall, with a dragon wound round it three times. Outside, a woman is sitting at a table with a candle end and a small pair of scales."
    ],
    [
     "Gunnvor",
     "The first ember I gave away. It was for a child."
    ],
    [
     "Ragna",
     "And the second?"
    ],
    [
     "Gunnvor",
     "He wouldn’t take it without paying. It would have been rude not to let him."
    ],
    [
     "Ragna",
     "And the third?"
    ],
    [
     "Gunnvor",
     "By the third I had a price."
    ]
   ]
  },
  {
   "id": "the_ring",
   "n": 194,
   "when": "before",
   "where": "Silverdeep",
   "lines": [
    [
     "Bersi",
     "Who had the last one?"
    ],
    [
     "*",
     "Gunnvor looks up at the dragon, and then at her own hand. There’s a ring on it."
    ],
    [
     "Gunnvor",
     "He gave me this. I haven’t slept with both eyes since."
    ]
   ]
  },
  {
   "id": "eleven_what",
   "n": 196,
   "when": "before",
   "where": "Silverdeep",
   "lines": [
    [
     "*",
     "There’s a voice in the dark. It’s very low, and it isn’t talking to all of them."
    ],
    [
     "Fafnir",
     "What did you get for yours?"
    ],
    [
     "Yrsa",
     "Eleven."
    ],
    [
     "Fafnir",
     "Eleven what?"
    ],
    [
     "Yrsa",
     "Pieces of silver."
    ],
    [
     "Fafnir",
     "We got a skin full, and a heap on top."
    ],
    [
     "Yrsa",
     "Was it enough?"
    ],
    [
     "*",
     "Something very large breathes out."
    ]
   ]
  },
  {
   "id": "looking",
   "n": 198,
   "when": "before",
   "where": "Silverdeep",
   "lines": [
    [
     "*",
     "He isn’t asleep. He’s going over the gold with one claw, a piece at a time, by a light as big as a thumbnail."
    ],
    [
     "Dagny",
     "That’s a longfire ember."
    ],
    [
     "Yrsa",
     "What are you looking for?"
    ],
    [
     "Fafnir",
     "Go away."
    ]
   ]
  },
  {
   "id": "three_times_round",
   "n": 199,
   "when": "before",
   "where": "Silverdeep",
   "special": "The river’s map pulls back after this scene, at stop 199.",
   "lines": [
    [
     "Bersi",
     "Left, for forty-eight ladders. We’ve been three times round something."
    ],
    [
     "Ragna",
     "Round what?"
    ],
    [
     "*",
     "Nobody can see it from here."
    ]
   ]
  },
  {
   "id": "fafnir_before",
   "n": 200,
   "when": "before",
   "where": "Silverdeep",
   "lines": [
    [
     "Fafnir",
     "You’ve brought a light. How much?"
    ],
    [
     "Ragna",
     "It isn’t for sale."
    ],
    [
     "Fafnir",
     "Three gods came to our door with my brother in a bag, and asked us how much."
    ],
    [
     "Yrsa",
     "What did your father say?"
    ],
    [
     "Fafnir",
     "He said, cover him. Every hair."
    ],
    [
     "Yrsa",
     "And did they?"
    ],
    [
     "Fafnir",
     "They said that settled it."
    ]
   ]
  },
  {
   "id": "settle",
   "n": 200,
   "when": "settle",
   "where": "Silverdeep",
   "lines": [
    [
     "*",
     "The raven says one word. Settle."
    ],
    [
     "Yrsa",
     "That’s what they said to us, too."
    ],
    [
     "Fafnir",
     "I bought a light, to see if he was covered. I gave her the ring for it."
    ],
    [
     "*",
     "Yrsa works it out first."
    ],
    [
     "Yrsa",
     "The ring was the bit that covered him."
    ],
    [
     "Fafnir",
     "One whisker. I’ve been looking at it for four winters."
    ],
    [
     "*",
     "She takes the cord off her neck and puts eleven pieces of silver down in front of him."
    ],
    [
     "Fafnir",
     "Is that enough?"
    ],
    [
     "Yrsa",
     "No. It never is. You can stop now."
    ],
    [
     "*",
     "They take the gold off him, a piece at a time. It takes till morning. Under all of it there’s a small brown otter."
    ],
    [
     "Fafnir",
     "He’d only gone out to get a fish."
    ],
    [
     "*",
     "They put him in the river. The ring goes in after him, and something as long as a ship comes up and takes it, very gently."
    ]
   ]
  },
  {
   "id": "raid",
   "n": 200,
   "when": "raid",
   "where": "Silverdeep",
   "lines": [
    [
     "*",
     "The raven says one word. Raid."
    ],
    [
     "*",
     "Yrsa lets go. There’s only the one place, and she’s known where it was since yesterday."
    ],
    [
     "Fafnir",
     "Is he covered?"
    ],
    [
     "Yrsa",
     "Is who covered?"
    ],
    [
     "*",
     "He doesn’t say."
    ],
    [
     "*",
     "There’s more gold than the ship can carry. They carry it."
    ],
    [
     "*",
     "Under the last of it there’s an old otter skin, with one whisker sticking out. Nobody can say what it was for."
    ]
   ]
  },
  {
   "id": "the_hearthstone",
   "n": 200,
   "when": "end",
   "where": "Silverdeep",
   "lines": [
    [
     "*",
     "At Vaka, a fourth lamp lights itself."
    ],
    [
     "*",
     "In the hearth at Silverdeep there are seven words, set out the way she’d put them in the book."
    ],
    [
     "*",
     "ITEM: THE SUMMER. NEVER OURS. SOLD ANYWAY."
    ],
    [
     "Ragna",
     "Whose, then?"
    ],
    [
     "Gunnvor",
     "Ask your friend. She’s been out on the back step since yesterday."
    ]
   ]
  },
  {
   "id": "the_back_step",
   "n": 200,
   "when": "end",
   "where": "Silverdeep",
   "after": "the_hearthstone",
   "lines": [
    [
     "*",
     "There’s a back door to Silverdeep. A tall woman is sitting on the step, with a spear across her knees."
    ],
    [
     "Eydis",
     "You kept the hair."
    ],
    [
     "Ragna",
     "I came back for you. I looked at every face on that field."
    ],
    [
     "Eydis",
     "I know. I’d got up."
    ],
    [
     "Ragna",
     "Then why didn’t you come home?"
    ],
    [
     "Eydis",
     "I met somebody who could tell me why it’s winter."
    ],
    [
     "Ragna",
     "Why is it winter?"
    ],
    [
     "*",
     "Eydis looks past her, to where the fire’s just caught."
    ],
    [
     "Eydis",
     "Don’t light the next one."
    ]
   ]
  },
  {
   "id": "the_acorn",
   "n": 200,
   "when": "end",
   "where": "Vaka",
   "after": "the_back_step",
   "needs": [
    "skeggi"
   ],
   "lines": [
    [
     "*",
     "In a pot by the door at Vaka, something has come up. It’s green, and about as long as a fingernail."
    ],
    [
     "Skeggi",
     "Nobody breathe on it."
    ]
   ]
  },
  {
   "id": "four_lamps",
   "n": 200,
   "when": "end",
   "where": "Vaka",
   "after": "the_acorn",
   "special": "The last scene of version 1.",
   "lines": [
    [
     "*",
     "Four lamps are lit over the door, and four are cold. Kraka isn’t looking at the lamps."
    ],
    [
     "Kraka",
     "Firekeeper. There’s something I’ve been told not to tell you."
    ],
    [
     "Kraka",
     "It was you who told me."
    ]
   ]
  }
 ]
};
