// What is open, and what the stars are worth. Rules only, so test.js can check them.
// save.past = rooms beaten or skipped, save.won = doors beaten, save.low = fewest deaths in a whole go at a room.
// save.top = the most stars held back when a bet could lose them: a bonus room that was open stays open.
const Road = {
  AHEAD: 3, // rooms open past the furthest one beaten or skipped
  most: (stars, doors) => stars === 3 ? doors : stars === 2 ? doors * 4 - 1 : Infinity, // deaths allowed for that many stars, in one go at the whole room
  earned: (deaths, doors) => [3, 2, 1].find(k => deaths <= Road.most(k, doors)),
  stars: save => Object.values(save.stars).reduce((a, b) => a + b, 0),
  finished(rooms, save, r) { const from = rooms.slice(0, r).reduce((n, x) => n + x.loops.length, 0); return rooms[r].loops.every((_, l) => save.won[from + l]); },
  skipped: (rooms, save, r) => !!save.past[r] && !Road.finished(rooms, save, r),
  // The end of a room. deaths = null when it was not played from its first door to its last: that never earns more than the one star for having beaten every door.
  settle(rooms, save, r, deaths, hinted) {
    const had = save.stars[r] || 0, low = save.low[r], got = deaths !== null ? Road.earned(deaths, rooms[r].loops.length) : !had && Road.finished(rooms, save, r) ? 1 : 0;
    if (got > had) save.stars[r] = got;
    if (Road.finished(rooms, save, r)) { // deeds a save does not show afterwards
      const did = { climb: had === 1 && got === 3, again: (had && got > had) || (deaths !== null && deaths < low), still: deaths > 11, hint: hinted };
      for (const k in did) if (did[k]) save.feats[k] = 1;
    }
    if (deaths !== null) save.low[r] = Math.min(low ?? deaths, deaths);
    return { got, had, low, d: deaths };
  },
  upgrade(rooms, save) { // to version 6: no more bets, and every room that was beaten has a star
    delete save.bet; save.stars = { ...save.stars };
    rooms.forEach((_, r) => { if (!save.stars[r] && Road.finished(rooms, save, r)) save.stars[r] = 1; });
    return save;
  },
  // Trophies are worked out from the save, so there is nothing to keep in step. save.got = the ones already given: those stay.
  trophies(rooms, save) {
    const count = f => rooms.filter((x, r) => f(x, r)).length, main = count(x => !x.bonus), beaten = count((x, r) => !x.bonus && Road.finished(rooms, save, r)), f = save.feats;
    return [
      ['first', 'First step', 'Beat a level.', beaten, 1],
      ['some', 'Getting somewhere', 'Beat 5 levels.', beaten, 5],
      ['more', 'House explorer', 'Beat 15 levels.', beaten, 15],
      ['all', 'The long way out', 'Beat every level on the road.', beaten, main],
      ['clean', 'Untouched', 'Beat a level without dying.', count((_, r) => save.low[r] === 0), 1],
      ['threes', 'Perfectionist', 'Get three stars on 10 levels.', count((_, r) => save.stars[r] === 3), 10],
      ['stars', 'Star collector', 'Have 50 stars.', Road.stars(save), 50],
      ['climb', 'No more mistakes', 'Take a level from one star to three.', f.climb, 1],
      ['perfect', 'Nothing left to break', 'Get three stars on every level on the road.', count((x, r) => !x.bonus && save.stars[r] === 3), main],
      ['still', 'Still here?', 'Beat a level after 12 deaths or more.', f.still, 1, 'secret'],
      ['again', 'One more time', 'Beat your own best on a level.', f.again, 1],
      ['hint', 'Never give up', 'Ask for the trick, then beat the level.', f.hint, 1, 'secret'],
      ['daily5', 'Regular customer', "Finish today's door on 5 days.", save.days, 5],
      ['daily20', 'Dedicated', "Finish today's door on 20 days.", save.days, 20],
      ['loop10', 'Endless trouble', 'Get through 10 doors in the forever loop.', save.best, 10],
      ['loop20', 'Unstoppable', 'Get through 20 doors in the forever loop.', save.best, 20],
      ['pieces', 'Whole again', 'Find all five pieces of your front door.', Object.keys(save.pieces).length, 5],
      ['cake', 'A cake with teeth', 'Die 100 times.', save.deaths, 100, 'secret'],
      ['chew', 'Chew toy', 'Get bitten 25 times.', save.causes.teeth, 25],
      ['floor', 'Floor truster', 'Fall down 25 holes.', save.causes.pit, 25],
      ['self', 'Own worst enemy', 'Get killed by yourself 5 times.', save.causes.self, 5, 'secret'],
      ['week', 'Creature of habit', "Come to today's door 7 days in a row.", save.streak.n, 7]
    ].map(([id, name, how, n, of, secret]) => { const won = !!save.got[id] || n >= of; return { id, name, how, of, n: Math.min(n || 0, of), won, hid: !!secret && !won }; });
  },
  // Today's door: five doors, one each from five of the first rooms, easy ones first, and one trick of the light that changes the picture but never the rules.
  // Worked out from the date alone, so everybody gets the same. No anvils: they have to land on the devil, and he does not turn round with the room.
  SOON: 6, MODS: ['mirror', 'dark', 'flip', 'tilt'],
  light: n => Road.MODS[(n % 4 + 4) % 4], // the trick of the light on day n
  daily(rooms, day) {
    let h = 2166136261; for (const c of day) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    const rnd = () => { h = Math.imul(h ^ (h >>> 15), 2246822519) + 1 | 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };
    const n = Math.round((Date.parse(day) - Date.parse('2026-12-25')) / 864e5), pool = rooms.slice(0, Road.SOON).map((x, r) => ({ r, k: rnd(), l: x.loops.map((d, l) => ({ l, k: rnd(), no: d.objs.some(o => o.k === 'anvil') })).filter(d => !d.no).sort((a, b) => a.k - b.k)[0].l }));
    return { n, mod: Road.light(n), doors: pool.sort((a, b) => a.k - b.k).slice(0, 5).sort((a, b) => a.r - b.r).map(({ r, l }) => ({ r, l })) };
  },
  // Days running at today's door. Turning up counts, winning does not, and one missed day is forgiven: the spare comes back with every full week.
  gap: (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5), // whole days, NaN when there is no first day
  running(save, day) { const { n, day: was, spare } = save.streak, gap = Road.gap(was, day); return gap === 0 || gap === 1 || (gap === 2 && spare) ? n : 0; },
  turnUp(save, day) {
    const old = save.streak, gap = Road.gap(old.day, day), kept = Road.running(save, day), n = kept + 1, forgiven = !!kept && gap === 2;
    if (gap === 0) return { n: old.n, forgiven: false, lost: 0 };
    save.streak = { n, day, spare: !kept || n % 7 === 0 || (old.spare && !forgiven) };
    return { n, forgiven, lost: !kept && old.n > 2 ? old.n : 0 };
  },
  until: save => Array.from({ length: Road.SOON }, (_, r) => r).filter(r => !save.past[r]).length, // rooms to go before today's door opens: nobody should meet a trap there for the first time
  squares: ({ doors, deaths, over }) => deaths.map((n, i) => i < doors ? n ? '🟨' : '🟩' : over && i === doors ? '🟥' : '⬛').join(''),
  award(rooms, save) { const won = Road.trophies(rooms, save).filter(t => t.won && !save.got[t.id]); for (const t of won) save.got[t.id] = 1; return won; },
  open(rooms, save, r) {
    if (rooms[r].bonus) return Math.max(save.top || 0, Road.stars(save)) >= rooms[r].bonus;
    const main = rooms.map((_, i) => i).filter(i => !rooms[i].bonus), home = main[main.length - 1];
    if (r === home) return !!save.done || main.every(i => i === home || save.past[i]);
    return !!save.past[r] || !!(save.lost || {})[r] || r <= Math.max(-1, ...main.filter(i => i !== home && save.past[i])) + Road.AHEAD; // a room you have already been in stays open
  },
  // Where the road leads after room r: on to something not done yet, then to whatever was left behind, and never to a locked room.
  next(rooms, save, r) {
    const todo = rooms.map((_, i) => i).filter(i => !rooms[i].bonus && !save.past[i] && Road.open(rooms, save, i));
    return todo.find(i => i > r) ?? todo[0] ?? (r + 1 < rooms.length && Road.open(rooms, save, r + 1) ? r + 1 : r);
  }
};
if (typeof module !== 'undefined') module.exports = Road;
const STAR = 'M12 2l3 6.5 7 .8-5.200 4.800 1.400 7L12 17.600 5.800 21.100l1.400-7L2 9.300l7-.8z', starSvg = (on, cls = '') => `<svg viewBox="0 0 24 24" class="${on ? 'on' : ''} ${cls}" aria-hidden="true"><path d="${STAR}"/></svg>`;
const SKIPPED = '<svg viewBox="0 0 24 24" class="on" aria-hidden="true"><path d="M3 5l9 7-9 7zM12 5l9 7-9 7z"/></svg>';
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M7 10V7a5 5 0 0 1 10 0v3h1.500v11h-13V10zM9.500 10h5V7a2.500 2.500 0 0 0-5 0z"/></svg>';
// The map: a road through every room, bottom to top, chasing the stolen door. The scenery is one canvas that travels
// with the scroll and is painted again every frame; the doors on the road are real buttons on top of it.
const WorldMap = (() => {
  const STEP = 92, HEAD = 150, FOOT = 40, SPARE = .35; // SPARE: how much of a screen is painted above and below the visible part
  const { sin, cos, abs, floor, min, max, PI } = Math;
  let nodes = [], rooms = [], chosen = 0, home = 0, onPick = () => {}, onPeek = () => {}, W = 0, H = 0, line = null, sky = null, skyTop = 0, wild = {}, puffs = [];
  let me = 0, walk = null, lift = 46, legs = 0, face = 1, runner = 0, dash = 0, wait = 0; // me and runner are places on the road: 3.5 is half way between door 3 and door 4
  const open = (i, save) => Road.open(ROOMS, save, nodes[i].r) && (!nodes[i].l || save.seen[i] || i <= save.max); // later doors of a room, the dots, have to be reached
  const ease = a => a * a * (3 - 2 * a), rnd = (i, k) => { const v = sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - floor(v); };

  // ---- how each landmark moves. i = which of its shapes; look = where the little guy is. r turns and sx, sy stretch about px, py; a = opacity.
  const hop = (t, every = 1.6) => { const p = t % every / .5; return p < 1 ? sin(p * PI) : 0; };
  const drop = t => { const p = t % 2.4 / 2.4; return p < .6 ? ease(p / .6) : p < .7 ? 1 - ((p - .6) / .1) ** 2 : 0; }; // slowly up, then down with a bang
  const blink = t => t % 3.4 < .16 ? .08 : 1;
  const ACTS = [
    (t, i) => i && { r: sin(t * 2.2) * .16, py: -80 }, // the signpost wobbles
    t => ({ sy: .62 + .38 * abs(sin(t * 3)), sx: 1.08 - .08 * abs(sin(t * 3)) }), // chomp
    t => ({ y: -46 * drop(t), sy: t % 2.4 > 1.68 && t % 2.4 < 1.85 ? .8 : 1 }), // the weight
    (t, i) => ({ y: -26 * hop(t + (i >> 1) * .4) }), // three doors take turns
    (t, i) => i === 2 ? { y: -5 - 5 * sin(t * 2), sx: 1 + .25 * sin(t * 3), a: .6 + .4 * sin(t * 2) } : { r: .04 * sin(t * 2) }, // tea
    (t, i) => i && { sx: cos(t * 1.7 + i) }, // left is right
    t => ({ r: (floor(t / 2) + ease(min(1, t % 2 / .4))) * PI, py: -50 }), // which way is up
    t => ({ x: 24 * sin(t * 1.1), y: -6 * abs(sin(t * 10)) * abs(cos(t * 1.1)) }), // the armchair creeps about
    t => ({ x: 30 * sin(t * .9), r: -.2 * cos(t * .9) }), // skating
    (t, i) => i < 2 && { y: -26 * hop(t + i * .7), r: .12 * sin(t * 6) * hop(t + i * .7) }, // things jump out of the box
    (t, i) => i === 1 && { a: sin(t * 13) + sin(t * 7.3) > 1 ? .2 : 1 }, // a bad lamp
    t => ({ sx: .84 + .16 * sin(t * 2), sy: 1.08 - .08 * sin(t * 2) }), // squeeze
    t => ({ r: sin(t * 1.7) * .4, py: -95 }), // the picture swings
    t => ({ sy: 1.12 + .14 * sin(t * 1.5) }), // the tower keeps growing
    (t, i) => !i && { sy: 1 + .22 * sin(t * 1.6), py: -30 }, // snoring
    (t, i, look) => i && { sy: blink(t), py: -68, x: i > 1 ? look[0] * (i > 2 ? 15 : 9) : 0, y: i > 1 ? look[1] * (i > 2 ? 9 : 5) : 0 }, // it watches you
    t => ({ x: 28 * sin(t * 1.1), y: -14 + 16 * sin(t * 2.2), r: .3 * sin(t * 1.1) }), // kite
    t => ({ y: -22 * hop(t), r: hop(t) * sin(t * 30) * .12 }), // something is in the present
    (t, i) => i && { r: t % 2.2 < .7 ? sin(t * 42) * .08 : 0 }, // ding
    t => ({ x: 14 * sin(t * .7), y: -20 - 20 * sin(t * 1.2) }), // balloon
    (t, i) => i === 1 ? { r: sin(t * .8) * .35, y: 6 * sin(t), py: -62 } : { y: 6 * sin(t) }, // planet
    t => ({ sy: 1 - .2 * sin(t * 5), sx: 1 + .1 * sin(t * 5) }), // boing
    (t, i) => i && { sy: t % 1.7 < .3 ? .6 : 1, py: -12 }, // somebody keeps pressing it
    (t, i) => i === 2 ? { x: 16 * sin(t * 1.5), a: .5 + .5 * sin(t * 3) } : { r: 0 }, // a shine crosses the mirror
    t => ({ y: -66 * drop(t + .8), r: .1 * drop(t + .8) }), // the anvil
    (t, i) => i && { sx: 1 + .1 * sin(t * 2 + i), sy: 1 + .1 * sin(t * 2.6 + i * 2), py: -60 }, // wet paint
    t => ({ sx: 1 + .32 * sin(t * 1.4), sy: 1 + .32 * sin(t * 1.4) }), // small, big, small
    (t, i) => i === 3 ? { a: t % 1.2 < .6 ? 1 : .35, r: .05 * sin(t * 2.5), sy: 1 + .07 * sin(t * 5) } : { r: .05 * sin(t * 2.5), sy: 1 + .07 * sin(t * 5) }, // a house party
    (t, i) => i === 1 && { r: -.6 * hop(t, 2.8), px: -50, py: -46 }, // something wants out of the chest
    (t, i) => i === 3 ? { r: t * 2.6, py: -56 } : { r: t % 2 < .6 ? sin(t * 45) * .07 : 0 }, // late, late, late
    t => ({ sx: cos(t * 1.5), y: -10 - 9 * sin(t * 2) })]; // the key
  // ---- what is in the air: [shape, how many, speed right, speed down, size, colour]. A shape is a letter to write, or one of the names in bit().
  const AIR = [['leaf', 9, 26, 18, 7, 'a'], ['fang', 12, 0, 46, 9, 'w'], ['dot', 14, 0, 60, 3, 'd'], ['?', 9, 0, -26, 24, 'a'], ['puff', 9, 6, -34, 11, 'w'], ['«', 10, -60, 0, 26, 'w'], ['ˆ', 11, 0, -60, 34, 'a'], ['leaf', 9, -16, 26, 8, 'w'], ['ring', 13, 8, -34, 9, 'w'], ['?!', 7, 10, -18, 20, 'a'],
    ['glow', 18, 7, -5, 4, 'a'], ['dash', 12, 70, 0, 14, 'a'], ['box', 11, 12, 30, 8, 'a'], ['bird', 7, 46, -5, 9, 'd'], ['Z', 9, 14, -26, 25, 'w'], ['eye', 9, 0, 0, 9, 'w'], ['dash', 22, 260, 12, 34, 'w'], ['paper', 26, 6, 62, 6, 'a'], ['key', 9, 0, 34, 9, 'a'], ['dash', 14, 170, -20, 26, 'w'],
    ['star', 26, -6, 0, 5, 'w'], ['ball', 11, 20, 0, 9, 'a'], ['!', 11, 0, -30, 27, 'a'], ['star', 16, 0, 8, 7, 'w'], ['dot', 18, 0, -80, 3, 'a'], ['drip', 12, 0, 52, 6, 'a'], ['ring', 12, 0, -30, 14, 'a'], ['paper', 30, 0, -52, 6, 'a'], ['glow', 20, 3, 6, 4, 'a'], ['dash', 24, 330, 0, 26, 'w'], ['key', 14, 0, -26, 9, 'd']];
  function bit(q, kind, n, t, s, c) {
    q.fillStyle = q.strokeStyle = c; q.lineWidth = max(1.5, s * .22); q.lineCap = 'round'; const disc = (x, y, r) => { q.beginPath(); q.arc(x, y, r, 0, 7); q.fill(); };
    if (kind === 'dot') disc(0, 0, s); else if (kind === 'puff') { disc(0, 0, s); disc(s * .9, s * .2, s * .7); }
    else if (kind === 'glow') { const f = max(0, sin(t * 2 + n * 2)); q.globalAlpha *= f; disc(0, 0, s); q.globalAlpha *= .25; disc(0, 0, s * 3.2); }
    else if (kind === 'ring') { q.beginPath(); q.arc(0, 0, s * (.6 + rnd(n, 5) * .8), 0, 7); q.stroke(); disc(-s * .25, -s * .3, s * .14); }
    else if (kind === 'dash') { q.beginPath(); q.moveTo(-s, 0); q.lineTo(s, 0); q.stroke(); }
    else if (kind === 'fang') { q.rotate(sin(t + n)); q.beginPath(); q.moveTo(-s * .6, -s); q.lineTo(s * .6, -s); q.lineTo(0, s); q.fill(); }
    else if (kind === 'leaf') { q.rotate(t * 1.5 + n); q.beginPath(); q.ellipse(0, 0, s, s * .4, 0, 0, 7); q.fill(); }
    else if (kind === 'box') { q.rotate(t + n); q.strokeRect(-s, -s, s * 2, s * 2); }
    else if (kind === 'paper') { q.rotate(n + t * 3); q.scale(1, sin(t * 6 + n)); q.fillStyle = [c, '#fff', '#ffd23f', '#5ff0dc', '#ff8fb1'][n % 5]; q.fillRect(-s, -s * .7, s * 2, s * 1.4); }
    else if (kind === 'bird') { const f = sin(t * 9 + n) * s * .7; q.beginPath(); q.moveTo(-s, -f); q.quadraticCurveTo(-s * .3, -s * .3, 0, 0); q.quadraticCurveTo(s * .3, -s * .3, s, -f); q.stroke(); }
    else if (kind === 'star') { const f = s * (.35 + .65 * abs(sin(t * 1.6 + n * 1.7))); q.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, k = i % 2 ? f * .3 : f; q.lineTo(cos(a) * k, sin(a) * k); } q.fill(); }
    else if (kind === 'eye') { q.scale(1, (t + n * .9) % 4 < 1 ? 0 : 1); q.beginPath(); q.ellipse(0, 0, s * 1.3, s * .8, 0, 0, 7); q.fill(); q.fillStyle = '#111'; disc(sin(t * 1.3 + n) * s * .5, 0, s * .42); }
    else if (kind === 'ball') { q.translate(0, -abs(sin(t * 3 + n)) * 70); disc(0, 0, s); q.fillStyle = '#ffffff70'; disc(-s * .3, -s * .3, s * .3); }
    else if (kind === 'key') { q.rotate(sin(t * 2 + n) * .8); q.beginPath(); q.arc(-s * .7, 0, s * .5, 0, 7); q.moveTo(-s * .2, 0); q.lineTo(s, 0); q.lineTo(s, s * .5); q.moveTo(s * .5, 0); q.lineTo(s * .5, s * .5); q.stroke(); }
    else if (kind === 'drip') { q.beginPath(); q.moveTo(0, -s * 2.2); q.quadraticCurveTo(s, 0, s * .8, s * .3); q.arc(0, s * .3, s * .8, 0, PI); q.quadraticCurveTo(-s, 0, 0, -s * 2.2); q.fill(); }
    else { q.rotate(sin(t * 1.4 + n) * .25); if (kind === '«' && n % 2) q.scale(-1, 1); q.font = `${s}px "Lilita One", "Arial Black", sans-serif`; q.textAlign = 'center'; q.fillText(kind, 0, s * .35); }
  }

  function build(save, fresh) {
    const box = $('land'); W = $('map').clientWidth; const amp = min(W * .27, 230), tall = ROOMS.map(r => HEAD + FOOT + (r.loops.length - 1) * STEP); H = tall.reduce((a, b) => a + b, 0) + 130;
    let bottom = H, html = '<canvas id="scene" aria-hidden="true"></canvas>'; nodes = []; rooms = [];
    ROOMS.forEach((room, r) => {
      const h = tall[r] + (r ? 0 : 130), c = LOOKS[r], base = bottom - (r ? 0 : 130);
      room.loops.forEach((_, l) => { const i = nodes.length; nodes.push({ r, l, x: W / 2 + sin(i * .82 + .5) * amp, y: base - FOOT - (l ? HEAD - 40 + (l - 1) * STEP + 12 : 50) }); });
      const n = nodes[nodes.length - room.loops.length], left = n.x > W / 2, k = W < 600 ? .9 : 1.3;
      const marks = [[left ? max(70, W * .2) : min(W - 70, W * .8), base - 118, k]]; if (W > 760) marks.push([left ? W * .93 : W * .07, bottom - 60 - h * .26, .9], [left ? W * .82 : W * .18, bottom - 60 - h * .1, .6]);
      rooms.push({ r, c, top: bottom - h, bottom, h, marks, peek: left ? W * .74 : W * .26 });
      html += `<h3 style="top:${n.y + 6}px;${left ? 'right' : 'left'}:${(left ? W - n.x : n.x) + 54}px;max-width:${min(260, (left ? n.x : W - n.x) - 66)}px;text-align:${left ? 'right' : 'left'};color:${parseInt(c[1].slice(3, 5), 16) < 90 ? '#fff' : c[2]}">${room.name}</h3>`; // beside its door, on the side with more room: the buttons in the corner never cover it there
      bottom -= h;
    });
    line = new Path2D(nodes.map((n, i) => { if (!i) return `M${n.x} ${n.y}`; const p = nodes[i - 1], my = (p.y + n.y) / 2; return `C${p.x} ${my} ${n.x} ${my} ${n.x} ${n.y}`; }).join(''));
    html += nodes.map((n, i) => {
      const c = LOOKS[n.r], ok = open(i, save), stars = save.stars[n.r] || 0, shut = !ok && !n.l, extra = ROOMS[n.r].bonus; // a locked room keeps its name and can be looked at
      return `<button class="node ${n.l ? 'stone' : 'gate'} ${shut ? 'shut' : ''} ${!n.l && fresh.includes(n.r) ? 'fresh' : ''}" data-i="${i}" ${ok || shut ? '' : 'disabled'} style="left:${n.x}px;top:${n.y}px;--c:${c[2]};--k:${ok ? c[3] : mix(c[1], c[2], .45)}" aria-label="${ROOMS[n.r].name}, door ${n.l + 1} of ${ROOMS[n.r].loops.length}${ok ? !n.l && Road.skipped(ROOMS, save, n.r) ? ', skipped' : '' : ', locked'}">${n.l ? '' : extra ? '+' + (n.r - home) : n.r + 1}</button>`
        + (n.l ? '' : `<span class="stars" style="left:${n.x}px;top:${n.y + 34}px;background:${c[2]}" aria-hidden="true">${shut ? extra ? `${starSvg(1)}<b>${extra}</b>` : LOCK : Road.skipped(ROOMS, save, n.r) ? SKIPPED : [1, 2, 3].map(k => starSvg(stars >= k)).join('')}</span>`);
    }).join('') + '<canvas class="actor" id="runner" aria-hidden="true"></canvas><canvas class="actor" id="me" aria-hidden="true"></canvas>';
    box.style.height = H + 'px'; box.innerHTML = html; sky = $('scene'); skyTop = -1e9; puffs = []; wild = {};
    for (const id of ['me', 'runner']) $(id).width = $(id).height = 240;
    box.onclick = e => {
      const b = e.target.closest('.node'); if (b) { if (b.classList.contains('shut')) { mark(+b.dataset.i); onPeek(nodes[+b.dataset.i].r); } else if (!b.disabled) go(+b.dataset.i); return; }
      const o = box.getBoundingClientRect(), x = (e.clientX - o.left) / U, y = (e.clientY - o.top) / U; // poke the scenery
      for (const a of rooms) for (const [mx, my, k] of a.marks) if (abs(x - mx) < 65 * k && y < my + 15 && y > my - 125 * k) { wild[a.r] = clock; Sound.play(pick(['spring', 'boing', 'mod', 'poof', 'size'])); $('tale').textContent = pick(['Hands off my things.', 'Do that again. I dare you.', 'That was expensive.', 'It bites, you know.', 'Stop poking my world.']); return; }
    };
  }
  // A place on the road between two doors.
  function spot(u) {
    const i = max(0, min(nodes.length - 1, floor(u))), a = nodes[i], b = nodes[min(i + 1, nodes.length - 1)], t = u - i;
    return { x: a.x + (b.x - a.x) * ease(t), y: a.y + (b.y - a.y) * (1.5 * t * (1 - t) + t ** 3), r: t < .5 ? a.r : b.r };
  }
  const mark = i => document.querySelectorAll('.node').forEach(b => b.classList.toggle('now', +b.dataset.i === i));
  const scroll = (i, smooth) => $('map').scrollTo({ top: nodes[i].y - $('map').clientHeight * (hand ? .58 : .5), behavior: smooth ? 'smooth' : 'auto' });
  function go(i, dur) { chosen = i; mark(i); onPick(i); if (calm.matches) { me = i; walk = null; } else if (abs(i - me) > .01) walk = { from: me, to: i, t: 0, dur: dur || min(1.3, .55 + abs(i - me) * .08) }; }

  function landmark(q, a, [x, y, k], n, t, eye) {
    const p = (clock - (wild[a.r] ?? -9)) / .9, mad = p < 1 ? p : 0, look = [eye.x - x, eye.y - y + 68], d = Math.hypot(...look) || 1; look[0] /= d; look[1] /= d;
    q.save(); q.translate(x, y - sin(mad * PI) * 70); q.scale(k, k); q.translate(0, -45); q.rotate(ease(mad) * PI * 2); q.translate(0, 45);
    markPaths[a.r].forEach(([key, path], i) => {
      const m = ACTS[a.r](t + n * 1.3, i, look) || {}; q.save(); q.translate((m.x || 0) + (m.px || 0), (m.y || 0) + (m.py || 0)); q.rotate(m.r || 0); q.scale(m.sx ?? 1, m.sy ?? 1); q.translate(-(m.px || 0), -(m.py || 0));
      q.globalAlpha = m.a ?? 1; q.fillStyle = tint(key, a.c); q.fill(path); q.restore();
    }); q.restore();
  }
  function scenery(t) {
    const view = $('map').clientHeight, y0 = $('map').scrollTop, tall = Math.ceil(view * (1 + 2 * SPARE)), k = min(dpr * U, Math.sqrt(4e6 / (W * tall))), w = Math.round(W * k), h = Math.round(tall * k);
    if (sky.width !== w || sky.height !== h) { sky.width = w; sky.height = h; sky.style.height = tall + 'px'; skyTop = -1e9; }
    if (y0 < skyTop + view * .08 || y0 + view > skyTop + tall - view * .08) { skyTop = Math.round(max(0, min(H - tall, y0 - view * SPARE))); sky.style.top = skyTop + 'px'; } // it only moves when the painted part runs out, so scrolling stays smooth
    const q = sky.getContext('2d'), eye = spot(me); q.setTransform(k, 0, 0, k, 0, -skyTop * k);
    for (let r = rooms.length - 1; r >= 0; r--) { // top of the road first: each room overlaps the one above it
      const a = rooms[r], { c, top, bottom, h } = a; if (top - 80 > skyTop + tall || bottom + 20 < skyTop) continue;
      const wave = (y, amp, len, p, v) => { q.beginPath(); q.moveTo(0, bottom + 2); for (let x = 0; x <= W + 20; x += 20) q.lineTo(x, y + sin(x / len + p + t * v) * amp + sin(x / len * 2.3 - t * v * 1.6) * amp * .25); q.lineTo(W + 20, bottom + 2); q.fill(); };
      q.fillStyle = c[0]; wave(top - 26, 14, 95, r * 2, .5);
      q.fillStyle = '#ffffff38'; for (let i = 0; i < 2; i++) { const x = (rnd(r, i) * W + t * (9 + i * 7)) % (W + 160) - 100, y = top + h * (.12 + i * .17); q.beginPath(); q.roundRect(x, y, 96, 20, 10); q.roundRect(x + 20, y - 13, 46, 26, 13); q.fill(); }
      q.fillStyle = c[1]; wave(top - 60 + h * .52, 20, 130, r + 1, -.35);
      const up = calm.matches ? 0 : max(0, sin(((t + r * 2.7) % 9) / 2.4 * PI)) * +((t + r * 2.7) % 9 < 2.4); // he pops up behind the hills
      if (up) { const s = W < 600 ? 19 : 27; q.save(); q.translate(a.peek, bottom - 52 + s * 2 - up * s * 3.3); q.scale(s, s); devil(q, c, { mood: 'laugh', face: [1, 3, 5, 6][(r + floor((t + r * 2.7) / 9)) % 4], t }); q.restore(); }
      q.fillStyle = mix(c[1], c[2], .16); wave(bottom - 68, 11, 80, r * 3, .6);
      a.marks.forEach((m, n) => landmark(q, a, m, n, t, eye));
      const [shape, n, vx, vy, size, hue] = AIR[r], many = Math.round(n * min(2, max(1, W / 700))), span = h - 50;
      if (!calm.matches) for (let i = 0; i < many; i++) { // no memory needed: where each one is follows from the time
        const f = (rnd(i, r) + t * vy / span * (.7 + rnd(i, 3) * .6)) % 1, v = f < 0 ? f + 1 : f, x = ((rnd(i, r + 40) * (W + 80) + t * vx * (.7 + rnd(i, 4) * .6) * (shape === '«' && i % 2 ? -1 : 1)) % (W + 80) + W + 80) % (W + 80) - 40;
        q.save(); q.translate(x + sin(t * 1.2 + i) * 9, top - 10 + v * span); q.globalAlpha = (vy ? min(1, sin(v * PI) * 2.5) : 1) * .75; bit(q, shape, i, t, size, tint(hue, c)); q.restore();
      }
    }
    q.lineCap = 'round'; q.lineJoin = 'round'; q.strokeStyle = '#00000030'; q.lineWidth = 22; q.stroke(line); q.strokeStyle = '#fff'; q.lineWidth = 12; q.stroke(line);
    q.strokeStyle = '#00000026'; q.lineWidth = 4; q.setLineDash([1, 17]); q.lineDashOffset = -t * 26; q.stroke(line); q.setLineDash([]); // the road runs too
    for (const p of puffs) { q.globalAlpha = p.life * 1.6; q.fillStyle = '#fff'; q.beginPath(); q.arc(p.x, p.y - (.5 - p.life) * 18, 3 + (.5 - p.life) * 16, 0, 7); q.fill(); } q.globalAlpha = 1;
  }
  // The two on the road are drawn with the same shapes as in the game, on small canvases that sit above the buttons.
  function actor(id, x, y, size, draw) {
    const e = $(id), q = e.getContext('2d'), keep = g; e.style.transform = `translate(${x - 60}px, ${y - 100}px)`;
    q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, 240, 240); q.setTransform(size * 2, 0, 0, size * 2, 120, 200); g = q; draw(q); g = keep;
  }
  function draw(dt) {
    const t = calm.matches ? 1 : clock, last = max(chosen, nodes.findLastIndex(n => n.r === home)); // it is his front door: it runs home, not into the attic
    puffs = puffs.filter(p => (p.life -= dt) > 0);
    if (wait > 0 && (wait -= dt) <= 0) { scroll(chosen, true); walk = { from: me, to: chosen, t: 0, dur: 1.05, lure: true }; }
    if (walk) {
      walk.t += dt; const a = min(1, walk.t / walk.dur), x = spot(me).x; me = walk.from + (walk.to - walk.from) * ease(a); const p = spot(me); if (abs(p.x - x) > .2) face = p.x > x ? 1 : -1;
      legs += dt * 5; if (rnd(floor(clock * 60), 1) < .4) puffs.push({ x: p.x, y: p.y + 4, life: .5 }); if (a === 1) walk = null;
    }
    const n = nodes[chosen], rest = n.l ? 16 : 46; lift += ((walk ? 10 : rest) - lift) * min(1, dt * 14);
    // the door waits for him at the next stop, and leaves as soon as he gets close
    const goal = min(last, wait > 0 || (walk && walk.lure && me < chosen - .5) ? chosen : chosen + 1.5), gap = goal - runner;
    if (calm.matches) runner = goal; else if (abs(gap) > .02) { if (!dash && abs(gap) > .4) Sound.play('flee'); dash = 1; runner += Math.sign(gap) * min(abs(gap), dt * max(2.4, abs(gap) * 2.5)); } else dash = 0;
    scenery(t);
    const p = spot(me), into = auto && auto.b.id === 'go' ? max(0, (auto.t / auto.of - .86) / .14) : 0, jump = walk ? abs(sin(legs * 3)) * 9 : calm.matches ? 0 : hop(clock, 2.6) * 12; // and in he goes
    actor('me', p.x, p.y - lift - jump - sin(into * PI) * 34 + into * (n.l ? 16 : 60), 54 * (1 - into * .9), () => guy(-.3, -.8, LOOKS[p.r][2], '#fff', { face, walk: legs * 1.6, moving: !!walk, squish: walk ? sin(legs * 6) * .12 : sin(t * 3) * .04, scarf: LOOKS[p.r][3] }));
    const d = spot(runner), near = abs(runner - me) < .5 ? 52 : 0;
    actor('runner', d.x + (d.x > W / 2 ? -near : near), d.y + 6, 30, () => door({ x: -.5, y: -1, hop: calm.matches ? 0 : dash ? .12 + abs(sin(clock * 16)) * .22 : hop(clock + 1, 1.9) * .3 }, LOOKS[d.r]));
  }
  return {
    // from: where the little guy walks in from, when he has just finished a room
    show(save, i, from, fresh, cb, peek) {
      onPick = cb; onPeek = peek; chosen = i; home = ROOMS.findLastIndex(r => !r.bonus); build(save, fresh); mark(i); me = from ?? i; walk = null; dash = 0; wait = 0; lift = nodes[floor(me)].l ? 16 : 46; runner = from === null ? min(i + 1.5, max(i, nodes.findLastIndex(n => n.r === home))) : i; scroll(me);
      if (from !== null) { if (calm.matches) { me = i; scroll(i); } else wait = .45; }
      cb(i); draw(0);
    },
    draw, get chosen() { return chosen; }, get stale() { return W !== $('map').clientWidth; } // the road is laid out for one width
  };
})();
