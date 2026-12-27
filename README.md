# Longfire

A Norse idle RPG. The band fights its way up the last open river while the player is away, and Kraka the skald tells them what happened.

## Play it on a computer
`npm start`, then open http://localhost:8123. There is nothing to compile. Settings has a box of shortcuts for testing, which the phone builds leave out.

## Where things are
| Folder | What is in it |
| --- | --- |
| `src/data` | Everything that is only information: heroes, enemies, halls, prices, words, scenes. Most of it is written by a tool, and the first line of each file says which. By hand: halls, enemies and giants, who looks like whom (`looks.js`), and where the small things float in the rivers (`finds.js`) |
| `src/engine` | The fight and the rules around it. No drawing and no luck, so the same board always ends the same way |
| `src/view` | Drawing: the board, the figures, the places, the river |
| `src/ui` | Buttons, panels, scenes |
| `src/platform` | Saving, sound, and the doors to the phone (`services.js` in a browser, `phone.js` on a phone) |
| `src/dev` | Test shortcuts. Never in a phone build |
| `assets` | Pictures and letters |
| `tools` | Checks, builds, and the tools that pack new art and words. After a change to a boss or a hero, `node tools/tell.mjs` works out anew how Kraka tells the bosses again, and `node tools/pack-mugs.mjs` draws their faces for that page |
| `phone` | What turns the game into an Android and an iPhone app. The two projects are made fresh for every build and are never edited by hand |

## Before a build
Node 24 or newer, and `npm ci` once.
- `npm run check` lists what is missing and what still uses a stand-in, and reads every welcome back that Kraka can write.
- `npm run pace` plays an hour without a screen, starts over whenever Kraka advises it, and prints when each boss falls.
- `npm run www` puts the phone version in `www/`. It stops if a test shortcut, a link to the internet or more than 60 MB got in.
- `npm run format` lays the code out the same way everywhere. Run it before you hand in a change.

## Trying it
These open the game in Chrome by themselves. Pictures land in a folder called `longfire`, where the computer keeps its temporary files.

| Command | What it does |
| --- | --- |
| `node tools/dev/play.mjs 1 50` | A tireless player. It plays from one stage to another on a fast clock, shuffles the band, presses buttons at random, closes the game in the middle of things, and ends with a fault if the game made an error or forgot something |
| `node tools/dev/dark.mjs` | The phone goes dark at every awkward moment, for a minute or for a night. No question and no pay may be lost, and nobody sails on without a tap. `dark.mjs 1/4` is the first quarter of it, so that four can run side by side |
| `node tools/dev/film.mjs boss STAGE=50` | One sheet of pictures of a moment. The other films are places, map, trips, onward (a tap to the next level), newcomer (the first minutes at a human pace), ends (the last moment of a fight), again (starting over), feather (somebody new comes to the fire), oaths (every hero's big move, `WHO=yrsa` for one of them), scenes (the story, line by line), smoke, choices, giants, guards (the map before a boss, and what beating him brings), wall (beaten by a boss, and the wait until the band can beat him), told (Kraka tells of a beaten boss again, `STAGE=60` which one, `ALL=1` for every boss), magpie (she flies over with the purse) and finds (the small things in the rivers and the shelf they stand on, `TRIP=1` or `SHELF=1`). `W=320 H=568 LARGE=1 CALM=1 SPEED=2` show them on another phone |
| `node tools/dev/minutes.mjs 12` | Twelve minutes of somebody attentive who has never seen the game, with a picture and the time whenever something shows up for the first time. A later run can begin where an earlier one was: `minutes.mjs 30 12` |
| `node tools/dev/fights.mjs print before.json` | 2,400 fights without a screen. Do it before and after a change to the rules, and `fights.mjs differ` names the stages the change touched |
| `npm run www`, then `node tools/dev/phone.mjs` | The phone version with a pretend phone behind it: back button, age check, second copy of the save |
| `node tools/dev/speed.mjs start` | How long a first visit takes on a phone connection. `fight`, `parts` and `map` show what one picture spends its time on |
| `node tools/dev/memory.mjs 1 60 200` | How much room the pictures take |
| `node tools/dev/stills.mjs take before 60` | The painted land at one fixed moment, to compare dot for dot after a change |

## Phone builds
GitHub makes them (`.github/workflows`). `phone/maker.json` holds what has to be known first:

| Line | What goes there |
| --- | --- |
| `appId` | The package name typed into Google's Play Console, for example `com.studio.longfire`. It can never change |
| `company`, `email`, `keepers`, `updated` | The blanks in the privacy policy: who makes the game, the support address, who can open the emails, and the date |
| `version` | Shown in Settings. The build number counts up by itself |
| `sales` | `true` once heroes may be sold |

Keys never go into the code. They live under Settings, Secrets and variables, Actions:
- Android: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`
- iPhone: `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_ISSUER_ID`, `APPLE_KEY_BASE64`

## What comes from elsewhere
| What | Why | Licence |
| --- | --- | --- |
| [Capacitor](https://capacitorjs.com) and its App, Haptics and Preferences plugins | Puts the game in an app, handles the back button, the buzz and a second copy of the save | MIT |
| Play Age Signals (Android), Declared Age Range (iPhone) | The stores' own age check, used once a start and only where a law asks for it | Google's and Apple's terms |
| [Prettier](https://prettier.io) | Lays the code out. Only for whoever works on the game, never in it | MIT |
| [Playwright](https://playwright.dev) | Presses the buttons when the game is tried by itself. Never in the game either | Apache 2.0 |
| [Grenze](https://github.com/Omnibus-Type/Grenze) | The letters, about 80 KB | SIL Open Font License 1.1, in `assets/fonts/OFL.txt` |
