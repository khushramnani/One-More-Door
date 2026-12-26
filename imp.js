// The characters and the scenery. Shapes are SVG path strings, so the game canvas and the map share them.
const LOOKS = [ // room light, far hills, wall (the devil's own colour), accent
  ['#45cdc4', '#2fb0ae', '#10313f', '#ff5c7a'], ['#ff8fb1', '#f0709a', '#4a0f35', '#ffe45c'], ['#ffd645', '#f5b92e', '#3a1f5c', '#ff5c7a'], ['#b3a6ff', '#9585f2', '#241a5e', '#ffe45c'],
  ['#f6e3c5', '#e3c49a', '#4b2e2a', '#e8505b'], ['#8fe08a', '#69c777', '#123d3a', '#ff7a6b'], ['#74caff', '#4fb0ef', '#152a6b', '#ffe45c'], ['#ff9a80', '#f27b6a', '#46123f', '#fff07a'], ['#b9f1f5', '#86d7e6', '#17426a', '#ff6f91'],
  ['#c9d98a', '#a9bd62', '#33401c', '#ff6b4a'], ['#6f63c9', '#5548a8', '#17103a', '#ffd84d'], ['#ffb454', '#f2953a', '#4d1a2c', '#5ff0dc'], ['#f29be0', '#dc78c8', '#3a1656', '#fff07a'],
  ['#b4c2d3', '#8fa1b8', '#26303f', '#ffb03a'], ['#f7b7a3', '#e8957f', '#4a2138', '#3fd0c0'], ['#ff8a5c', '#f06c45', '#3d1230', '#e6ff6b'], ['#d6ecff', '#a9d1f5', '#274a78', '#ff6b5e'], ['#ffd1dc', '#ffa9c0', '#7a1f4b', '#37c9b8'], ['#dea061', '#c48246', '#4a1220', '#ffdf8a'], ['#a8dcff', '#7fc0ee', '#1c3557', '#ffd24a'], ['#3d4fb8', '#2e3c96', '#0d1136', '#ffe27a'],
  ['#ffd23f', '#ff8fc2', '#5a1a8c', '#2fd6ff'], ['#9fd6c8', '#74b8a8', '#1f3b3a', '#ff4b3e'], ['#dfe6ee', '#b7c5d6', '#343a55', '#c86bff'], ['#cdb8f0', '#ae95dd', '#33225c', '#ff8f4d'], ['#ecd4aa', '#d6b684', '#5b3a22', '#3fb6d9'], ['#8be0b4', '#5fca98', '#1d4a52', '#ff8a3c'],
  ['#ff5d6c', '#e24058', '#2a0a24', '#7ff5e6'], ['#a7a0c8', '#8780ae', '#241f3a', '#ffc24a'], ['#ffd27a', '#ff9d5c', '#3b1238', '#3de0d0'], ['#ffeeb5', '#f7cf66', '#43200f', '#ff3d6e']];
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');

