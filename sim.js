// Game rules only: no drawing, no DOM. Runs in the browser and in node (see test.js).
// Units are tiles and seconds, y points down. Things worth hearing/seeing are pushed to s.ev.
const Sim = (() => {
  const DT = 1 / 60, PW = .6, PH = .8;
  const RUN = 7.2, ACC = 75, AIR = 50, G = 42, JUMP = 15.2, CUT = 2.4, FALL = 18, COYOTE = .09, BUFFER = .12;
  const SIZES = { mid: [PW, PH, 1, 1], small: [.4, .5, .9, .74], big: [1, 1.5, 1.05, 1.1] }; // width, height, run, jump
  const WARN = .12; // his eyes are open this long before moving gets you

  // opt.teeth: [[col,row]] spots the player likes to land on. opt.ghost: path of the last run.
  // opt.impatient: standing still gets something dropped on you. opt.piece: the piece of the front door that is hidden in this room is still there. opt.tight: test only, a player whose jumps fall half a tile short.
  function create(room, loop, opt = {}) {
    const def = room.loops[loop], map = def.map || room.map;
    const s = { t: 0, go: 0, grid: map.map(r => [...r]), H: map.length, objs: [], ev: [], over: null, cause: null,
      mods: { flip: false, grav: 1, flipjump: false, gravjump: false, slip: false, slow: false, wind: 0, gust: 0, windjump: false, air: 0, bounce: false, sizejump: false }, flee: def.flee || [], fled: 0,
      ghost: opt.ghost || null, ghostDelay: opt.ghostDelay || 1, ghostAt: null, impatient: !!(opt.impatient || def.hurry), still: 0,
      wrap: !!def.wrap, lock: def.lock === true, hasKey: false, pressed: false, left: def.jumps ?? null, stare: def.stare || null, look: 0, looked: 0, wind: 0, q: null, twinDoor: !!def.twinDoor,
      run: opt.tight ? .9 : 1, pad: opt.tight ? .12 : 0, rec: opt.rec !== false, path: [], lands: [], idle: 0, jumps: 0 };
    const body = (x, y, face) => ({ x: x + .2, y: y + 1 - PH - .001, w: PW, h: PH, size: 'mid', vx: 0, vy: 0, ground: true, coyote: 0, buffer: 0, held: false, face, ride: -1, air: 0, airj: 0, sprung: false });
    s.grid.forEach((row, y) => row.forEach((c, x) => {
      if (c === 'P') s.p = body(x, y, 1);
      else if (c === 'Q') s.q = body(x, y, -1);
      else if (c === 'D') s.door = { x, y };
      else return;
      row[x] = '.';
    }));
    if (def.door) s.door = { x: def.door[0], y: def.door[1] };
    if (def.start) s.p = body(def.start[0], def.start[1], 1);
    s.start = { x: s.p.x, y: s.p.y };
    if (opt.piece && room.piece && room.piece.l === loop) add(s, { k: 'piece', x: room.piece.at[0], y: room.piece.at[1] });
    const spots = opt.teeth || [], button = def.grudge === 'button' && spots[0];
    for (const o of def.objs || []) add(s, button && o.k === 'button' ? { ...o, x: button[0], y: button[1] - 1, grudge: true } : o);
    if (!button) for (const [x, y] of spots) add(s, { k: 'spikes', x, y: y + .1, w: 1, h: .55, d: [0, -.65], dur: .1, on: [x - 1.7, x + 2.7, y - 5, y + 1], grudge: true });
    return s;
  }
  function add(s, o) {
    s.objs.push({ dur: .25, ...o, x0: o.x, y0: o.y, trig: -1 });
    if ((o.k === 'block' && !o.hid) || o.k === 'paint') // these take over the wall tiles they cover, so they look like plain wall
      for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) if (s.grid[y] && s.grid[y][x] === '#') s.grid[y][x] = '.';
  }
  const clone = s => ({ ...s, p: { ...s.p }, q: s.q && { ...s.q }, mods: { ...s.mods }, door: { ...s.door }, objs: s.objs.map(o => ({ ...o })), ev: [], path: [], lands: [] });

  const over = (a, bx, by, bw, bh) => a.x < bx + bw && a.x + a.w > bx && a.y < by + bh && a.y + a.h > by;
  function tile(s, x, y) {
    if (s.wrap) return s.grid[(y + s.H) % s.H][(x + 20) % 20];
    return y < 0 ? '#' : y >= s.H ? '.' : (s.grid[y][x] || '#');
  }
  // The first solid thing this body overlaps, as a rect with the object's index (-1 for wall).
  function hit(s, p, skip = -1) {
    for (let y = Math.floor(p.y); y <= Math.floor(p.y + p.h); y++) for (let x = Math.floor(p.x); x <= Math.floor(p.x + p.w); x++)
      if (tile(s, x, y) === '#' && over(p, x, y, 1, 1)) return { x, y, w: 1, h: 1, i: -1 };
    for (let i = 0; i < s.objs.length; i++) { const o = s.objs[i]; if (o.k === 'block' && i !== skip && over(p, o.x, o.y, o.w, o.h)) return { x: o.x, y: o.y, w: o.w, h: o.h, i }; }
    return null;
  }
  function prog(o, t) {
    if (o.cycle) { const q = ((t + (o.phase || 0)) % o.cycle) / o.cycle, a = q < .5 ? q * 2 : 2 - q * 2; return a * a * (3 - 2 * a); }
    if (o.trig < 0) return 0;
    const e = t - o.trig - (o.wait || 0), a = Math.min(1, e / o.dur);
    if (e <= 0) return 0;
    if (o.back !== undefined && e > o.dur + o.back) return Math.max(0, 1 - (e - o.dur - o.back) / .6);
    return o.ease === 'in' ? a * a : o.ease === 'lin' ? a : a * (2 - a);
  }
  function die(s, cause) { if (!s.over) { s.over = 'dead'; s.cause = cause; s.ev.push({ k: 'die', cause }); } }

  // Change size, feet staying put. If there is no room, nudge sideways, or else stay as you were: it never squashes you.
  function resize(s, p, size) {
    const old = { ...p }, [w, h] = SIZES[size], cx = p.x + p.w / 2, foot = p.y + p.h;
    for (const n of [0, .25, -.25, .5, -.5]) { Object.assign(p, { size, w, h, x: cx - w / 2 + n, y: foot - h }); if (!hit(s, p)) { s.ev.push({ k: 'size', size }); return; } }
    Object.assign(p, old);
  }

  // One body, one frame: running, jumping, falling, landing.
  function move(s, p, x, j) {
    const m = s.mods, [, , run, leap] = SIZES[p.size], mine = p === s.p;
    const dir = x * (m.flip ? -1 : 1), acc = !p.ground ? AIR : m.slip ? 13 : ACC, want = dir * RUN * run * s.run * (m.slow ? .55 : 1) + s.wind * (p.ground ? .4 : 1);
    p.vx += Math.max(-acc * DT, Math.min(acc * DT, want - p.vx));
    if (dir) p.face = dir;
    p.buffer = j && !p.held ? BUFFER : p.buffer - DT; p.held = j;
    p.coyote = p.ground ? COYOTE : p.coyote - DT;
    if (p.ground) p.airj = m.air;
    if (p.buffer > 0 && (p.coyote > 0 || p.airj > 0) && s.left !== 0) {
      const inAir = p.coyote <= 0; if (inAir) p.airj--;
      p.buffer = p.coyote = 0; p.sprung = false;
      if (mine) { s.jumps++; if (s.left !== null) s.left--; }
      if (m.sizejump) resize(s, p, p.size === 'small' ? 'big' : 'small');
      if (m.gravjump) { m.grav *= -1; p.vy = 0; } else p.vy = -JUMP * SIZES[p.size][3] * m.grav * (inAir ? .92 : 1);
      if (m.flipjump) m.flip = !m.flip;
      if (m.windjump) m.wind *= -1;
      if (mine) s.ev.push({ k: 'jump' });
    }
    const rising = p.vy * m.grav < 0;
    p.vy += G * m.grav * DT * (rising && !j && !p.sprung ? CUT : 1);
    p.vy = Math.max(-FALL, Math.min(FALL, p.vy));
    if (!rising) p.sprung = false;

    p.x += p.vx * DT;
    let r = hit(s, p);
    if (r) { p.x = p.vx > 0 ? r.x - p.w - .0001 : r.x + r.w + .0001; p.vx = 0; seen(s, r); }
    const wasAir = p.air; p.ground = false; p.ride = -1;
    p.y += p.vy * DT; p.air += DT;
    r = hit(s, p);
    if (r) {
      const down = p.vy > 0;
      p.y = down ? r.y - p.h - .0001 : r.y + r.h + .0001;
      p.vy = 0; seen(s, r);
      if (down === m.grav > 0) {
        p.ground = true; p.ride = r.i; p.air = 0;
        if (wasAir > .15 && mine) { s.ev.push({ k: 'land' }); if (s.rec && m.grav > 0) s.lands.push([Math.floor(p.x + p.w / 2), Math.round(p.y + p.h)]); }
        if (m.bounce && !s.objs.some(o => o.k === 'flat' && p.x + p.w / 2 > o.x && p.x + p.w / 2 < o.x + o.w)) { // the castle floor: hold jump to go high
          p.vy = -(j ? 15.5 : 9.5) * leap; p.sprung = !j; p.ground = false; p.coyote = 0; if (mine) s.ev.push({ k: 'boing' });
        }
      } else if (!down && mine) s.ev.push({ k: 'bonk' });
    }
    if (s.wrap) { const cx = p.x + p.w / 2, cy = p.y + p.h / 2; if (cx < 0) p.x += 20; else if (cx >= 20) p.x -= 20; if (cy >= s.H) p.y -= s.H; else if (cy < 0) p.y += s.H; }
  }
  // Doors and keys that run away: d hops to the next place on the list when the player comes near.
  function scamper(s, d, f) {
    const p = s.p, cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    if (d.t0 !== undefined) {
      const a = Math.min(1, (s.t - d.t0) / .45);
      d.x = d.from[0] + (d.to[0] - d.from[0]) * a; d.y = d.from[1] + (d.to[1] - d.from[1]) * a; d.hop = Math.sin(a * Math.PI);
      if (a === 1) { delete d.t0; d.hop = 0; }
      return 'busy';
    }
    if (f && cx > f.on[0] && cx < f.on[1] && (f.on.length < 3 || (cy > f.on[2] && cy < f.on[3]))) { d.t0 = s.t; d.from = [d.x, d.y]; d.to = f.to; s.ev.push({ k: 'flee', key: d !== s.door }); return 'ran'; }
    return '';
  }

  function step(s, inp) {
    if (s.over) return;
    const p = s.p, m = s.mods, all = s.q ? [p, s.q] : [p];
    s.t += DT;
    if (!s.go && (inp.x || inp.j)) s.go = s.t;
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    const inside = r => cx > r[0] && cx < r[1] && (r.length < 3 || (cy > r[2] && cy < r[3]));

    // 1. Traps wake up and move
    for (let i = 0; i < s.objs.length; i++) {
      const o = s.objs[i];
      if (o.trig < 0 && s.fled >= (o.st || 0) && (!o.btn || s.pressed) && (!o.key || s.hasKey) && (!o.on || inside(o.on)) && (!o.air || !p.ground)) {
        o.trig = s.t;
        if (o.set) { Object.assign(m, o.set); s.ev.push({ k: 'mod', o }); }
        else if (o.on || o.btn || o.key) s.ev.push({ k: 'trap', o });
      }
      if (o.drop && !o.n && all.some(b => b.ground && b.ride === i)) { o.n = 1; o.x0 = o.x; o.y0 = o.y; o.d = [0, 13]; o.dur = .8; o.wait = .1; o.ease = 'in'; o.trig = s.t; s.ev.push({ k: 'trap', o }); }
      if (o.regrow && o.trig >= 0 && s.t - o.trig > o.regrow && !all.some(b => over(b, o.x0 - .2, o.y0 - .2, o.w + .4, o.h + .4))) { o.trig = -1; o.x = o.x0; o.y = o.y0; s.ev.push({ k: 'regrow', o }); continue; } // a step you need again comes back once you are out of its way
      if (!o.d) continue;
      if (o.hush && o.n !== s.jumps) { o.n = s.jumps; o.from = o.a || 0; o.trig = s.t; if (s.jumps && o.k === 'block') s.ev.push({ k: 'hush' }); } // comes one d closer with every jump
      const a = o.hush ? o.a = o.from + (s.jumps - o.from) * Math.min(1, (s.t - o.trig) / o.dur) : prog(o, s.t), ny = o.y0 + o.d[1] * a; let nx = o.x0 + o.d[0] * a;
      if (o.round) nx = (nx + 2.5) % 22.5 - 2.5; // goes off the right edge and comes back on the left
      const dx = nx - o.x, dy = ny - o.y;
      if (!dx && !dy) continue;
      const ox = o.x, oy = o.y; o.x = nx; o.y = ny;
      if (o.k === 'anvil' && a === 1) { s.hasKey = true; s.lock = false; s.ev.push({ k: 'clang', o }); } // on the devil's head: he was sitting on the key
      if (o.k !== 'block') continue;
      for (const b of all) {
        if (b.ride === i && b.ground) { // carried along, unless the floor drops faster than you do
          b.x += dx; if (hit(s, b, i)) b.x -= dx;
          if (Math.abs(dy) < .25) b.y += dy;
        }
        if (over(b, o.x, o.y, o.w, o.h)) {
          if (b.y + b.h <= oy + .03) { b.y = o.y - b.h - .001; if (b.vy > 0) b.vy = 0; }
          else if (b.y >= oy + o.h - .03) { b.y = o.y + o.h + .001; if (b.vy < 0) b.vy = 0; }
          else if (b.x + b.w / 2 < ox + o.w / 2) b.x = o.x - b.w - .001; else b.x = o.x + o.w + .001;
        }
        if (hit(s, b)) return die(s, b === p ? 'squash' : 'twin');
      }
    }

    // 2. The player, and the twin who does it back to front
    s.wind = m.wind && (!m.gust || s.t % m.gust < m.gust * .5) ? m.wind : 0;
    move(s, p, inp.x, inp.j);
    if (s.q) move(s, s.q, -inp.x, inp.j);

    // 3. What touches them
    for (const b of all) {
      const end = c => die(s, b === p ? c : 'twin');
      for (const o of s.objs) {
        if (o.gone) continue;
        if (o.k === 'spikes' && over(b, o.x + .14 - s.pad, o.y + .12 - s.pad, o.w - .28 + 2 * s.pad, o.h - .12 + s.pad)) return end('teeth');
        if (o.k === 'haz' && (!o.on || o.trig >= 0) && over(b, o.x + .1, o.y + .1, o.w - .2, o.h - .2)) return end(o.skin);
        if (o.k === 'spring' && b.vy >= 0 && over(b, o.x + .1, o.y + .7, .8, .3)) { b.vy = -(o.pow || 24); b.sprung = true; b.coyote = 0; b.ground = false; s.ev.push({ k: 'spring', o }); }
        if (o.k === 'pad' && m.grav !== o.g && over(b, o.x + .1, o.y + (o.g > 0 ? 0 : .75), .8, .25)) { m.grav = o.g; b.vy = 0; b.coyote = 0; s.ev.push({ k: 'grav' }); }
        if (o.k === 'fake' && inDoor(b, o)) { if (o.eat) return end('door'); o.gone = true; s.ev.push({ k: 'poof', o }); }
        if (o.k === 'button' && !s.pressed && over(b, o.x + .1, o.y + .75, .8, .25)) { s.pressed = true; s.ev.push({ k: 'press', o }); }
        if (o.k === 'bottle' && over(b, o.x + .25, o.y + .3, .5, .7)) { o.gone = true; resize(s, b, o.size); }
        if (o.k === 'paint' && !o.seen && over(b, o.x + .15, o.y + .15, o.w - .3, o.h - .3)) { o.seen = true; s.ev.push({ k: 'reveal' }); }
        if (o.k === 'piece' && over(b, o.x + .1, o.y + .1, .8, .8)) { o.gone = true; s.ev.push({ k: 'piece', o }); }
        if (o.k === 'key') {
          const was = scamper(s, o, (o.flee || [])[o.n || 0]); if (was === 'ran') o.n = (o.n || 0) + 1;
          if (!was && over(b, o.x + .1, o.y + .1, .8, .8)) { if (o.bite) return end('key'); o.gone = true; s.hasKey = true; s.lock = false; s.ev.push({ k: 'key' }); }
        }
      }
      if (!s.wrap && b.y + b.h > s.H + .02) return end('pit'); // swallowed by the level
    }

    // 4. Your last run comes after you, starting from your first move
    if (s.ghost && s.go) {
      const at = s.ghost[Math.floor((s.t - s.go - s.ghostDelay) * 60)];
      if (at && !s.ghostAt) s.ev.push({ k: 'ghost' });
      s.ghostAt = at || null;
      if (at && Math.abs(at[0] + PW / 2 - p.x - p.w / 2) < (PW + p.w) / 2 - .15 && Math.abs(at[1] + PH / 2 - p.y - p.h / 2) < (PH + p.h) / 2 - .15) return die(s, 'self');
    }
    const moving = Math.abs(p.vx) > .3 || !p.ground;
    s.still = moving ? 0 : s.still + DT;
    if (s.go && !moving) s.idle += DT;
    if (s.impatient && s.go && s.still > 1.2) {
      s.still = 0; add(s, { k: 'haz', skin: 'drop', x: p.x - .1, y: Math.max(0, p.y - 9), w: .8, h: 1.2, d: [0, 12], dur: .75, ease: 'in' });
      s.ev.push({ k: 'drop' });
    }
    if (s.rec && s.go && moving) s.path.push([+p.x.toFixed(2), +p.y.toFixed(2)]);

    // 5. His eyes: 0 shut, 1 about to open, 2 open. Moving (or, reversed, standing still) in front of open eyes is the end.
    if (s.stare) {
      let t = s.t % s.stare.beat.reduce((a, b) => a + b[1], 0), i = 0; while (t >= s.stare.beat[i][1]) t -= s.stare.beat[i++][1];
      const now = s.stare.beat[i][0]; if (now !== s.look) s.ev.push({ k: ['shut', 'peek', 'stare'][now] });
      s.looked = now === 2 ? (s.look === 2 ? s.looked + DT : 0) : 0; s.look = now;
      if (s.go && s.looked > WARN && (s.stare.still ? s.still > .3 : Math.abs(p.vx) > .8 || !p.ground)) return die(s, 'stare');
    }

    // 6. The door
    const was = scamper(s, s.door, s.flee[s.fled]); if (was === 'ran') s.fled++;
    if (!was && inDoor(s.twinDoor ? s.q : p, s.door)) {
      if (!s.lock) { s.over = 'clear'; s.ev.push({ k: 'clear' }); } else if (!s.knock) { s.knock = true; s.ev.push({ k: 'locked' }); }
    }
  }
  function inDoor(p, d) { const x = p.x + p.w / 2, y = p.y + p.h / 2; return x > d.x + .15 && x < d.x + .85 && y > d.y - .9 && y < d.y + 1; }
  function seen(s, r) { const o = s.objs[r.i]; if (o && o.hid && !o.seen) { o.seen = true; s.ev.push({ k: 'reveal' }); } }

  // Floor tiles where teeth (or the button) may turn up: plain floor, open above, away from start, doors and other traps.
  function spots(room, loop) {
    const s = create(room, loop), out = [];
    const busy = (x, y) => (Math.abs(x + .5 - s.p.x) < 2.5 && Math.abs(y - s.p.y) < 4) || (Math.abs(x - s.door.x) < 2 && Math.abs(y - s.door.y) < 4) || s.flee.some(f => Math.abs(x - f.to[0]) < 2)
      || s.objs.some(o => !['mod', 'button'].includes(o.k) && !o.btn && o.x0 !== undefined && x > o.x0 - 2 && x < o.x0 + (o.w || 1) + 1);
    for (let y = 2; y < s.H - 1; y++) for (let x = 1; x < 19; x++)
      if (tile(s, x, y) === '#' && [1, 2].every(n => tile(s, x, y - n) === '.') && [-1, 1].every(n => tile(s, x + n, y) === '#' && tile(s, x + n, y - 1) === '.') && !busy(x, y)) out.push([x, y]);
    return out;
  }
  return { DT, PW, PH, create, clone, step, spots };
})();
if (typeof module !== 'undefined') module.exports = Sim;
