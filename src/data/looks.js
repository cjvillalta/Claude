/* looks.js: what is in the air of each place, whose picture a speaker has, and the few things that wear somebody else's pictures in another colour (view/looks.js does the dyeing).
   as: whose pictures are lent. k: how much bigger or smaller. The dye: sat takes colour out (0 to 1), hue lays a colour on (by: how strongly), mul darkens towards a colour, add lightens. */
LF.looks = {
  /* what is in the air of each place. snow: the colour of what drifts by. fall: how fast it comes down (less than 0: it rises). side: how fast it blows to the left. size, many.
     glow: it shines, and comes and goes. gust: how hard the wind from the hall blows now and then. dust: what flies up from under a foot */
  air: {
    utgard: { snow: '#fff4e0', gust: 0.5, dust: '#e6dcf4' },
    shore: { gust: 0.35, dust: '#eef0e6' },
    birch: { gust: 0.5, dust: '#f4ecd9' },
    barrows: { snow: '#ded8e8', gust: 0.7, dust: '#a79db3' },
    river: { snow: '#f4fff8', gust: 1.5, dust: '#e4f3e6' },
    hall: { snow: '#f2dccc', gust: 1.2, dust: '#e2c0ae' },
    landfast: { side: 30, gust: 0.8, dust: '#eaf6fc' },
    waves: { snow: '#eafff8', side: 46, fall: 14, gust: 1.6, dust: '#dff6ee' },
    seafloor: { snow: '#c8d8bc', fall: -9, side: 5, size: 0.8, dust: '#b4b096' },
    queue: { snow: '#d8e8ec', fall: 12, side: 6, dust: '#b8c8cc' },
    keelroof: { snow: '#a8f0e0', fall: 60, side: 0, size: 0.7, many: 0.6, dust: '#a8ccd0' },
    eaves: { snow: '#e8e2ec', gust: 0.6, dust: '#c4bccc' },
    lanterns: { snow: '#ffd88a', fall: -7, side: 4, glow: true, size: 1.25, many: 0.5, dust: '#a8bccc' },
    hush: { fall: 19, side: 0, size: 1.7, many: 1.4, dust: '#eef0f8' },
    moonroad: { snow: '#dfe6ff', side: 20, gust: 0.9, dust: '#b8c0e8' },
    brightholt: { snow: '#ffe49a', fall: -5, side: 3, glow: true, many: 0.6, dust: '#c4b48c' },
    tollgate: { snow: '#e4cdb4', fall: 7, side: 5, size: 0.7, many: 0.5, dust: '#c4a88c' },
    forges: { snow: '#aebcd8', fall: 15, side: 3, size: 0.8, many: 0.6, dust: '#8c98b4' },
    scales: { snow: '#cfe4f0', fall: 74, side: 0, size: 0.7, many: 0.4, dust: '#a4b4c4' },
    windings: { snow: '#ffbe6a', fall: -16, side: 6, glow: true, many: 0.6, gust: 1.4, dust: '#d8a868' },
    silverdeep: { snow: '#ffdf7c', fall: 8, side: 2, glow: true, many: 0.8, dust: '#e8c060' },
  },
  /* whose pictures a foe wears that is only another one in a different colour or size. The weekly giants fill this in (data/giants.js) */
  foes: {},
  /* a changeling wears a hero's own pictures, with the colour gone out of them */
  copy: { sat: 0.82, mul: '#c4c8d4' },
  /* side: what stands along the road, [piece, how many, how far out at least], from the place that lends them. ground, sky and so on: a dye for that picture alone */
  places: {
    /* the road in front of the giants' gate (engine/home.js). It keeps its borrowed ground: what matters there is the gate */
    utgard: {
      as: 'birch',
      gate: true,
      ground: { hue: '#7a7cc0', by: 0.66 },
      pieces: { hue: '#6468a8', by: 0.5, mul: '#c8c4dc' },
      far: { hue: '#4c4c90', by: 0.6 },
      sky: { hue: '#2c2c68', by: 0.65 },
      side: [
        ['pine0', 9, 4.1],
        ['pine1', 9, 3.9],
        ['bush', 4, 3],
        ['rock0', 4, 3.1],
        ['log', 2, 3.8],
      ],
    },
  },
};

/* whose picture a speaker has in the story scenes, where it isn't called by their name. The voice under the boat is shown as the boat: nobody sees her until she's asked them in. The children are three pairs of mittens */
LF.faces = {
  audun: 'barrowking',
  'the woman with the lamp': 'lampwoman',
  'the woman with the spear': 'spearwoman',
  eydis: 'spearwoman',
  'a drowned captain': 'stormbound',
  'a drowned bosun': 'linekeeper',
  'a drowned woman': 'waiting',
  'a guest': 'guest',
  'a charcoal man': 'charcoalman',
  'the hollow lady': 'hollow',
  'the mara': 'mara',
  'an ironwife': 'ironwife',
  'a tollman': 'tollman',
  'a forge-hand': 'forgehand',
  'a finder': 'finder',
  'the host': 'host',
  'a voice under a boat': 'boat',
  tove: 'mittens',
  odd: 'mittens',
  ari: 'mittens',
  'the boy': 'mittens',
};