// One landmark per room, standing on y = 0, about 100 wide. Colours: d wall, a accent, w white, m far hills.
const MARKS = [
  [['d', 'M-6 0V-70H6V0Z'], ['a', 'M-42-92H26L48-74 26-56H-42Z'], ['w', 'M-28-79H8V-69H-28Z']],
  [['d', 'M-52 0Q-50-84 0-86 50-84 52 0Z'], ['a', 'M-38 0Q-36-62 0-64 36-62 38 0Z'], ['w', 'M-34-40L-24-12-13-55ZM-11-58L0-24 11-58ZM13-55L24-12 34-40Z']],
  [['d', 'M-46 0L-34-58H34L46 0ZM-15-56Q-17-88 0-88 17-88 15-56H6Q8-78 0-78-8-78-6-56Z'], ['w', 'M-20-34H20V-24H-20ZM-14-18H14V-10H-14Z']],
  [['d', 'M-58 0V-52Q-58-70-42-70-26-70-26-52V0Z'], ['a', 'M-52 0V-50Q-52-64-42-64-32-64-32-50V0Z'], ['d', 'M-22 0V-82Q-22-104 0-104 22-104 22-82V0Z'], ['a', 'M-15 0V-80Q-15-96 0-96 15-96 15-80V0Z'], ['d', 'M28 0V-46Q28-62 43-62 58-62 58-46V0Z'], ['a', 'M34 0V-44Q34-56 43-56 52-56 52-44V0Z']],
  [['d', 'M-50 0Q-50-10-40-10H40Q50-10 50 0ZM35-58H50Q62-58 62-43 62-26 32-26V-35Q52-34 52-43 52-49 35-49Z'], ['a', 'M-22-12Q-38-30-38-64H38Q38-30 22-12Z'], ['w', 'M-14-72Q-24-84-12-96L-6-93Q-16-84-8-72ZM10-72Q0-84 12-96L18-93Q8-84 16-72Z']],
  [['d', 'M-5 0V-100H5V0Z'], ['a', 'M-8-96H36L52-83 36-70H-8Z'], ['w', 'M8-60H-36L-52-47-36-34H8Z']],
  [['d', 'M-34-100H34V-46H-34ZM-46-46H46L0 0Z'], ['a', 'M-10-100H10V-68H-10Z'], ['w', 'M16-78H28V-64H16ZM-28-78H-16V-64H-28Z']],
  [['d', 'M-40 0V-12H-30V0ZM30 0V-12H40V0Z'], ['a', 'M-38-20V-66Q-38-82-22-82H22Q38-82 38-66V-20Z'], ['d', 'M-52-10V-46Q-52-56-43-56-34-56-34-46V-34H34V-46Q34-56 43-56 52-56 52-46V-10Z']],
  [['w', 'M-34-28A34 30 0 1 0 34-28 34 30 0 1 0-34-28ZM-23-70A23 22 0 1 0 23-70 23 22 0 1 0-23-70Z'], ['d', 'M-22-88H22V-94H13V-116H-13V-94H-22ZM-10-76H-4V-69H-10ZM5-76H11V-69H5Z'], ['a', 'M0-66L22-61 0-58ZM-20-54H20V-47H-20Z']],
  [['d', 'M18-46L36-108 43-106 26-46Z'], ['a', 'M-30-46V-78Q-30-92-14-92 2-92 2-78V-46Z'], ['d', 'M-46 0V-50H46V0Z'], ['w', 'M-30-34H30V-18H-30Z']],
  [['d', 'M-5 0V-86H5V0ZM-16 0V-7H16V0ZM-20-86H20L13-116H-13Z'], ['a', 'M-14-88H14L9-111H-9Z']],
  [['d', 'M-60 0V-84H-38V0ZM60 0V-84H38V0ZM-38-48H-20V-36H-38ZM38-48H20V-36H38Z'], ['a', 'M-20-64H-12V-20H-20ZM20-64H12V-20H20Z'], ['w', 'M-7 0V-20H7V0Z']],
  [['d', 'M-52-14L34-34 52-96-32-82Z'], ['w', 'M-42-24L27-40 41-85-25-74Z'], ['a', 'M-34-30L-8-60 6-44 14-54 24-42Z']],
  [['d', 'M-30 0V-90H30V0ZM-38-90V-110H-24V-100H-7V-110H7V-100H24V-110H38V-90Z'], ['a', 'M-9-48V-62Q-9-74 0-74 9-74 9-62V-48Z'], ['w', 'M-22-30H-6V-22H-22ZM6-18H22V-10H6Z']],
  [['a', 'M-6-30Q-4-54 16-54H46V-30Z'], ['w', 'M-44-30V-46Q-44-54-34-54H-18Q-8-54-8-46V-30Z'], ['d', 'M-56 0V-76H-46V-32H46V-52H56V0H46V-14H-46V0Z']],
  [['d', 'M-6 0V-40H6V0Z'], ['w', 'M-56-68Q0-118 56-68 0-18-56-68Z'], ['a', 'M-24-68A24 24 0 1 0 24-68 24 24 0 1 0-24-68Z'], ['d', 'M-11-68A11 11 0 1 0 11-68 11 11 0 1 0-11-68Z']],
  [['d', 'M-3 0L20-52 24-50 3 0Z'], ['a', 'M22-116L54-82 22-44-6-82Z'], ['w', 'M22-116L22-82-6-82ZM22-44L22-82 54-82Z'], ['d', 'M8-34L22-26 10-18ZM-4-16L10-10-2-2Z']],
  [['d', 'M-44 0V-56H44V0ZM-50-56V-74H50V-56Z'], ['a', 'M-9 0V-74H9V0ZM-3-74Q-40-112-42-86-40-72-3-74ZM3-74Q40-112 42-86 40-72 3-74Z'], ['w', 'M-34-44H-18V-30H-34ZM18-26H34V-12H18Z']],
  [['d', 'M-50 0V-12H50V0Z'], ['a', 'M-42-12Q-42-62 0-62 42-62 42-12Z'], ['w', 'M-7-62V-74H7V-62ZM-28-24Q-26-44-10-50L-8-44Q-20-38-22-24Z']],
  [['a', 'M0-32Q-42-64-42-90A42 38 0 0 1 42-90Q42-64 0-32Z'], ['w', 'M0-32Q-15-64-15-92-13-120 0-128 13-120 15-92 15-64 0-32Z'], ['d', 'M-12 0V-18H12V0ZM-12-18L-8-40H-4L-8-18ZM12-18L8-40H4L8-18Z']],
  [['a', 'M-32-62A32 32 0 1 0 32-62 32 32 0 1 0-32-62Z'], ['w', 'M-58-44Q0-34 58-86 40-34-10-32-44-32-58-44ZM-52-104L-48-94-38-90-48-86-52-76-56-86-66-90-56-94Z'], ['d', 'M-14-76A7 7 0 1 0 0-76 7 7 0 1 0-14-76Z']],
  [['a', 'M-54 0V-66Q-44-76-34-66V0ZM34 0V-66Q44-76 54-66V0Z'], ['d', 'M-36 0V-44H-22V-52H-10V-44H10V-52H22V-44H36V0Z'], ['w', 'M-12 0V-18Q-12-30 0-30 12-30 12-18V0Z'], ['d', 'M-46-70V-98H-44L-24-90-42-82V-70ZM42-70V-98H44L64-90 46-82V-70Z']],
  [['d', 'M-52 0L-40-46H40L52 0Z'], ['a', 'M-22-46Q-22-78 0-78 22-78 22-46Z'], ['w', 'M-36-14H-20V-6H-36ZM-10-14H6V-6H-10ZM18-14H34V-6H18Z'], ['d', 'M-28-46H28V-40H-28Z']],
  [['d', 'M-34 0L-24-14H24L34 0ZM-38-66A38 50 0 1 0 38-66 38 50 0 1 0-38-66Z'], ['w', 'M-29-66A29 41 0 1 0 29-66 29 41 0 1 0-29-66Z'], ['a', 'M-18-60L4-96 12-92-12-52ZM0-44L16-70 21-66 6-40Z']],
  [['d', 'M-32 0V-14H-15L-11-34H-34Q-56-38-60-56H48V-38L17-34 21-14H36V0Z'], ['w', 'M-42-52H40V-46H-42Z'], ['a', 'M0-58L-26-82V-60ZM0-58L26-82V-60Z']],
  [['d', 'M-3 0V-30H3V0ZM-24 0L-3-22V-14L-16 0Z'], ['a', 'M-40-30Q-62-52-36-68-38-98-4-94 28-104 36-72 60-56 40-30Z'], ['w', 'M-24-52Q-12-64 0-52L-4-48Q-12-56-20-48ZM4-72Q14-82 24-72L20-68Q14-74 8-68Z']],
  [['a', 'M-22 0Q-30 0-30-10V-44Q-30-60-14-66V-80H14V-66Q30-60 30-44V-10Q30 0 22 0Z'], ['d', 'M-11-80H11V-94H-11Z'], ['w', 'M-20-44H20V-18H-20Z'], ['d', 'M0-40L10-29H4V-22H-4V-29H-10Z']],
  [['d', 'M-62-56L0-106 62-56ZM26-88H40V-112H26Z'], ['w', 'M-48 0V-60H48V0Z'], ['d', 'M-15 0V-38Q-15-50 0-50 15-50 15-38V0Z'], ['a', 'M24-44H40V-28H24ZM-40-44H-24V-28H-40Z']],
  [['d', 'M-50 0V-42H50V0Z'], ['a', 'M-50-46Q-50-80 0-80 50-80 50-46Z'], ['w', 'M-9-54H9V-28H-9Z']],
  [['d', 'M-30 0L-18-18H-6L-18 0ZM30 0L18-18H6L18 0ZM-8-98H8V-108H-8Z'], ['a', 'M-44-56A44 44 0 1 0 44-56 44 44 0 1 0-44-56Z'], ['w', 'M-34-56A34 34 0 1 0 34-56 34 34 0 1 0-34-56Z'], ['d', 'M-3.500-84H3.500V-52H-3.500Z']],
  [['a', 'M-28-88A28 28 0 1 0 28-88 28 28 0 1 0-28-88ZM-8-62H8V0H-8ZM8-22H28V-8H8ZM8-44H22V-32H8Z'], ['w', 'M-12-88A12 12 0 1 0 12-88 12 12 0 1 0-12-88Z']]];
