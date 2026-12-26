// node test.js [room or room.door ...] : proves every level can be beaten, including with everything the level can learn about you.
const assert = require('assert'), Sim = require('./sim.js'), ROOMS = require('./levels.js'), Road = require('./map.js');
const ACTS = [[1, 0], [1, 1], [0, 0], [0, 1], [-1, 0], [-1, 1]].map(([x, j]) => ({ x, j: !!j })), HOLD = 8; // a decision every 0.13 s

const feel = p => [Math.round(p.x * 3), Math.round(p.y * 3), Math.round(p.vx / 4), Math.round(p.vy / 5), +p.ground, p.size, p.airj];
function key(s) { // two states with the same key count as one, so everything that changes the future has to be in here
  const m = s.mods, live = s.objs.some(o => o.cycle || o.round) || s.ghostAt || s.impatient || m.gust, beat = s.stare && s.stare.beat.reduce((a, b) => a + b[1], 0);
  const last = Math.max(s.door.t0 || 0, ...s.objs.map(o => Math.max(o.trig, o.t0 || 0)));
  return [feel(s.p), s.q ? feel(s.q) : 0, +s.p.held, m.flip, m.grav, m.wind, s.left, s.objs.some(o => o.hush) ? s.jumps : 0, s.fled, +s.hasKey, +s.pressed, s.objs.map(o => (o.trig >= 0 ? 1 : 0) + (o.gone ? 2 : 0) + (o.n || 0) * 4).join(''),
    Math.min(12, Math.floor((s.t - last) * 5)), live ? Math.floor(s.t * 5) : beat ? Math.floor(s.t % beat * 7.5) : 0].join();
}
// How far there is still to go, round the edges and by way of the key if need be.
function far(s) {
  const bit = s.objs.find(o => o.k === 'piece'); if (bit) return Math.hypot(bit.x + .2 - s.p.x, (bit.y - s.p.y) / 2);
  const b = s.twinDoor ? s.q : s.p, d = (a, c) => { let x = Math.abs(a.x - c.x); if (s.wrap) x = Math.min(x, 20 - x); return Math.hypot(x, (a.y - c.y) / (s.H > 11 ? .8 : 2)); }, k = s.lock && s.objs.find(o => o.k === 'key' || (o.k === 'anvil' && o.trig < 0));
  return k ? d(b, k) + d(k, s.door) : d(b, s.door);
}
function solve(room, loop, opt, cap = 250000, from = null, known = null) { // known: states already proven to lead to an ending; then any ending will do
  const done = s => opt.piece ? s.objs.some(o => o.k === 'piece' && o.gone) : s.over === 'clear'; // a piece of the front door counts as soon as it is touched
  const root = from || Sim.create(room, loop, { ...opt, rec: false }), seen = new Set(), q = [];
  const push = (s, n) => { const f = Math.floor(n.depth * .6 + far(s)); (q[f] = q[f] || []).push(n); };
  push(root, { s: root, depth: 0 });
  for (let tried = 0, f = 0; f < q.length && tried < cap;) {
    if (!q[f] || !q[f].length) { f++; continue; }
    const n = q[f].pop(); tried++;
    for (const a of ACTS) {
      const s = Sim.clone(n.s);
      for (let i = 0; i < HOLD && !s.over; i++) Sim.step(s, a);
      const m = { s, depth: n.depth + 1, a, from: n };
      if (known && (s.over || known.has(key(s)))) { for (let k = m.from; k; k = k.from) known.add(key(k.s)); return true; }
      if (done(s)) { const acts = []; for (let k = m; k.a; k = k.from) acts.unshift(k.a); return acts; }
      if (s.over || m.depth > 130) continue;
      const k = key(s); if (seen.has(k)) continue; seen.add(k); push(s, m); f = Math.min(f, Math.floor(m.depth * .6));
    }
  }
  return null;
}
function replay(room, loop, acts, opt) {
  const s = Sim.create(room, loop, opt);
  for (const a of acts) for (let i = 0; i < HOLD && !s.over; i++) Sim.step(s, a);
  return s;
}

