/* papers.js: the privacy policy and the credits, as read from Settings. The policy is the store page's own text (store/store-setup.md), so change both together.
   LF.maker is whoever puts the game in the stores. Empty places show as [words in brackets], and tools/check.mjs won't let a store build out with them. */
LF.maker = { company: '', email: '', keepers: '', updated: '' };
LF.papers = {
  privacy: {
    title: 'Privacy policy',
    text: [
      [null, 'Last updated: {updated}'],
      [null, 'Longfire is made by {company}. This policy covers the Longfire game on Android and iPhone.'],
      ['In short', 'The game doesn’t collect your data. Your progress stays on your phone.'],
      [
        'What stays on your phone',
        'Your saved game, your settings and a log of recent events in the game are kept on your phone, and we can’t see them. If your phone backs itself up to Google or Apple, the backup may include your saved game. They keep that copy under their own privacy policies, and we can’t open it.',
      ],
      [
        'Purchases',
        'Google Play or the App Store handles every payment. We never receive your card details. The stores send us sales records, which can include the item, price, date, order number and the area you bought it from. We keep these for as long as tax law requires.',
      ],
      [
        'Age checks',
        'Some places require games to ask the store for a player’s age group. Where that applies, the game uses the answer on your phone to decide whether it may sell heroes to you. It doesn’t save the answer or send it to anyone.',
      ],
      [
        'Crash reports',
        'If you let your phone share crash reports with app developers, Google or Apple may pass them to us. They don’t tell us who you are.',
      ],
      [
        'If you write to us',
        'We get your email address and whatever you send. The game can make a test report for you to paste into an email. It lists what happened in your game and nothing about you. We delete emails within 12 months of your last message, or sooner if you ask.',
      ],
      ['What the game doesn’t have', 'It has no ads, no trackers and no accounts. We don’t sell or share data.'],
      ['Children', 'Longfire is made for adults. We don’t knowingly hold any information about children.'],
      [
        'Keeping data safe',
        'Your saved game is protected by your phone’s own lock and encryption. Emails and sales records are kept in accounts with two-step sign-in, and only {keepers} can open them.',
      ],
      [
        'Deleting your data',
        'Open Settings in the game and choose Start over, or uninstall the game. To delete an email you sent us, write to the address below.',
      ],
      [
        'Your rights',
        'Depending on where you live, you can ask to see, correct or delete what we hold about you. Write to us and we’ll answer within 30 days.',
      ],
      ['Changes', 'If this policy changes, the new version will appear on this page with a new date.'],
      ['Contact', '{email}'],
    ],
  },
  credits: {
    title: 'Credits and licences',
    text: [
      [null, 'Longfire is made by {company}.'],
      [
        'Where the stories come from',
        'The gods, the giants, the wolf and the dragon come from the Poetic Edda, the Prose Edda, the Volsunga saga and Scandinavian folklore. The heroes, the halls and what happens to them are our own.',
      ],
      [
        'Music and sounds',
        'All of it was written for Longfire and is played by the game’s own instruments, which are made in code. Nothing in it is a recording of anybody else.',
      ],
      [
        'Letters',
        'The words are set in Grenze. Copyright 2019 The Grenze Project Authors (github.com/Omnibus-Type/Grenze), under the SIL Open Font License, Version 1.1. The licence is in the file assets/fonts/OFL.txt and at openfontlicense.org.',
      ],
    ],
  },
};
LF.blanks = { company: 'your name or company', email: 'support email', keepers: 'names', updated: 'date' };