const tint = (k, c) => ({ d: c[2], a: c[3], w: '#ffffff', m: c[1] })[k];
MARKS.push([['d', 'M-54 0V-10H54V0Z'], ['a', 'M-44-10V-52H44V-10Z'], ['w', 'M-44-66H44V-46L33-28 22-46 11-28 0-46-11-28-22-46-33-28-44-46Z'], ['d', 'M-4-66V-92H4V-66Z'], ['a', 'M0-116Q14-98 0-92-14-98 0-116Z']]); // the cake with teeth: no level has it, it is a trophy
const markSvg = i => `<svg class="mark" viewBox="-66 -130 132 130" aria-hidden="true">${MARKS[i].map(([t, d]) => `<path class="${t}" d="${d}"/>`).join('')}</svg>`; // for the trophy room: coloured by the css
const markPaths = MARKS.map(m => m.map(([t, d]) => [t, new Path2D(d)]));
const GUY = c => `<svg viewBox="-24 -36 48 38" aria-hidden="true"><path fill="${c[2]}" d="M-9 0v-9h6v9zM3 0v-9h6v9zM-14-16v-8q0-11 11-11h6q11 0 11 11v8q0 11-11 11h-6q-11 0-11-11z"/><path fill="${c[3]}" d="M-14-20h28v5h-28zM-13-19q-6-4-11 1l3 5q4-4 8-2z"/><circle cx="1" cy="-26" r="4.6" fill="#fff"/><circle cx="9.500" cy="-26" r="4.600" fill="#fff"/><circle cx="2.500" cy="-25.500" r="2.200"/><circle cx="11" cy="-25.500" r="2.200"/></svg>`;