// Nobody may be left standing somewhere with no way to win and no way to die. Follow the winning run for a while, blunder about, then ask the solver for any ending.
function stuck(room, loop, acts) {
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, asked = new Set(), known = new Set(), run = Sim.create(room, loop, { rec: false });
  for (const a of acts) { known.add(key(run)); for (let i = 0; i < HOLD && !run.over; i++) Sim.step(run, a); }
  for (let game = 0; game < 240; game++) {
    const s = replay(room, loop, acts.slice(0, Math.floor(game / 240 * acts.length)), { rec: false }), lean = game % 3 ? .75 : .5;
    for (let n = 0; n < 14 && !s.over; n++) {
      const a = { x: rnd() < lean ? Math.sign(s.door.x - s.p.x) || 1 : rnd() < .8 ? -Math.sign(s.door.x - s.p.x) : 0, j: rnd() < .5 };
      for (let i = 0; i < 12 && !s.over; i++) Sim.step(s, a);
    }
    if (s.over) continue;
    for (let i = 0; i < 90 && !s.over; i++) Sim.step(s, { x: 0, j: false }); // let everything come to rest
    const at = [Math.round(s.p.x), Math.round(s.p.y), s.objs.map(o => +(o.trig >= 0)).join('')].join();
    if (s.over || asked.has(at)) continue; asked.add(at);
    if (!solve(room, loop, {}, 40000, Sim.clone(s), known)) return `${s.p.x.toFixed(1)},${s.p.y.toFixed(1)}`;
  }
  return '';
}

