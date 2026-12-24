// node test.js [room] : proves every level can be beaten, including with everything the level can learn about you.
const assert = require('assert'), Sim = require('./sim.js'), ROOMS = require('./levels.js');
const ACTS = [[1, 0], [1, 1], [0, 0], [0, 1], [-1, 0], [-1, 1]].map(([x, j]) => ({ x, j: !!j })), HOLD = 8; // a decision every 0.13 s

const feel = p => [Math.round(p.x * 3), Math.round(p.y * 3), Math.round(p.vx / 4), Math.round(p.vy / 5), +p.ground, p.size, p.airj];
function key(s) { // two states with the same key count as one, so everything that changes the future has to be in here
  const m = s.mods, live = s.objs.some(o => o.cycle || o.round) || s.ghostAt || s.impatient || m.gust, beat = s.stare && s.stare.beat.reduce((a, b) => a + b[1], 0);
  const last = Math.max(s.door.t0 || 0, ...s.objs.map(o => Math.max(o.trig, o.t0 || 0)));
  return [feel(s.p), s.q ? feel(s.q) : 0, +s.p.held, m.flip, m.grav, m.wind, s.left, s.fled, +s.hasKey, +s.pressed, s.objs.map(o => (o.trig >= 0 ? 1 : 0) + (o.gone ? 2 : 0) + (o.n || 0) * 4).join(''),
    Math.min(12, Math.floor((s.t - last) * 5)), live ? Math.floor(s.t * 5) : beat ? Math.floor(s.t % beat * 7.5) : 0].join();
}
// How far there is still to go, round the edges and by way of the key if need be.
function far(s) {
  const b = s.twinDoor ? s.q : s.p, d = (a, c) => { let x = Math.abs(a.x - c.x); if (s.wrap) x = Math.min(x, 20 - x); return Math.hypot(x, (a.y - c.y) / (s.H > 11 ? .8 : 2)); }, k = s.lock && s.objs.find(o => o.k === 'key' || (o.k === 'anvil' && o.trig < 0));
  return k ? d(b, k) + d(k, s.door) : d(b, s.door);
}
function solve(room, loop, opt, cap = 250000) {
  const root = Sim.create(room, loop, { ...opt, rec: false }), seen = new Set(), q = [];
  const push = (s, n) => { const f = Math.floor(n.depth * .6 + far(s)); (q[f] = q[f] || []).push(n); };
  push(root, { s: root, depth: 0 });
  for (let tried = 0, f = 0; f < q.length && tried < cap;) {
    if (!q[f] || !q[f].length) { f++; continue; }
    const n = q[f].pop(); tried++;
    for (const a of ACTS) {
      const s = Sim.clone(n.s);
      for (let i = 0; i < HOLD && !s.over; i++) Sim.step(s, a);
      const m = { s, depth: n.depth + 1, a, from: n };
      if (s.over === 'clear') { const acts = []; for (let k = m; k.a; k = k.from) acts.unshift(k.a); return acts; }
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
const only = +process.argv[2] || 0;
ROOMS.forEach((room, r) => {
  if (only && only !== r + 1) return;
  for (const m of [room.map, ...room.loops.map(d => d.map).filter(Boolean)]) m.forEach(l => assert.equal(l.length, 20, room.name + ' row width ' + l));
  let prev = null;
  room.loops.forEach((def, l) => {
    const id = `${r + 1}.${l + 1} ${room.name}`, ghost = def.ghost && prev ? prev.path : null, t0 = Date.now();
    assert(def.tip, id + ' has no tip');
    const acts = solve(room, l, { ghost });
    if (!acts) { fail(id + ' cannot be beaten'); prev = null; return; }
    const s = replay(room, l, acts, { ghost });
    assert.equal(s.over, 'clear', id + ' replay differs: the sim is not deterministic');
    if (!solve(room, l, { ghost, tight: true })) fail(id + ' has no half tile to spare');
    let note = '';
    if (prev) { const again = replay(room, l, prev.acts, {}); note = again.over === 'clear' ? 'LAST RUN STILL WORKS' : 'last run dies: ' + (again.cause || 'stuck'); }
    if (def.grudge && !solve(room, l, { impatient: true })) fail(id + ' cannot be beaten when impatient');
    let n = 0;
    if (def.grudge) for (const at of Sim.spots(room, l)) { n++; if (!solve(room, l, { teeth: [at] })) fail(`${id} cannot be beaten with teeth at ${at}`); }
    if (def.grudge && !n) fail(id + ' has nowhere for grudge teeth');
    console.log(`${id}: ${(s.t).toFixed(1)}s, ${n} grudge spots, naive player ${naive(room, l)}, ${note} (${Date.now() - t0}ms)`);
    prev = { acts, path: s.path };
  });
});
console.log(bad ? bad + ' problems' : 'all levels can be beaten'); process.exit(bad ? 1 : 0);