// The devil. About 4.4 wide, from -2.3 (horn tips) to 1.75 (chin). mood: idle, laugh, shock, sulk, and for the
// staring contest: shut, peek, stare.
// face = which laugh it is, a number into FACES: his eyes and his mouth.
// look = [x, y] direction of his gaze; aim = angle his finger points at while laughing.
const FACES = [['arc', 'open'], ['wink', 'tongue'], ['cross', 'open'], ['wide', 'grin'], ['weep', 'wail'], ['lids', 'grin'], ['cross', 'tongue']];
function devil(g, c, { mood = 'idle', face = 0, t = 0, look = [0, 0], aim = null, still = false }) {
  const skin = mix(c[2], '#ffffff', .2), dark = mix(c[2], '#000000', .35), laugh = mood === 'laugh', glare = mood === 'stare', [eyes, lips] = laugh ? FACES[face] : [], shock = mood === 'shock' || glare || eyes === 'wide' || eyes === 'wink';
  const jig = laugh && !still ? Math.sin(t * 36) : 0, el = (x, y, a, b, f) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  g.translate(0, jig * .07 - (laugh ? .05 : 0) + (still ? 0 : Math.sin(t * 2) * .03)); if (laugh) g.rotate(-.06 + jig * .012);
  for (const k of [-1, 1]) { // horns
    g.save(); g.scale(k, 1); g.fillStyle = c[3]; g.beginPath(); g.moveTo(.7, -1.05); g.quadraticCurveTo(1.5, -1.45, 1.5, -2.3); g.quadraticCurveTo(2.35, -1.35, 1.62, -.5); g.fill();
    g.fillStyle = '#0002'; g.beginPath(); g.moveTo(1.2, -.8); g.quadraticCurveTo(1.85, -1.4, 1.5, -2.3); g.quadraticCurveTo(2.35, -1.35, 1.62, -.5); g.fill(); g.restore();
  }
  g.fillStyle = skin; g.beginPath(); g.moveTo(-1.95, .35); g.bezierCurveTo(-2, -1.75, 2, -1.75, 1.95, .35); g.bezierCurveTo(1.95, 2.2, -1.95, 2.2, -1.95, .35); g.fill();
  g.fillStyle = '#ffffff14'; g.beginPath(); g.ellipse(-.75, -.72, .7, .28, -.4, 0, 7); g.fill();
  for (const k of [-1, 1]) { // eyes
    const x = k * .78, y = -.18;
    if (eyes === 'arc' || eyes === 'cross' || (eyes === 'wink' && k < 0)) { g.strokeStyle = '#fff'; g.lineWidth = .2; g.beginPath(); if (eyes === 'cross') { g.moveTo(x + k * .36, y - .34); g.lineTo(x - k * .3, y + .02); g.lineTo(x + k * .36, y + .36); } else g.arc(x, y + .22, .44, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); if (!still && eyes === 'arc') el(x + k * .62, y + .2 + (t * 2.4 % 1) * .7, .09, .14, '#fff'); continue; }
    const big = shock ? 1.18 : 1, n = Math.hypot(...look) || 1;
    el(x, y, .6 * big, .56 * big, '#fff'); el(x + look[0] / n * .27, y + look[1] / n * .22, glare ? .2 : shock ? .14 : .25, glare ? .2 : shock ? .14 : .25, glare ? '#d4002a' : dark); el(x + look[0] / n * .27 + .08, y + look[1] / n * .22 - .09, .07, .07, '#fff');
    if (eyes === 'weep') for (const n of [0, .5]) { const f = still ? n : (t * 1.7 + n) % 1; el(x + k * (.3 + f * .25), y + .35 + f * 1.3, .15, .22, '#dff6ff'); } // boo hoo
    if (!shock) { // heavy lids: smug, or drooping when he sulks
      const blink = mood === 'shut' || (mood !== 'peek' && !still && t % 4.3 < .13), inner = mood === 'sulk' || eyes === 'weep' ? -.42 : mood === 'peek' ? .22 : -.1, outer = mood === 'sulk' || eyes === 'weep' ? .02 : mood === 'peek' ? .12 : -.46;
      g.save(); g.beginPath(); g.ellipse(x, y, .64, .6, 0, 0, 7); g.clip(); g.fillStyle = skin; g.beginPath(); g.moveTo(x - .75, y - .8); g.lineTo(x + .75, y - .8); if (blink) { g.lineTo(x + .75, y + .7); g.lineTo(x - .75, y + .7); } else { g.lineTo(x + .75, y + (k < 0 ? inner : outer)); g.lineTo(x - .75, y + (k < 0 ? outer : inner)); } g.fill(); g.restore();
      g.strokeStyle = dark; g.lineWidth = .15; g.beginPath(); g.moveTo(x - k * .62, y + (blink ? .1 : inner)); g.lineTo(x + k * .62, y + (blink ? .1 : outer)); g.stroke();
    }
  }
  if (lips === 'tongue') { // nyah
    g.strokeStyle = dark; g.lineWidth = .15; g.fillStyle = c[3]; g.beginPath(); g.roundRect(-.2, .92, .62, .78 + jig * .08, [.05, .05, .31, .31]); g.fill(); g.beginPath(); g.moveTo(.11, 1); g.lineTo(.11, 1.35); g.lineWidth = .06; g.stroke();
    g.lineWidth = .16; g.beginPath(); g.moveTo(-1.05, .6); g.quadraticCurveTo(0, 1.32, 1.1, .55); g.stroke();
  } else if (lips === 'grin') { // all of the teeth
    const m = () => { g.beginPath(); g.moveTo(-1.3, .42); g.quadraticCurveTo(0, .84, 1.3, .42); g.bezierCurveTo(1.15, 1.72, -1.15, 1.72, -1.3, .42); g.closePath(); };
    g.save(); g.fillStyle = '#fff'; m(); g.fill(); g.clip(); g.strokeStyle = dark; g.lineWidth = .06; g.beginPath(); for (let x = -1.05; x < 1.2; x += .35) { g.moveTo(x, .3); g.lineTo(x, 1.7); } g.moveTo(-1.3, .82); g.quadraticCurveTo(0, 1.24, 1.3, .82); g.stroke(); g.restore(); g.strokeStyle = dark; g.lineWidth = .1; m(); g.stroke();
  } else if (lips === 'wail') { // so sorry for you
    g.fillStyle = dark; g.beginPath(); g.moveTo(-.85, 1.35 + jig * .05); g.bezierCurveTo(-.75, .3, .75, .3, .85, 1.35 - jig * .05); g.quadraticCurveTo(0, 1.02 + jig * .06, -.85, 1.35 + jig * .05); g.fill(); el(0, .98, .32, .12, c[3]);
  } else if (laugh) {
    g.save(); g.fillStyle = dark; g.beginPath(); g.moveTo(-1.2, .5); g.quadraticCurveTo(0, .68, 1.2, .5); g.bezierCurveTo(1.1, 1.95 + jig * .1, -1.1, 1.95 + jig * .1, -1.2, .5); g.fill(); g.clip();
    el(0, 1.62 + jig * .06, .75, .42, c[3]); g.fillStyle = '#fff'; for (let i = 0; i < 7; i++) { const x = -1.2 + i * .343; g.beginPath(); g.moveTo(x, .44); g.lineTo(x + .172, .9); g.lineTo(x + .343, .44); g.fill(); } g.restore();
  } else if (shock) el(0, .95, .24, .32, dark);
  else {
    g.strokeStyle = dark; g.lineWidth = .14; g.beginPath(); if (mood === 'sulk') { g.moveTo(-.6, 1.05); g.quadraticCurveTo(0, .75, .6, 1.05); } else { g.moveTo(-.85, .72); g.quadraticCurveTo(.1, 1.3, 1, .55); } g.stroke();
    if (mood !== 'sulk') { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(.42, .93); g.lineTo(.8, .73); g.lineTo(.68, 1.17); g.fill(); }
  }
  const fist = (x, y) => { el(x, y, .4, .36, skin); g.strokeStyle = dark; g.lineWidth = .06; for (const i of [-.13, .1]) { g.beginPath(); g.moveTo(x + i, y - .3); g.lineTo(x + i, y - .08); g.stroke(); } };
  if (laugh && aim !== null) { // you. He means you.
    const k = Math.cos(aim) < 0 ? -1 : 1, x = k * 1.95, y = .55 + jig * .08; g.strokeStyle = skin; g.lineWidth = .3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(aim) * 1.05, y + Math.sin(aim) * 1.05); g.stroke(); fist(x, y); fist(-k * 1.6, 1.5 - Math.abs(jig) * .2);
  } else { fist(-1.75, 1.45); fist(1.75, 1.45); }
  g.restore();
}