// The road: nobody runs out of places to go, and stars never stand in the way of the last room.
{
  const main = ROOMS.filter(r => !r.bonus).length, home = main - 1, fresh = () => ({ past: {}, stars: {}, lost: {}, won: {}, feats: {}, pieces: {}, top: 0 }), list = s => ROOMS.map((_, r) => r).filter(r => Road.open(ROOMS, s, r));
  assert(ROOMS.every((r, i) => !!r.bonus === i >= main), 'bonus rooms go last');
  assert.deepEqual(list(fresh()), [0, 1, 2]);
  let s = fresh(); s.past[0] = 1; assert.deepEqual(list(s), [0, 1, 2, 3]); // a win opens one more
  s = fresh(); s.past[2] = 1; assert.equal(Road.next(ROOMS, s, 2), 3); assert(Road.open(ROOMS, s, 5) && !Road.open(ROOMS, s, 6));
  s = fresh(); for (let r = 0, n = 0; r !== home; n++) { assert(n < 99 && Road.open(ROOMS, s, r), 'the road stops at ' + r); s.past[r] = 1; r = Road.next(ROOMS, s, r); } // straight through, without a single star
  s = fresh(); for (let r = 1; r < home; r++) s.past[r] = 1; assert(!Road.open(ROOMS, s, home)); assert.equal(Road.next(ROOMS, s, home - 1), 0); // back for the one left behind
  s = fresh(); s.lost[20] = 3; assert(Road.open(ROOMS, s, 20) && !Road.open(ROOMS, s, 19)); // been there already
  s = fresh(); s.stars = { 0: 3 }; s.top = 30; assert(Road.open(ROOMS, s, main) && !Road.open(ROOMS, s, main + 1));
  assert(ROOMS.every(r => !r.bonus || r.bonus <= main * 3), 'the main road alone has enough stars');
  for (const [doors, want] of [[2, [3, 3, 2, 2, 1]], [3, [3, 3, 2, 2, 1]], [4, [3, 3, 2, 2, 1]]]) assert.deepEqual([0, doors, doors + 1, doors * 4 - 1, doors * 4].map(d => Road.earned(d, doors)), want);
  // Stars: a worse go never costs any, a better one adds only the difference, and a skipped door is not a beaten one.
  const all = r => { const from = ROOMS.slice(0, r).reduce((n, x) => n + x.loops.length, 0); return ROOMS[r].loops.map((_, l) => from + l); }, beat = (s, r, d) => { for (const i of all(r)) s.won[i] = 1; s.past[r] = 1; return Road.settle(ROOMS, s, r, d); };
  s = { ...fresh(), won: {}, low: {} }; assert.equal(beat(s, 0, 40).got, 1); assert.equal(Road.stars(s), 1);
  let p = beat(s, 0, 0); assert.deepEqual([p.got, p.had, p.low, s.stars[0], s.low[0]], [3, 1, 40, 3, 0]);
  p = beat(s, 0, 40); assert.deepEqual([p.got, p.had, s.stars[0], s.low[0]], [1, 3, 3, 0]);
  s = { ...fresh(), won: {}, low: {} }; const [d1, d2, d3] = all(3); s.won[d1] = s.won[d3] = 1; s.past[3] = 1; assert.equal(Road.settle(ROOMS, s, 3, null).got, 0); assert(Road.skipped(ROOMS, s, 3) && !s.stars[3]); // walked round the middle door
  s.won[d2] = 1; assert(!Road.skipped(ROOMS, s, 3)); assert.equal(Road.settle(ROOMS, s, 3, null).got, 1); assert.equal(s.low[3], undefined); // came back for it
  assert(!Road.skipped(ROOMS, s, 4)); // never been there
  // An old save keeps everything, a bet that was running costs nothing, and a room with every door beaten has its star.
  s = Road.upgrade(ROOMS, { ...fresh(), won: Object.fromEntries([...all(0), ...all(1)].map(i => [i, 1])), stars: { 1: 3 }, past: { 0: 1, 1: 1, 2: 1 }, top: 31, bet: { r: 1, n: 5, d: 4, l: 0 } });
  assert.deepEqual(s.stars, { 0: 1, 1: 3 }); assert(!('bet' in s) && Road.open(ROOMS, s, main) && Road.skipped(ROOMS, s, 2));
  // Trophies: worked out from the save, given once, never taken back.
  const blank = () => ({ ...fresh(), low: {}, got: {}, feats: {}, best: 0, days: 0, deaths: 0, causes: {}, streak: { n: 0, day: '', spare: true } }), names = list => list.map(t => t.id).sort(), go = (s, r, d, hint) => { for (const i of all(r)) s.won[i] = 1; s.past[r] = 1; Road.settle(ROOMS, s, r, d, hint); return names(Road.award(ROOMS, s)); };
  s = blank(); assert.deepEqual(Road.award(ROOMS, s), []); assert.equal(Road.trophies(ROOMS, s).length, 22); assert.equal(new Set(names(Road.trophies(ROOMS, s))).size, 22);
  assert.deepEqual(go(s, 0, 11), ['first']); assert.deepEqual(go(s, 0, 11), []); // the same go again is no better
  assert.deepEqual(go(s, 0, 10), ['again']); assert.deepEqual(go(s, 1, 12), ['still']); assert.deepEqual(go(s, 1, 0), ['clean', 'climb']); assert.deepEqual(go(s, 2, 5, true), ['hint']);
  s.best = 20; s.days = 5; assert.deepEqual(names(Road.award(ROOMS, s)), ['daily5', 'loop10', 'loop20']); s.best = 0; assert(Road.trophies(ROOMS, s).find(t => t.id === 'loop20').won);
  const hid = s => names(Road.trophies(ROOMS, s).filter(t => t.hid)); // the secret ones stay secret until they are won
  s = blank(); assert.deepEqual(hid(s), ['cake', 'hint', 'self', 'still']); s.deaths = 99; s.causes = { teeth: 24, pit: 24, self: 4 }; s.streak.n = 6; assert.deepEqual(Road.award(ROOMS, s), []);
  s.deaths = 100; let won = Road.award(ROOMS, s); assert.deepEqual([names(won), won[0].hid, won[0].name], [['cake'], false, 'A cake with teeth']); assert.deepEqual(hid(s), ['hint', 'self', 'still']);
  s.causes = { teeth: 25, pit: 25, self: 5 }; s.streak.n = 7; assert.deepEqual(names(Road.award(ROOMS, s)), ['chew', 'floor', 'self', 'week']); s.streak.n = 1; assert(Road.trophies(ROOMS, s).find(t => t.id === 'week').won);
  s = blank(); s.won[d1] = s.won[d3] = 1; s.past[3] = 1; Road.settle(ROOMS, s, 3, null, true); assert.deepEqual(Road.award(ROOMS, s), []); // walked round a door: nothing for that
  s = blank(); for (let r = 0; r < main; r++) go(s, r, r === 5 ? 12 : 0); assert(!s.got.perfect && s.got.all); assert.deepEqual(go(s, 5, 0), ['again', 'climb', 'perfect']);
}

