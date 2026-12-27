# Longfire

A Norse idle RPG. The band fights its way up the last open river while the player is away, and Kraka the skald tells them what happened.

## Play it on a computer
`npm start`, then open http://localhost:8123. There is nothing to compile. Settings has a box of shortcuts for testing, which the phone builds leave out.

## Where things are
| Folder | What is in it |
| --- | --- |
| `src/data` | Everything that is only information: heroes, enemies, halls, prices, words, scenes. Most of it is written by a tool, and the first line of each file says which |
| `src/engine` | The fight and the rules around it. No drawing and no luck, so the same board always ends the same way |
| `src/view` | Drawing: the board, the figures, the places, the river |
| `src/ui` | Buttons, panels, scenes |
| `src/platform` | Saving, sound, and the doors to the phone (`services.js` in a browser, `phone.js` on a phone) |
| `src/dev` | Test shortcuts. Never in a phone build |
| `assets` | Pictures and letters |
| `tools` | Checks, builds, and the tools that pack new art and words |
| `phone` | What turns the game into an Android and an iPhone app. The two projects are made fresh for every build and are never edited by hand |

## Before a build
- `npm run check` lists what is missing and what still uses a stand-in.
- `npm run pace` plays an hour without a screen and prints when each boss falls.
- `npm run www` puts the phone version in `www/`. It stops if a test shortcut, a link to the internet or more than 60 MB got in.
- `npm run format` lays the code out the same way everywhere. Run it before you hand in a change.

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
| [Grenze](https://github.com/Omnibus-Type/Grenze) | The letters, about 80 KB | SIL Open Font License 1.1, in `assets/fonts/OFL.txt` |