// Today's door: the same five for everybody whatever their save, all from the first rooms, and every one of those gets its turn.
{
  const met = new Set(), mods = new Set(), pool = ROOMS.slice(0, Road.SOON).flatMap((x, r) => x.loops.map((d, l) => d.objs.some(o => o.k === 'anvil') ? '' : r + '.' + l)).filter(Boolean);
  for (let i = 0, before = ''; i < 200; i++) {
    const day = new Date(Date.UTC(2026, 11, 26 + i)).toISOString().slice(0, 10), d = Road.daily(ROOMS, day), ids = d.doors.map(x => x.r + '.' + x.l);
    assert.deepEqual(d, Road.daily(ROOMS, day)); assert.equal(d.n, i + 1); assert.equal(ids.length, 5); assert.notEqual(ids.join(), before); before = ids.join(); mods.add(d.mod);
    d.doors.forEach((x, k) => { assert(pool.includes(ids[k])); assert(!k || x.r > d.doors[k - 1].r); met.add(ids[k]); });
  }
  assert.equal(met.size, pool.length); assert.equal(mods.size, 4);
  const past = {}; for (let r = 0; r < Road.SOON; r++) { assert.equal(Road.until({ past }), Road.SOON - r); past[r] = 1; } assert.equal(Road.until({ past }), 0);
  assert.equal(Road.squares({ doors: 2, deaths: [0, 1, 2, 0, 0], over: true }), '🟩🟨🟥⬛⬛'); assert.equal(Road.squares({ doors: 5, deaths: [0, 0, 0, 0, 2], over: true }), '🟩🟩🟩🟩🟨');
  // Days running: turning up counts, one miss is forgiven, and the next one is not until a week is full.
  const on = n => new Date(Date.UTC(2026, 11, 26 + n)).toISOString().slice(0, 10), run = (...days) => { const s = { streak: { n: 0, day: '', spare: true } }; let r; for (const d of days) r = Road.turnUp(s, on(d)); return { ...r, spare: s.streak.spare, s }; }, is = (r, n, forgiven, lost, spare) => assert.deepEqual([r.n, r.forgiven, r.lost, r.spare], [n, forgiven, lost, spare]);
  is(run(0), 1, false, 0, true); is(run(0, 1, 2, 3), 4, false, 0, true); is(run(0, 1, 1), 2, false, 0, true);
  is(run(0, 1, 3), 3, true, 0, false); is(run(0, 1, 3, 3), 3, false, 0, false); // the same day again forgives nothing twice
  is(run(0, 1, 3, 5), 1, false, 3, true); is(run(0, 1, 4), 1, false, 0, true); is(run(0, 1, 2, 5), 1, false, 3, true); is(run(0, 1, 2, 1), 1, false, 3, true); // the last one: a clock set back
  is(run(0, 1, 3, 4, 5, 6), 6, false, 0, false); is(run(0, 1, 3, 4, 5, 6, 7), 7, false, 0, true); is(run(0, 1, 3, 4, 5, 6, 7, 9), 8, true, 0, false); is(run(0, 1, 2, 3, 4, 5, 7), 7, true, 0, true);
  assert.equal(Road.running({ streak: { n: 0, day: '', spare: true } }, on(0)), 0); assert.deepEqual([1, 2, 3, 4, 0].map(d => Road.running(run(0, 1).s, on(d))), [2, 2, 2, 0, 0]); assert.deepEqual([3, 4, 5].map(d => Road.running(run(0, 1, 3).s, on(d))), [3, 3, 0]);
  for (let i = -3; i < 9; i++) assert.equal(Road.light(Road.daily(ROOMS, on(i)).n + 1), Road.daily(ROOMS, on(i + 1)).mod); // what he says about tomorrow is true
}

let bad = 0;
const fail = m => { bad++; console.log('  FAIL ' + m); };
// Someone who heads for the door and jumps over what they can see. Good traps get them.
function naive(room, l) {
  const s = Sim.create(room, l), free = (x, y) => (s.grid[Math.floor(y)] || [])[Math.floor(x)] !== '#' && !s.objs.some(o => ((o.k === 'block' && !o.hid) || o.k === 'paint') && x > o.x && x < o.x + o.w && y > o.y && y < o.y + o.h);
  while (!s.over && s.t < 12) {
    const p = s.p, x = Math.sign(Math.round((s.door.x + .2 - p.x) * 4)) || 1, ahead = p.x + .3 + x * .6;
    const bite = s.objs.some(o => o.k === 'spikes' && !o.dir && o.y < s.H - 2 && ahead + x * .5 > o.x && ahead < o.x + o.w);
    Sim.step(s, { x, j: p.ground ? !p.held && (free(ahead, p.y + 1) || bite || !free(ahead, p.y + .4)) : p.vy < 0 });
  }
  return s.over === 'clear' ? 'WALKS THROUGH' : 'caught: ' + (s.cause || 'stuck');
}
const only = process.argv.slice(2), wanted = (r, l) => !only.length || only.includes(`${r + 1}`) || only.includes(`${r + 1}.${l + 1}`);
ROOMS.forEach((room, r) => {
  if (!room.loops.some((_, l) => wanted(r, l))) return;
  for (const m of [room.map, ...room.loops.map(d => d.map).filter(Boolean)]) m.forEach(l => assert.equal(l.length, 20, room.name + ' row width ' + l));
  let prev = null;
  room.loops.forEach((def, l) => {
    if (!wanted(r, l) && !wanted(r, l + 1)) return; // the door before is solved too: its run is this one's ghost
    const id = `${r + 1}.${l + 1} ${room.name}`, ghost = def.ghost && prev ? prev.path : null, t0 = Date.now();
    assert(def.tip, id + ' has no tip');
    const acts = solve(room, l, { ghost });
    if (!acts) { fail(id + ' cannot be beaten'); prev = null; return; }
    const s = replay(room, l, acts, { ghost });
    if (!wanted(r, l)) { prev = { acts, path: s.path }; return; }
    assert.equal(s.over, 'clear', id + ' replay differs: the sim is not deterministic');
    if (!solve(room, l, { ghost, tight: true })) fail(id + ' has no half tile to spare');
    let note = '';
    if (prev) { const again = replay(room, l, prev.acts, {}); note = again.over === 'clear' ? 'LAST RUN STILL WORKS' : 'last run dies: ' + (again.cause || 'stuck'); }
    if (def.grudge && !solve(room, l, { impatient: true })) fail(id + ' cannot be beaten when impatient');
    let n = 0;
    if (def.grudge) for (const at of Sim.spots(room, l)) { n++; if (!solve(room, l, { teeth: [at] })) fail(`${id} cannot be beaten with teeth at ${at}`); }
    const trapped = stuck(room, l, acts); if (trapped) fail(`${id} leaves you stuck at ${trapped}: no way to win, no way to die`);
    if (room.piece && room.piece.l === l) for (const tight of [false, true]) if (!solve(room, l, { piece: true, tight })) fail(`${id}: nobody can get at the piece of the front door${tight ? ' with half a tile to spare' : ''}`);
    if (def.grudge && !n) fail(id + ' has nowhere for grudge teeth');
    console.log(`${id}: ${(s.t).toFixed(1)}s, ${n} grudge spots, naive player ${naive(room, l)}, ${note} (${Date.now() - t0}ms)`);
    prev = { acts, path: s.path };
  });
});
console.log(bad ? bad + ' problems' : 'all levels can be beaten'); process.exit(bad ? 1 : 0);
