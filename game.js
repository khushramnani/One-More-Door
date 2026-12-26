// Drawing, input, menus and the loop. Rules live in sim.js, levels in levels.js.
const $ = id => document.getElementById(id), cv = $('c'); let g = cv.getContext('2d'); // the dance borrows g for its own canvas
const STAGES = ROOMS.flatMap((room, r) => room.loops.map((_, l) => ({ r, l })));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const KEY = 'one-more-door';
const LINK = 'https://one-more-door.vercel.app'; // goes with everything they share. Written out, so a test server never sends its own address
const LAST = ROOMS.findLastIndex(r => !r.bonus); // the last room of the main road
const name = r => r > LAST ? `Bonus ${r - LAST}` : `Level ${r + 1}`, plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
// past: rooms beaten or skipped. low: fewest deaths in one go at a room. room: a room half way through. daily: today's one attempt. by: deaths on the road, in the forever loop and at today's door, counted since version 6. got: trophies given, feats and days: what some of them need. streak: days running at today's door, the last one counted, and whether the free miss is left. last: the day they were last here. pieces: of the front door, by room. runs: the last five in the forever loop.
let save = { v: 6, past: {}, top: 0, low: {}, by: { road: 0, loop: 0, day: 0 }, got: {}, feats: {}, days: 0, streak: { n: 0, day: '', spare: true }, last: '', pieces: {}, runs: [], room: null, daily: null, key: false, won: {}, seen: {}, stage: 0, max: 0, deaths: 0, skips: 0, lost: {}, causes: {}, habits: {}, paths: {}, stars: {}, idle: 0, best: 0, music: true, sound: true, done: false };
try {
  const raw = localStorage.getItem(KEY), old = JSON.parse(raw);
  if (old && !(old.v >= 6)) try { localStorage.setItem(`${KEY}-before-6`, raw); } catch {} // a way back
  if (old) { save = { ...save, ...old, v: 6 }; if (!old.v) { delete save.path; if (old.done) save.max = 21; save.stage = Math.min(old.done ? 21 : save.stage, 21); save.max = Math.min(save.max, 21); save.done = false; } // four rooms were added before the last one
    if (!(old.v >= 3)) { // eleven more went in before it: what was room 12 (doors 33 to 36) is now room 23 (doors 66 to 69)
      const at = i => i > 32 ? i + 33 : i, was = save.done ? 37 : save.max; save.won = {}; for (let i = 0; i < was; i++) save.won[at(i)] = 1;
      for (const k of ['stars', 'paths', 'habits']) { save[k] = { ...save[k] }; if (save[k][11]) { save[k][22] = save[k][11]; delete save[k][11]; } }
      save.stage = save.done ? 33 : at(save.stage); save.max = save.done ? 69 : at(save.max); // finished before? the new rooms are waiting
    }
    if (!(old.v >= 4)) { // then five breathers of two doors each, one after every fourth room; and mute became two switches
      const door = i => i + 2 * Math.min(5, Math.floor(i / 12)), room = r => +r + Math.min(5, Math.floor(r / 4)), move = (o, f) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [f(+k), v]));
      save.won = move(save.won, door); for (const k of ['stars', 'paths', 'habits']) save[k] = move(save[k], room);
      save.stage = door(save.stage); save.max = door(save.max); if (save.mute) save.music = save.sound = false; delete save.mute;
    }
    if (!(old.v >= 5)) { // rooms now open a few at a time: work out which ones are behind them
      const reached = STAGES[save.max] ? STAGES[save.max].r : 0; ROOMS.forEach((room, r) => { if (r < reached || save.won[STAGES.findLastIndex(x => x.r === r)]) save.past[r] = 1; });
    }
    if (!(old.v >= 6)) Road.upgrade(ROOMS, save); }
} catch {}
if (!STAGES[save.stage]) save.stage = 0;
const track = (name, data) => { try { posthog.capture(name, data); } catch {} }; // counted by PostHog, set up in index.html; without it nothing happens. Only numbers, plain words and true or false
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
addEventListener('storage', e => { try { const other = e.key === KEY && JSON.parse(e.newValue); if (other && other.v === save.v) { save = { ...save, ...other }; soundText(); if (mode === 'map') shelf(); } } catch {} }); // played in another tab: go on from there, or the next store() would wipe it

let mode = 'title', s, at, run = null, tries = 0, clock = 0, timer = 0, iris = 1, irisAt = [10, 5], shake = 0, freeze = 0, swirl = 0, bits = [], T = 30, ox = 0, oy = 0, dpr = 1, laugh = 0, walk = 0, squish = 0, lastSay = '', later = null, mood = 'idle', roomDeaths = 0, scored = false, hinted = false, spin = 0, dim = 0, fell = [10, 9], cam = 0, stains = [], remark = '', ouch = 0, crack = 0, snapped = false, helped = false, sure = false, grin = 0, nagged = false, V = { x: 1, y: 1, w: 18, h: 10 }, E = { a: 0, b: 20 }, rows = 10, sunk = 0, D = { x: 17, y: 11, k: .7, tall: false }, U = 1, hand = false, upright = false, quiet = 0; // E: how far the scenery goes, left and right. rows: how many tiles fit the height of the screen, sunk: how far the view is moved down at rest to have the floor in it (phones only). U: how much bigger or smaller menus and counters are drawn. hand: a phone held sideways. upright: they insist on portrait. quiet: seconds until his bubble goes. roomDeaths: in this go at the room, scored: played from its first door without skipping, so it counts for stars, hinted: they asked for the trick
const keys = new Set(); let padX = 0, padJ = false, tapJ = false; // tapJ: a jump pressed and let go between two frames still counts

// ---- running a level ----
function say(text, then) {
  lastSay = text; $('say').textContent = text; quiet = 1.8 + text.length * .06; Sound.play('mumble', text, mode === 'dead' ? .28 : 0);
  if (!calm.matches) $('say').animate([{ transform: 'scale(.88)' }, { transform: 'scale(1.05)' }, { transform: 'none' }], 170);
  later = then ? { text: then, t: 1.5 } : null;
}
function look() {
  const p = LOOKS[at.r], st = document.documentElement.style;
  st.setProperty('--b', p[0]); st.setProperty('--h', p[1]); st.setProperty('--g', p[2]); st.setProperty('--a', p[3]);
  Sound.room(at.r, mode === 'map' ? null : ROOMS[at.r].sound);
}
function enter(stage, fresh = true) {
  const said = mode === 'clear' && remark; at = stage; remark = ''; sure = false; if (fresh) { tries = 0; stains = []; helped = false; }
  if (!run && !at.l) { roomDeaths = 0; scored = true; hinted = false; }
  note();
  spin = sight().view === 'flip' ? Math.PI : 0;
  attempt(); look(); layout(); cam = camTo(); iris = 0; irisAt = [s.p.x + .3, s.p.y + .4];
  const line = ROOMS[at.r].loops[at.l].say; if (said) later = { text: line, t: 1.1 }; else say(line); mood = said ? 'sulk' : 'idle'; hud(); // let him finish sulking first
}
function attempt() {
  const room = ROOMS[at.r], def = room.loops[at.l], opt = {};
  if (def.ghost && !run && save.paths[at.r]) { opt.ghost = save.paths[at.r]; opt.ghostDelay = 1 + Math.min(1.5, tries * .15); } // your old self gets slower if it keeps winning
  opt.piece = !run && !save.pieces[at.r];
  if (def.grudge && !(run && run.day)) { // today's door is the same for everybody, so it holds no grudges.
    // grow teeth where they like to land, or hurry them along if they dawdle
    const habit = save.habits[at.r] || [], spots = Sim.spots(room, at.l), near = p => Math.min(9, ...habit.map(h => Math.abs(h[0] - p[0]) + Math.abs(h[1] - p[1])));
    const spot = spots.sort((a, b) => near(a) - near(b))[0];
    if (save.idle > 2.5) opt.impatient = true; else if (spot && habit.length && near(spot) < 4) opt.teeth = [spot];
  }
  s = Sim.create(room, at.l, opt); bits = bits.slice(-60); swirl = ouch = 0; tapJ = nagged = false; mode = 'play'; laugh = 0;
}
function note() { // how far into the room, and at what price, so leaving and coming back does not cost the stars
  if (run) return;
  save.room = { r: at.r, l: at.l, n: roomDeaths, scored, hinted };
}
// How the room is seen: today's door lays its own trick of the light over it.
const sight = () => { const { view, dark } = ROOMS[at.r].loops[at.l], m = run && run.day && run.day.mod; return { view: m === 'flip' || m === 'tilt' ? m : view, dark: m === 'dark' ? 1 : dark }; };
const pips = (n, now) => `<span class="pips" role="img" aria-label="door ${now + 1} of ${n}">${Array.from({ length: n }, (_, l) => `<i class="${l < now ? 'past' : l === now ? 'now' : ''}"></i>`).join('')}</span>`;
function hud() {
  const doors = ROOMS[at.r].loops, left = !run && scored ? Road.earned(roomDeaths, doors.length) : 0; // one dot for each door of the level, and the stars he has not broken yet
  const stars = left ? `<span class="hold" role="img" aria-label="${plural(left, 'star')} left">${[1, 2, 3].map(k => starSvg(left >= k, snapped && k === left + 1 ? 'snap' : '')).join('')}</span>` : '';
  $('level').innerHTML = run ? run.day ? `Today<span class="row">${pips(5, run.doors)}</span>` : `Door ${run.doors + 1}` : `<span>${name(at.r)} <em>${ROOMS[at.r].name}</em></span><span class="row">${pips(doors.length, at.l)}${stars}</span>`; snapped = false;
  $('deaths').innerHTML = run ? `<span><b>${run.lives}</b> ${run.lives === 1 ? 'life' : 'lives'}</span>` : `<span><b>${roomDeaths}</b> ${roomDeaths === 1 ? 'death' : 'deaths'}</span>`;
  const want = run ? '' : canSkip() ? sure ? 'Sure?' : 'Skip it?' : tries >= 3 && !helped ? 'The trick?' : ''; // help comes to them: hardly anyone opens the pause menu when they are cross
  $('offer').textContent = want; if ($('offer').hidden === !!want) { $('offer').hidden = !want; layout(); }
}
const SKIP = 8; // deaths on one door before he lets you walk round it
const canSkip = () => !run && tries >= SKIP && !ROOMS[at.r].bonus;
function skip() { track('skip', { r: at.r + 1, l: at.l + 1 }); save.skips++; delete save.paths[at.r]; scored = false; if (mode === 'pause') resume(); next(); }
$('offer').onclick = () => {
  $('offer').blur(); if (mode !== 'play' && mode !== 'dead') return;
  if (sure) return skip();
  if (canSkip()) { sure = true; say('Skip it? Press that again. I will act surprised.'); } else { helped = hinted = true; say(ROOMS[at.r].loops[at.l].tip); }
  hud();
};
const pick = a => a[Math.floor(Math.random() * a.length)];
const JEERS = { // on top of what each door has to say
  any: ['Go on. Once more. I have all day.', 'My gran did this one. Backwards.', 'Is your jump button all right? Are you?', 'I am not laughing. This is just my face.', 'You were so confident. That was the best bit.', 'I have met doors with better reflexes.', 'That was a practice one. Right?',
    'Your friends got past this. I am only saying.', 'You could always skip it. I would never bring it up. Daily.', 'Same plan again? Bold.', 'I was not even looking and I saw that.', 'Breathe. Then do it wrong again.', 'So that is what a plan looks like.', 'I could move the door closer. I will not.', 'Do it again. I blinked.'],
  teeth: ['They did not even chew.', 'You brush my teeth with your whole body.', 'Crunchy.', 'The pointy bits are bad. Write that down.'], pit: ['Down is the easy direction.', 'You and the floor should talk.', 'Nice dive. No water, though.', 'You missed the ground. How?'], squash: ['You look better flat.', 'Now you will fit under the door.', 'Hold that shape.'] };
const jeer = cause => { const n = save.lost[at.r]; return pick([...JEERS.any, ...(JEERS[cause] || []), ...(JEERS[cause] || []), ...(n > 9 ? [`${n} deaths on this level. I am having a plaque made.`, `${n} times. I have started naming them.`] : [])].filter(l => l !== lastSay)); };
function died(cause) {
  const def = ROOMS[at.r].loops[at.l], p = s.p;
  mode = 'dead'; timer = 0; freeze = .07; shake = cause === 'squash' ? .3 : .13; mood = 'laugh'; grin = (grin + 1 + Math.floor(Math.random() * (FACES.length - 1))) % FACES.length; tries++; /* never the same face twice running */ sure = false; let price = ''; fell = [p.x + .3, Math.min(p.y, 10) + .4];
  save.deaths++; save.causes[cause] = (save.causes[cause] || 0) + 1; save.by[run ? run.day ? 'day' : 'loop' : 'road']++; if (run) run.lives--; if (run && run.day) { save.daily.lives = run.lives; save.daily.deaths[run.doors]++; save.daily.over = run.lives <= 0; if (save.daily.over) track('daily_done', { doors: run.doors, lives: 0 }); } if (!run) save.lost[at.r] = (save.lost[at.r] || 0) + 1;
  if (!run) { // stars break in front of you; nothing else is ever taken
    roomDeaths++;
    const now = Road.earned(roomDeaths, ROOMS[at.r].loops.length); if (scored && now < Road.earned(roomDeaths - 1, ROOMS[at.r].loops.length)) { snapped = true; price = now === 2 ? pick(['Oops. That was your third star.', 'I broke a star. It was in my way. It was yours.']) : pick(['There goes the second star. Crunch.', 'Another star. You keep leaving them near me.']); }
    if (price) crack = 1; note();
  }
  const under = Math.floor(p.y + p.h - .01); if (cause === 'squash' && s.mods.grav > 0 && (s.grid[under] || [])[Math.floor(p.x + p.w / 2)] === '#') p.y = under - p.h; // the block pushed them into the floor: put them back on it
  let foot = s.mods.grav < 0 ? p.y : p.y + p.h; if (!p.ground && s.mods.grav > 0) while (foot < s.H - .5 && (s.grid[Math.floor(foot)] || [])[Math.floor(p.x + p.w / 2)] !== '#') foot = Math.floor(foot) + 1;
  const under9 = cause === 'teeth' ? s.objs.findIndex(o => o.k === 'spikes' && o.trig >= 0 && o.d && o.d[1] < 0 && Math.abs(o.x + o.w / 2 - p.x - p.w / 2) < (o.w + p.w) / 2) : -1;
  stains = [...stains, { x: p.x + p.w / 2, y: foot, by: under9 }].slice(-14); // proof that you got a bit further this time. by: the hidden teeth that did it, so the mark hides with them
  if (cause === 'squash') { const o = s.objs.find(o => o.k === 'block' && o.y < p.y && p.x < o.x + o.w && p.x + p.w > o.x && p.y < o.y + o.h && p.y + p.h > o.y); if (o) o.y = p.y + p.h - .14 - o.h; burst(p.x + .3, p.y + p.h - .1, 8, LOOKS[at.r][3]); }
  else if (cause !== 'pit') { burst(p.x + .3, p.y + .4, 16, LOOKS[at.r][2]); burst(p.x + .3, p.y + .4, 6, LOOKS[at.r][3]); }
  const bitten = cause === 'teeth' && s.objs.some(o => o.grudge && o.trig >= 0 && Math.abs(o.x - p.x) < 1.3);
  const near = Math.hypot(p.x - s.door.x, p.y - s.door.y) < 2.6;
  const enough = at.r < 7 ? 5 : 8, told = !run && tries >= enough && (tries - enough) % 2 === 0; // enough is enough: say the answer
  let line = price ? price : told ? def.tip : !run && tries === 3 ? 'There is a button up there. It knows the trick. I would never press it.' : canSkip() && tries === SKIP + (at.r < 7 ? 0 : 1) ? 'You may skip this one now. I will tell everybody.' : bitten ? 'You always land there. I took notes.' : cause === 'drop' ? 'You were taking too long. I got bored.'
    : cause === 'self' && tries < 3 ? `Killed by yourself. That is ${save.causes.self} times now.`
    : near && tries % 3 === 2 ? pick(['So close. I could smell the hinges.', 'You touched it with your heart.', 'One step. ONE.'])
    : s.t < 1.3 && tries % 4 === 3 ? pick(['That was quick.', 'New record.', 'Did you even start?'])
    : save.deaths % 50 === 0 ? `Death number ${save.deaths}. I baked a cake. It has teeth.`
    : !run && tries % 7 === 0 ? `That is ${tries} tries on this one. Watch my eyes.` : tries > def.dead.length && Math.random() < .6 ? jeer(cause) : def.dead[(tries - 1) % def.dead.length];
  if (!price && !told && line === lastSay && def.dead.length > 1) line = pick(def.dead.filter(d => d !== line));
  say(line); if (price) Sound.play('snap'); else if (save.deaths % 3 === 0) Sound.play('laugh'); hud(); boast(Road.award(ROOMS, save)); store(); // some trophies are for dying
}
function cleared() {
  mode = 'clear'; timer = 0; irisAt = [s.door.x + .5, s.door.y];
  if (s.lands.length) save.habits[at.r] = s.lands.slice(-6);
  save.idle = s.idle;
  if (!run) save.paths[at.r] = s.path.slice(0, 900);
  mood = 'shock'; confetti(s.door.x + .5, s.door.y, lastDoor() || (run && MILES[run.doors + 1]) ? 90 : 40);
  const n = tries + 1, N = ['Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty'][n - 6] || n;
  remark = run ? !run.day && MILES[run.doors + 1] || '' : !tries ? pick(['First try? Fine.', 'Lucky.', 'Hm. I was not looking.', 'Beginner. Luck.']) : tries >= 5 ? pick([`${N} tries. Proud?`, `${N} tries. I counted them. Fondly.`, 'Fine. That door was broken anyway.', 'I let you have that one.', 'You must be so tired. Good.']) : '';
  if (remark) { say(remark); mood = 'sulk'; }
}
const MILES = { 5: 'Five doors. Here, have a life. It has been used.', 10: 'Ten. I had a bet on four.', 15: 'Fifteen. Do you not have a home? Oh. Right.', 20: 'Twenty. Please stop. I am running out of doors.', 30: 'Thirty. I am not angry. I am only breathing loudly.', 50: 'Fifty. I will be telling my gran about you.' };
const lastDoor = () => !run && at.l === ROOMS[at.r].loops.length - 1; // of this room
const beat = () => lastDoor() ? 1.2 : .4; // how long a win is enjoyed before the lights close in
function next() {
  if (run) {
    const end = run.day && run.doors === 4; run.doors++;
    if (run.day) { save.daily.doors = run.doors; if (end) { save.daily.over = true; save.days++; track('daily_done', { doors: 5, lives: run.lives }); } } else { save.best = Math.max(save.best, run.doors); if (run.doors % 5 === 0) run.lives++; }
    boast(Road.award(ROOMS, save)); store(); return end ? finish() : enter(draw1());
  }
  const { r } = at, was = STAGES.indexOf(at), i = was + 1, beaten = mode === 'clear', first = !Road.finished(ROOMS, save, r); if (beaten) save.won[was] = 1; // or else it was skipped
  if (STAGES[i] && i === save.max + 1) save.max = i; // seen: doors reached; max: how far without jumping ahead on the map
  if (STAGES[i] && STAGES[i].r === r) { save.stage = i; save.seen[i] = 1; enter(STAGES[i]); return store(); }
  const opened = () => ROOMS.map((_, r) => r).filter(r => Road.open(ROOMS, save, r)), had = opened(), prize = beaten && Road.settle(ROOMS, save, r, scored ? roomDeaths : null, hinted);
  if (beaten) track('room', { r: r + 1, stars: prize.got, deaths: prize.d ?? -1, first });
  save.past[r] = 1; save.room = null; if (r === LAST) save.done = true; if (r === ROOMS.length - 1) save.key = true;
  fresh = opened().filter(r => !had.includes(r));
  const to = STAGES.findIndex(x => x.r === Road.next(ROOMS, save, r)), ending = r === LAST ? 'door' : r === ROOMS.length - 1 ? 'key' : ''; save.stage = to; const cups = Road.award(ROOMS, save); store();
  if (beaten) celebrate(to, was, ending, prize); else ending ? finish(ending) : toMap(to, was);
  boast(cups);
}
let fresh = []; // rooms that the last win opened
// A trophy: a small card at the top that comes and goes by itself, one after the other. It never stops the game.
const CUP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M6 3h12v2h4v3a5 5 0 0 1-4.600 5A6 6 0 0 1 13.500 16v2H17v3H7v-3h3.500v-2A6 6 0 0 1 6.600 13 5 5 0 0 1 2 8V5h4zM6 7H4v1a3 3 0 0 0 2 2.800zM18 7v3.800A3 3 0 0 0 20 8V7z"/></svg>', waiting = [];
// Every trophy is one of the landmarks from the map (MARKS), 31 is the cake.
const ART = { first: 0, some: 5, more: 27, all: 19, clean: 17, threes: 12, stars: 20, climb: 13, perfect: 4, still: 7, again: 22, hint: 10, daily5: 18, daily20: 29, loop10: 9, loop20: 24, pieces: 3, cake: 31, chew: 1, floor: 6, self: 23, week: 14 }, artSvg = id => id in ART ? markSvg(ART[id]) : CUP;
const iconSvg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${d}"/></svg>`;
function boast(won) { waiting.push(...won); if ($('toast').hidden) card(); }
function card() { const t = waiting.shift(); $('toast').hidden = true; if (!t) return; $('toast').innerHTML = `${t.icon ? iconSvg(t.icon) : artSvg(t.id)}<span>${t.label || 'Trophy'}<b>${t.name}</b>${t.how}</span>`; $('toast').hidden = false; place(); setTimeout(card, 3200); }
function place() { // never over his bubble, nor over what was just beaten: on the win screen it sits on the foot of the dance, or under it on a phone held sideways
  const won = mode === 'dance', r = $('dance').getBoundingClientRect(); $('toast').classList.toggle('low', won || (hand && ['play', 'dead', 'clear'].includes(mode)));
  $('toast').style.cssText = won ? `left:${r.left + r.width / 2}px;bottom:auto;` + (hand ? `top:${Math.min(r.bottom + 8, innerHeight - 66)}px` : `top:${r.bottom - 6}px;translate:-50% -100%`) : '';
}
function verdict({ got, had, d }, doors) { // what the stars nearly were
  const over = got && got < 3 && got >= had ? d - Road.most(got + 1, doors) : 0;
  return d === null ? 'Stars count from the first door. No short cuts.' : over && over < 5 ? `${plural(over, 'death')} fewer and ${got === 2 ? 'the third star was yours' : 'I could not have kept the second star'}.`
    : d && got > had && Road.most(got, doors) === d ? 'One more death and I would have had that star.' : '';
}
// A level is done: the little guy dances, and the dance is filmed as it plays so it can be sent to someone.
let since = 0, clip = null, reel = null, filmed = null;
const shutRoom = () => ROOMS.findIndex((x, r) => x.bonus && !Road.open(ROOMS, save, r)); // the next bonus room to open, -1 when all of them are
function tally({ low, d }, more, doors) {
  const won = fresh.find(r => ROOMS[r].bonus);
  return won ? `${ROOMS[won].name} just opened.` : ROOMS[at.r].piece && !save.pieces[at.r] ? 'You walked past something of yours.' : d !== null && d < low ? `New best. It was ${low}.`
    : more === 2 || more === 3 ? `${plural(Road.most(more, doors), 'death')} at most gets ${more} stars.` : '';
}
function celebrate(i, was, ending, prize) {
  const n = roomDeaths; mode = 'dance'; since = clock; show('won'); Sound.play('win');
  const { r } = at, doors = ROOMS[r].loops.length, more = (save.stars[r] || 0) + 1, near = verdict(prize, doors);
  $('wonStars').hidden = !prize.got; $('wonStars').innerHTML = [1, 2, 3].map(k => starSvg(prize.got >= k, k > prize.got && k <= prize.had ? 'kept' : '')).join(''); $('wonStars').setAttribute('aria-label', plural(prize.got, 'star') + (prize.had > prize.got ? `, you keep your ${prize.had}` : '')); $('wonNote').textContent = tally(prize, near ? 0 : more, doors); // near already says what the next star takes
  $('better').hidden = more > 3 || !!ending; $('better').innerHTML = more === 1 ? 'Again' : `Again for <span role="img" aria-label="${more} stars">${starSvg(1).repeat(Math.min(more, 3))}</span>`; $('better').onclick = () => { track('again', { r: r + 1 }); cut(); play(STAGES.find(x => x.r === r)); };
  $('wonSay').textContent = near || (!n ? 'Not one death. I am checking the tape.' : pick(n < 6 ? ['Enjoy it. It gets worse.', 'Dance now. Cry later.', 'Very nice. The next one hates you.'] : [`${n} deaths and you dance about it.`, 'You call that dancing? You call that winning?', 'Show your friends. Leave out the part where you died.', `Only ${n} deaths. Put that on a shirt.`]));
  $('onward').textContent = ending ? `Get your ${ending}` : STAGES[i].r === r ? 'Back to the map' : `Next: ${ROOMS[STAGES[i].r].name}`; $('onward').onclick = () => { cut(); ending ? finish(ending) : toMap(i, was); }; // he walks there on the map
  if (!$('toast').hidden) place(); // everything is where it stays now
  $('onward').focus(); paintDance(); film(); soon('onward', 3);
}
// Nobody has to press anything to keep playing: the button fills up and then presses itself. Doing something else calls it off.
let auto = null;
const soon = (id, of) => { stay(); auto = { b: $(id), t: 0, of }; };
const stay = () => { if (auto) auto.b.style.removeProperty('--p'); auto = null; };
function count(dt) { // stands still while the player is in another window
  if (!auto || !document.hasFocus()) return false;
  auto.t += dt; auto.b.style.setProperty('--p', Math.min(1, auto.t / auto.of)); if (auto.t < auto.of) return false;
  const { b } = auto; stay(); b.click(); return true;
}
const cut = () => { const r = reel; reel = null; if (r && r.state !== 'inactive') r.stop(); };
function film() {
  const c = $('dance'), file = `one-more-door-${name(at.r).toLowerCase().replace(' ', '-')}`, ready = (blob, end) => { clip = new File([blob], `${file}.${end}`, { type: blob.type }); done(); };
  let done; filmed = new Promise(r => done = r); clip = null; $('share').disabled = false; $('share').lastChild.textContent = 'Share';
  try {
    const type = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm'] /* the first one plays in every chat app */.find(t => MediaRecorder.isTypeSupported(t)), film = c.captureStream(30), song = Sound.track(), bits = []; if (song) film.addTrack(song);
    const r = reel = new MediaRecorder(film, { mimeType: type, videoBitsPerSecond: 4e6 }), still = () => { if (reel === r) c.toBlob(b => ready(b, 'png')); };
    r.ondataavailable = e => bits.push(e.data); r.onerror = still;
    r.onstop = () => { film.getTracks().forEach(t => t.stop()); if (reel !== r) return; const kind = type.split(';')[0], b = new Blob(bits, { type: kind }); b.size ? ready(b, kind.slice(6)) : still(); };
    r.start(); setTimeout(() => { if (r.state !== 'inactive') r.stop(); }, 4000);
  } catch { c.toBlob(b => ready(b, 'png')); } // no video in this browser: a picture will do
}
async function share() {
  const waited = !clip, mine = filmed; stay(); $('share').disabled = true;
  if (waited) { $('share').lastChild.textContent = 'Filming'; await mine; if (mine !== filmed || mode !== 'dance') return; }
  $('share').disabled = false; $('share').lastChild.textContent = 'Share';
  if (await send(waited) && mode === 'dance' && mine === filmed) soon('onward', 3); // sent: on we go
}
async function send(waited) {
  const n = roomDeaths, data = { files: [clip], text: `I beat ${name(at.r).toLowerCase()} of One More Door${scored ? ` with ${plural(n, 'death')}` : ''}. Your turn. ${LINK}` }; // in the text: some apps drop a url sent next to a file
  try { if (navigator.canShare && navigator.canShare(data)) { await navigator.share(data); track('share', { kind: 'dance' }); return true; } } catch (e) { if (e.name === 'AbortError') return true; if (waited) { $('share').lastChild.textContent = 'Tap to send'; return false; } } // they closed the share sheet
  const a = document.createElement('a'); a.href = URL.createObjectURL(clip); a.download = clip.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); $('share').lastChild.textContent = 'Saved'; track('share', { kind: 'dance' }); return true;
}
// Forever loop: levels you have already beaten, in any order and sometimes back to front.
function draw1() {
  if (run.day) { const o = run.day.doors[run.doors]; run.mirror = run.day.mod === 'mirror'; return STAGES.find(x => x.r === o.r && x.l === o.l); }
  const pool = STAGES.filter((x, i) => save.won[i] && !run.last.includes(x)), x = pick(pool);
  run.last = [...run.last, x].slice(-3); run.mirror = Math.random() < .5 && !ROOMS[x.r].loops[x.l].objs.some(o => o.k === 'anvil'); return x; // he does not swap sides, so anvils must not either
}
// Today's door: five doors, three lives, one go, and the same for everybody (Road.daily). It is written down after every door and every death, so it can be left and picked up again until midnight.
const today = () => new Date().toLocaleDateString('en-CA'); // 2026-12-25
const LIGHT = { mirror: ['Back to front', 'I built it all back to front today.'], dark: ['Lights out', 'I am saving electricity today.'], flip: ['Upside down', 'I hung the house the wrong way up today.'], tilt: ['All at sea', 'The house is a boat today. Do not ask.'] };
const enoughDoors = () => Object.keys(save.won).length >= 6, mine = () => save.daily && save.daily.day === today() && save.daily; // what they have done of today's door, if anything
const inRow = n => n > 1 ? `${n} days running` : '', tomorrow = n => LIGHT[Road.light(n + 1)][0]; // n: the number of today's door
function daily() {
  let came = null; if (!mine()) { save.daily = { day: today(), doors: 0, lives: 3, deaths: [0, 0, 0, 0, 0], over: false }; came = Road.turnUp(save, save.daily.day); track('daily', { streak: came.n }); boast(Road.award(ROOMS, save)); store(); }
  const { doors, lives, over } = save.daily, day = Road.daily(ROOMS, save.daily.day);
  if (over) { run = { day, doors, lives }; return finish(); }
  const news = !came ? '' : came.forgiven ? 'You missed a day. I pretended not to notice. Once.' : came.lost ? `Your ${came.lost} days in a row are gone. I ate them.` : came.n % 7 === 0 ? 'A whole week. Do you not have a door to go to? Oh. Right.' : '';
  forever({ day, doors, lives }); say(news || LIGHT[day.mod][1], ROOMS[at.r].loops[at.l].say);
}
// The last five goes at the forever loop.
function log() {
  if (!run || run.day || run.logged) return; run.logged = true;
  if (run.doors) { save.runs = [{ doors: run.doors, t: Math.round(run.t), day: today(), best: run.doors > run.was }, ...save.runs].slice(0, 5); store(); }
}
const runRows = () => save.runs.map(({ doors, t, day, best }) => [`${plural(doors, 'door')}${best ? ', a new best' : ''}`, `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}, ${new Date(day + 'T12:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`]);
const fill = (id, rows) => $(id).replaceChildren(...rows.flatMap(([k, n]) => { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = n; return [a, b]; }));
const causes = () => Object.entries(save.causes).sort((a, b) => b[1] - a[1]);
const WHO = { pit: ['Floor truster', 'You believed in floors. Repeatedly.'], teeth: ['Chew toy', 'Mostly eaten in small bites.'], squash: ['Pancake', 'You never did look up.'], door: ['Door taster', 'You tried them all. They tried you too.'],
  self: ['Own worst enemy', 'Nobody beat you as often as you did.'], mouth: ['Slow snack', 'It was behind you the whole time.'], drop: ['Professional waiter', 'You stood still. In here.'], stare: ['Bad liar', 'You cannot keep still. You cannot even pretend.'], twin: ['Terrible twin', 'You looked after yourself. Only yourself.'], key: ['Finger food', 'You will pick up anything.'],
  none: ['Suspicious', 'Not one death. I am checking the tape.'] };
const NAMES = { pit: 'Swallowed by the floor', teeth: 'Bitten', squash: 'Squashed', door: 'Eaten by a door', self: 'Killed by yourself', mouth: 'Chewed from behind', drop: 'Bored me to death', stare: 'Caught moving', twin: 'Lost the twin', key: 'Bitten by a key' };
const who = () => WHO[(causes()[0] || ['none'])[0]];
const starRows = () => [['Stars', `${Road.stars(save)} of ${ROOMS.length * 3}`], ...(save.key ? [] : [['Stars I want for the key', ROOMS[ROOMS.length - 1].bonus]])];
const deathRows = () => causes().map(([k, n]) => [NAMES[k], n]);
// The trophy room: things on shelves, the front door they are putting back together, and what killed them. Pick anything and he talks about it.
const DEATHS = { pit: 6, teeth: 1, squash: 2, door: 3, self: 23, mouth: 11, drop: 29, stare: 15, twin: 5, key: 30 }; // the landmark for each way to die
function cups() {
  const all = Road.trophies(ROOMS, save), n = all.filter(t => t.won).length, have = Object.keys(save.pieces).length, ways = causes().slice(0, 5);
  mode = 'cups'; show('cups'); $('cups').scrollTop = 0;
  const tell = (b, name, how) => { for (const x of $('case').querySelectorAll('button')) x.setAttribute('aria-pressed', x === b); $('cupName').textContent = name; $('cupHow').textContent = how; };
  const put = (id, html, says) => { $(id).innerHTML = html; [...$(id).querySelectorAll('button')].forEach((b, i) => { b.onclick = () => tell(b, ...says[i]); }); };
  put('cupList', all.map(t => `<li><button class="${t.won ? 'won' : ''}" aria-label="${t.hid ? 'A secret one' : t.name}${t.won ? '' : ', not yours yet'}">${t.hid ? '<b>?</b>' : artSvg(t.id)}</button></li>`).join(''),
    all.map(t => t.hid ? ['???', 'Not telling. You will know when it happens.'] : [t.name, t.how + (t.won ? ' Yours.' : t.of > 1 ? ` ${t.n} of ${t.of}.` : '')]));
  const bits = ROOMS.map((x, r) => [x, r]).filter(([x]) => x.piece);
  put('bitList', bits.map(([{ piece }, r], i) => `<button class="bit${i} ${save.pieces[r] ? 'won' : ''}" aria-label="${piece.name}${save.pieces[r] ? '' : ', missing'}">${iconSvg(piece.icon)}</button>`).join(''),
    bits.map(([{ name, piece }, r]) => [piece.name, save.pieces[r] ? piece.tale : save.past[r] ? `Missing. Somewhere in ${name}.` : 'Missing. Somewhere further on.']));
  tell(null, n === all.length ? 'All of them. Please find another hobby.' : n ? `${n} of ${all.length}. I dust them. With my tongue.` : 'Empty. It echoes in here.', have === 5 ? 'And your whole front door. You never did shut it, did you?' : `${have} of 5 bits of your front door. The rest are in the quiet levels.`);
  $('numName').textContent = who()[0]; $('numSay').textContent = save.deaths ? `${who()[1]} ${plural(save.deaths, 'death')} so far.` : who()[1];
  $('numbers').innerHTML = ways.map(([k, n]) => `<li>${markSvg(DEATHS[k])}<span>${NAMES[k]}</span><b>${n}</b><i style="width:${Math.max(4, n / ways[0][1] * 100)}%"></i></li>`).join('');
  $('cupBack').focus({ preventScroll: true });
}
function leave() { mode = 'map'; show('world'); if (WorldMap.stale) toMap(WorldMap.chosen); /* the window changed in there */ $('toCups').focus({ preventScroll: true }); }
const SQUARES = { '🟩': '#5bd6a0', '🟨': '#ffd23f', '🟥': '#ff5c6c', '⬛': '#ffffff38' };
function finish(ending = '') {
  const key = ending === 'key', day = run && run.day, all = day && run.doors === 5, was = run && run.was, better = run && !day && run.doors > was;
  log(); mode = 'end'; $('end').querySelector('.imp').dataset.mood = all || better ? 'sulk' : 'laugh'; Sound.play(run && !all && !better ? 'laugh' : 'win'); Sound.hold(true);
  $('endTop').textContent = all ? 'All five. Fine. Tomorrow I will do better.' : day ? 'That was today. One go, I said. Come back tomorrow.' : better ? was ? `A new best. It was ${was}. I was hoping you would fail sooner.` : 'Your first best. It will not last.' : run ? `The loop got you. Your best is ${save.best}.` : key ? 'That was my last key. The house is yours. All of it. You are a:' : 'Fine. Have your door back. I kept the key. You are a:';
  $('endName').textContent = day ? `${run.doors} of 5 doors` : run ? plural(run.doors, 'door') : key ? 'Home owner' : who()[0]; $('endWhy').textContent = key ? 'Nobody has ever got in before. I do not know what happens now. Tea?' : day ? '' : run ? pick(['So close to nothing.', 'There was always one more.', 'I can do this for ever. Can you?']) : who()[1];
  if (day) $('endWhy').innerHTML = [...Road.squares(save.daily)].map(e => `<i class="sq" style="background:${SQUARES[e]}"></i>`).join(''); // the shared text keeps the emoji
  fill('endList', day ? [['Today', LIGHT[day.mod][0]], ['Deaths', save.daily.deaths.reduce((a, b) => a + b, 0)], ['Days finished', save.days], ...(save.streak.n ? [['Days in a row', save.streak.n]] : []), ['Tomorrow', tomorrow(day.n)]] : run ? runRows() : [...starRows(), ['Deaths', save.deaths], ...deathRows().slice(0, 2)]); // the rest is in the trophy room
  $('again').textContent = run && !day ? 'One more try' : 'Forever loop';
  $('copy').lastChild.textContent = 'Share'; show('end'); $('again').focus();
}
function show(id) { stay(); for (const k of ['title', 'menu', 'end', 'world', 'won', 'cups']) $(k).hidden = k !== id; $('hud').hidden = $('say').hidden = !!id; touchUI(); if (!$('toast').hidden) place(); }
const begun = () => save.max || Object.keys(save.seen).length || Object.keys(save.past).length;
function toTitle() { // only ever seen on the first visit: after that the map is home
  run = null; at = STAGES[save.stage]; look(); attempt(); mode = 'title'; mood = 'idle'; iris = 1; spin = 0; show('title'); Sound.hold(true);
}
function shelf() { // the corner of the map: stars, and two things to do besides the road
  const ok = enoughDoors(), need = 6 - Object.keys(save.won).length, row = (id, title, small, lock) => { $(id).innerHTML = `${title}<small>${lock ? `${LOCK}${lock}` : small}</small>`; $(id).classList.toggle('shut', !!lock); }, d = mine(), left = Road.until(save), { n: no, mod } = Road.daily(ROOMS, today()), streak = inRow(Road.running(save, today()));
  const extra = ROOMS[shutRoom()], n = Road.stars(save), of = extra ? extra.bonus : ROOMS.length * 3, opens = extra ? `opens ${extra.name}` : ''; // the nearest goal: the total of all stars looks too far away
  $('total').innerHTML = `${starSvg(1)}<span>${n} / ${of}${opens && `<small>${opens}</small>`}</span>`; $('total').style.setProperty('--p', n / of); $('total').setAttribute('aria-label', `${n} of ${of} stars${opens && `, ${opens}`}`);
  row('today', "Today's door", !d ? LIGHT[mod][0] + (streak && ` · ${streak}`) : d.over || !d.deaths ? `Tomorrow: ${tomorrow(no).toLowerCase()}` : `${d.doors} of 5, ${d.lives} ${d.lives === 1 ? 'life' : 'lives'} left`, left && `${left} more ${left === 1 ? 'level' : 'levels'}`);
  const icon = (id, badge, label) => { $(id).querySelector('.badge').innerHTML = badge; $(id).title = label; $(id).setAttribute('aria-label', label); }, all = Road.trophies(ROOMS, save), got = all.filter(t => t.won).length;
  icon('forever', ok ? save.best || '' : LOCK, 'Forever loop' + (!ok ? `: ${plural(need, 'more door')}` : save.best ? `. Your best is ${save.best}` : '')); $('forever').classList.toggle('shut', !ok); icon('toCups', got || '', `Trophies: ${got} of ${all.length}`);
}
// The map. from = the stage just finished, so the little guy walks on to the next door.
function toMap(i = save.stage, from = null) {
  log(); run = null; mode = 'map'; Sound.start(); Sound.hold(false); show('world'); mood = 'idle';
  const news = fresh.filter(r => r !== STAGES[i].r).map(r => ROOMS[r].name); shelf();
  WorldMap.show(save, i, from, fresh, i => {
    $('go').disabled = false; $('go').textContent = 'Play'; const { r, l } = STAGES[i], n = save.stars[r] || 0, d = save.lost[r] || 0, low = save.low[r], skipped = save.past[r] && !save.won[i], tail = l && skipped ? ' You walked round this one. I told everybody.' : low !== undefined ? ` Your best is ${plural(low, 'death')}.` : d ? ` ${d} ${d === 1 ? 'death' : 'deaths'} here so far.` : '', bit = !l && ROOMS[r].piece && !save.pieces[r] ? ' Something of yours is in here.' : ''; at = STAGES[i]; look();
    $('tale').textContent = ROOMS[r].tale; const first = news.splice(0).join(' and ');
    $('goal').textContent = first ? `${first} just opened.` : (l ? `${ROOMS[r].name}, door ${l + 1} of ${ROOMS[r].loops.length}.` : n === 3 ? `${ROOMS[r].name}. Three stars. Show-off.` : Road.skipped(ROOMS, save, r) ? `${ROOMS[r].name}. You skipped a door here. Beat them all for a star.` : `${ROOMS[r].name}. ${plural(Road.most(n === 1 ? 2 : 3, ROOMS[r].loops.length), 'death')} at most gets ${n === 1 ? 2 : 3} stars.`) + (bit || tail);
  }, r => { // a locked room: he will talk about it, but that is all
    const more = ROOMS[r].bonus - Road.stars(save); $('tale').textContent = ROOMS[r].tale; $('go').disabled = true; $('go').textContent = 'Locked';
    $('goal').textContent = `${ROOMS[r].name}. ${ROOMS[r].bonus ? `Opens at ${ROOMS[r].bonus} stars. ${more} to go.` : r === LAST ? 'Opens when every other level is beaten or skipped.' : 'Get closer first. Every level you beat opens another.'}`;
  }); fresh = [];
  $('go').focus({ preventScroll: true }); if (from !== null) soon('go', 2.8); // time to walk there and read one line
}
function play(stage = STAGES[save.stage]) {
  run = null; const { room } = save, same = room && room.r === stage.r && room.l === stage.l;
  roomDeaths = same ? room.n : 0; scored = !!same && room.scored !== false; hinted = !!same && !!room.hinted; Sound.start(); Sound.hold(false); sideways(); enter(stage); show(null);
}
function forever(more) { roomDeaths = 0; scored = false; run = { doors: 0, lives: 3, last: [], mirror: false, t: 0, was: save.best, ...more }; Sound.start(); Sound.hold(false); sideways(); enter(draw1()); show(null); }
function pause() {
  if ((mode !== 'play' && mode !== 'dead') || (run && run.lives <= 0)) return; // no way back from the last life
  if (mode === 'dead') attempt();
  mode = 'pause'; paint(); Sound.hold(true); show('menu'); sure = false; $('skip').textContent = 'Skip'; $('skip').hidden = !canSkip(); $('hint').hidden = !!run || tries < 3;
  $('menuSay').textContent = run && run.day ? 'Go if you like. I will keep your place until midnight. And your deaths.' : tries > 4 ? `${tries} deaths here. Hint: my eyes look at what is about to get you.` : 'No shame. Some shame.';
  $('resume').focus();
}
function resume() { mode = 'play'; Sound.hold(false); sideways(); show(null); letGo(); document.activeElement.blur(); }
function letGo() { keys.clear(); setPad(0); padJ = tapJ = false; $('jump').classList.remove('on'); } // let go of everything

// ---- input ----
const MENUS = ['title', 'pause', 'end', 'map', 'dance', 'cups'];
const MAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'j', KeyW: 'j', Space: 'j' };
addEventListener('keydown', e => {
  if (!auto && (e.code === 'Escape' || e.code === 'KeyP')) return mode === 'cups' ? leave() : mode === 'pause' ? resume() : pause();
  if (auto && (e.code === 'Escape' || e.code.startsWith('Arrow') || e.code === 'Tab')) stay();
  if (MENUS.includes(mode)) return; // buttons handle their own keys
  if (e.code === 'KeyR' && mode === 'play') return attempt();
  if (e.code === 'KeyM') return toggle('music');
  if (e.code === 'KeyN') return toggle('sound');
  if (e.code === 'KeyH' && !$('offer').hidden) return $('offer').click();
  if (MAP[e.code]) { e.preventDefault(); if (!e.repeat) { keys.add(MAP[e.code]); if (MAP[e.code] === 'j') tapJ = true; hurry(); } }
});
addEventListener('keyup', e => keys.delete(MAP[e.code]));
const hurry = () => { if (mode === 'dead' && timer > .22) timer = 9; }; // any press skips the wait after a death
const coarse = matchMedia('(pointer: coarse)'), pocket = /iPhone|iPod|Android.+Mobile/.test(navigator.userAgent), finger = () => pocket || coarse.matches; let touch = finger(); // pocket: says it is a phone, which phone simulators do too
const phone = () => pocket || (coarse.matches && Math.min(screen.width, screen.height) < 600); // asks about the browser, the finger and the screen, never the window: a small or zoomed window on a computer is not a phone
function sideways() { // phones play in landscape. Where the browser cannot turn itself (iPhones), #turn asks them to
  const e = document.documentElement; if (phone() && !upright && e.requestFullscreen) (document.fullscreenElement ? Promise.resolve() : e.requestFullscreen({ navigationUI: 'hide' })).then(() => screen.orientation.lock('landscape')).catch(() => {});
}
$('upright').onclick = () => { upright = true; layout(); };
$('sideways').hidden = !document.documentElement.requestFullscreen; $('sideways').onclick = sideways; // for a phone with its rotation locked
function turned(on) { // the card that asks them to turn the phone comes or goes. Nobody is dropped back into the middle of a jump
  $('turn').hidden = !on; letGo(); if (MENUS.includes(mode)) return;
  Sound.hold(on); if (!on && s.t > 0) pause();
}
function touchUI() { $('pad').hidden = $('jump').hidden = !touch || MENUS.includes(mode); layout(); }
addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !touch) { touch = true; touchUI(); } });
const setPad = x => { padX = x; $('pad').children[0].classList.toggle('on', x < 0); $('pad').children[1].classList.toggle('on', x > 0); };
const side = e => { const r = $('pad').getBoundingClientRect(); setPad(e.clientX < r.left + r.width / 2 ? -1 : 1); };
$('pad').addEventListener('pointerdown', e => { $('pad').setPointerCapture(e.pointerId); side(e); hurry(); });
$('pad').addEventListener('pointermove', e => { if (padX) side(e); }); // slide the thumb to turn round
$('jump').addEventListener('pointerdown', e => { $('jump').setPointerCapture(e.pointerId); padJ = tapJ = true; $('jump').classList.add('on'); hurry(); });
for (const k of ['pointerup', 'pointercancel']) { $('pad').addEventListener(k, () => setPad(0)); $('jump').addEventListener(k, () => { padJ = false; $('jump').classList.remove('on'); }); }
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('blur', () => { keys.clear(); pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else if (mode === 'map') shelf(); }); // back again: it may be another day
$('play').onclick = () => { track('start'); play(); }; // the first visit goes straight into the first level
$('go').onclick = () => { save.stage = WorldMap.chosen; store(); play(); }; $('toMap').onclick = $('home').onclick = () => toMap();
const teased = f => () => { if (enoughDoors()) f(); else $('tale').textContent = 'That is for people who have beaten six doors.'; };
$('forever').onclick = teased(() => forever()); $('again').onclick = () => forever(); $('today').onclick = () => { if (Road.until(save)) $('tale').textContent = `That is for people who got through the first ${Road.SOON} levels.`; else if (mine() && !mine().deaths) $('tale').textContent = `One go a day. You had it. Tomorrow it is ${tomorrow(Road.daily(ROOMS, today()).n).toLowerCase()}.`; else daily(); }; // no deaths written down: played before version 6
for (const k of ['pointerdown', 'keydown']) addEventListener(k, () => { if (mode !== 'title') Sound.start(); }); // the map can be the first thing on screen, and sound has to wait for a touch
for (const k of ['pointerdown', 'wheel']) $('world').addEventListener(k, stay, { passive: true }); // looking round the map, or at the buttons in its corners: no hurry
$('retry').onclick = () => { $('retry').blur(); mode === 'play' ? attempt() : hurry(); }; $('share').onclick = share;
$('toCups').onclick = cups; $('cupBack').onclick = leave; $('pause').onclick = pause; $('resume').onclick = resume;
$('skip').onclick = () => { if (sure) return skip(); sure = true; $('skip').textContent = 'Sure?'; $('menuSay').textContent = 'No stars for this go, then. Press it again.'; };
$('hint').onclick = () => { $('menuSay').textContent = ROOMS[at.r].loops[at.l].tip; $('hint').hidden = helped = hinted = true; $('resume').focus(); };
const ICONS = { music: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z', sound: 'M4 9.500v5h4l5 4v-13l-5 4zM16.500 9a4.500 4.500 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11' };
for (const box of document.querySelectorAll('.icons')) box.insertAdjacentHTML('afterbegin', ['music', 'sound'].map(k => `<button class="round" data-k="${k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[k]}"/></svg></button>`).join(''));
const soundText = () => { for (const b of document.querySelectorAll('[data-k]')) { const { k } = b.dataset; b.classList.toggle('off', !save[k]); b.setAttribute('aria-label', `${k === 'music' ? 'Music' : 'Sound'} is ${save[k] ? 'on' : 'off'}`); } Sound.set(save.music, save.sound); };
const toggle = k => { save[k] = !save[k]; soundText(); store(); };
for (const b of document.querySelectorAll('[data-k]')) b.onclick = () => toggle(b.dataset.k);
$('copy').onclick = async () => {
  const day = run && run.day, kind = day ? 'day' : run ? 'loop' : 'end', text = (day ? `One More Door, day ${day.n}: ${LIGHT[day.mod][0].toLowerCase()}\n${Road.squares(save.daily)} ${run.doors} of 5 doors, ${run.lives ? `${run.lives} ${run.lives === 1 ? 'life' : 'lives'} left` : 'no lives left'}${save.streak.n > 1 ? `, ${inRow(save.streak.n)}` : ''}\n${run.doors === 5 ? 'The devil is sulking. Your turn.' : 'The devil wins. Your turn.'}` : run ? `One More Door: I got through ${plural(run.doors, 'door')} in the forever loop.` : save.key && $('endName').textContent === 'Home owner' ? `I got the spare key in One More Door. ${Road.stars(save)} stars, ${save.deaths} deaths.` : `One More Door says I am a "${$('endName').textContent}" after ${save.deaths} deaths. ${$('endWhy').textContent}`) + '\n' + LINK;
  if (touch && navigator.share) try { await navigator.share({ text }); return track('share', { kind }); } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text); $('copy').lastChild.textContent = 'Copied'; track('share', { kind }); } catch { $('copy').lastChild.textContent = 'Could not copy'; }
};

// ---- the loop ----
let last = 0, debt = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
  clock += dt; portraits();
  if (count(dt) || !$('turn').hidden) return;
  if (mode === 'dance') paintDance(); else if (mode === 'map') WorldMap.draw(dt);
  if (mode !== 'title' && MENUS.includes(mode)) return;
  const playing = mode === 'play'; Sound.live(playing && s.look === 2, playing ? s.wind : 0, playing && ROOMS[at.r].sound === 'climb' ? Math.round((1 - s.p.y / s.H) * 12) : 0);
  if (later && mode === 'play' && (later.t -= dt) < 0) { say(later.text); mood = 'idle'; }
  if (mode === 'play' && !nagged && !s.stare && s.still > 6) { nagged = true; say(pick(['Take your time. I am not going anywhere. Neither are you.', 'Are you loading?', 'Scared? It is only a door.', 'I can hear you thinking. It is not helping.'])); }
  shake = Math.max(0, shake - dt); laugh = mode === 'dead' ? Math.min(1, laugh + dt * 9) : Math.max(0, laugh - dt * 9); if (mode === 'play' && mood === 'laugh') mood = 'idle';
  const def = sight(), lit = !def.dark || mode === 'title' || (def.dark === 2 && s.still > .12); dim += ((lit ? 0 : 1) - dim) * Math.min(1, dt * (lit ? 14 : 7));
  const turn = def.view === 'flip' ? Math.PI : def.view === 'jump' ? s.jumps * Math.PI : def.view === 'tilt' ? (calm.matches ? .1 : Math.sin(clock * 1.3) * .17) : 0; spin += (turn - spin) * Math.min(1, dt * 11); squish *= .82; swirl = Math.max(0, swirl - dt * 1.5);
  const slow = dt * (mode === 'clear' && timer < beat() && !calm.matches ? .45 : 1); ouch = Math.max(0, ouch - dt * 1.6); crack = Math.max(0, crack - dt * .8);
  for (const b of bits) { b.vy += (b.paper ? 9 : 30) * slow; if (b.paper) b.vx *= 1 - slow * 1.5; b.x += b.vx * slow; b.y += b.vy * slow; b.life -= slow; } bits = bits.filter(b => b.life > 0);
  if (hand) { // his bubble hangs in the sky: gone once it has been read, and see-through when they are behind it
    if (playing) quiet -= dt; const e = $('say'), behind = [s.p, s.q].some(p => { if (!p) return false; const [x, y] = onScreen([p.x + .3, p.y + .4]).map((v, i) => v * T + (i ? oy : ox)); return x > e.offsetLeft - T && x < e.offsetLeft + e.offsetWidth + T && y < e.offsetTop + e.offsetHeight + T; });
    e.style.opacity = quiet <= 0 ? 0 : Math.min(behind ? .25 : 1, quiet * 3);
  }
  for (const i of ['level', 'deaths']) { // the counters lie over the room too: see-through while the player or the door is behind them
    const e = $(i), r = hand && e.getBoundingClientRect(); e.style.opacity = hand && [[s.p.x + .3, s.p.y + .4], [s.door.x + .5, s.door.y], ...(s.q ? [[s.q.x + .3, s.q.y + .4]] : [])].some(v => { const [x, y] = onScreen(v); return x * T + ox > r.left - T && x * T + ox < r.right + T && y * T + oy > r.top - T && y * T + oy < r.bottom + T; }) ? .35 : '';
  }
  if (freeze > 0) { freeze -= dt; return paint(); }
  cam += (camTo() - cam) * Math.min(1, dt * 9);
  if (mode === 'play') {
    if (run) run.t += dt;
    iris = Math.min(1, iris + dt * 3); debt += dt;
    while (debt >= Sim.DT && mode === 'play') {
      debt -= Sim.DT;
      let x = padX || (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0); if (run && run.mirror) x = -x;
      Sim.step(s, { x, j: padJ || keys.has('j') || tapJ }); tapJ = false; walk += Math.abs(s.p.vx) * Sim.DT; events();
    }
  } else if (mode === 'dead') { timer += dt; iris = Math.min(1, iris + dt * 3); if (timer > .85) run && run.lives <= 0 ? finish() : attempt(); }
  else if (mode === 'clear') { timer += dt; s.p.x += (s.door.x + .5 - s.p.w / 2 - s.p.x) * Math.min(1, slow * 6); iris = Math.max(0, Math.min(1, 1 - (timer - beat()) * 2.6)); if (timer > beat() + .5) next(); }
  paint();
}
function events() {
  for (const e of s.ev.splice(0)) {
    Sound.play(e.k === 'trap' && e.o.k === 'anvil' ? 'whistle' : e.k, e.cause);
    if (e.k === 'die') died(e.cause); else if (e.k === 'clear') cleared();
    else if (e.k === 'trap' && e.o.heavy) setTimeout(() => { if (mode === 'play' || mode === 'dead') { shake = .2; Sound.play('slam'); } }, 180);
    else if (e.k === 'mod') swirl = e.o.set.wind ? 0 : 1; else if (e.k === 'clang') { ouch = 1; shake = .3; mood = 'sulk'; burst(e.o.x + .5, 9, 14, '#fff'); say(pick(['Ow. OW. That was my head.', 'Who left that up there? Oh. Me.', 'Fine! Take the key!', 'I am telling someone about this.'])); }
    else if (e.k === 'press') { shake = .15; say(pick(['You pressed it.', 'Of course you did.', 'What did I say?'])); } else if (e.k === 'key') { burst(s.p.x + .3, s.p.y + .3, 12, LOOKS[at.r][3]); say('A key. How exciting for you.'); } else if (e.k === 'locked') say('Locked. It said so on the padlock.');
    else if (e.k === 'hush') { shake = .12; say(pick(['Shh.', 'Quiet!', 'I heard that.', 'I am trying to sleep.', 'Do you have to?'].filter(l => l !== lastSay))); } else if (e.k === 'regrow') burst(e.o.x + e.o.w / 2, e.o.y + .5, 8, LOOKS[at.r][2]);
    else if (e.k === 'boing') squish = -.35; else if (e.k === 'size') burst(s.p.x + s.p.w / 2, s.p.y + s.p.h / 2, 10, '#fff'); else if (e.k === 'jump') { squish = .3; burst(s.p.x + .3, s.p.y + (s.mods.grav < 0 ? 0 : .8), 3, '#ffffffaa'); } else if (e.k === 'land') { squish = -.3; burst(s.p.x + .3, s.p.y + .8, 4, '#ffffffaa'); }
    else if (e.k === 'poof') { burst(e.o.x + .5, e.o.y, 18, '#fff'); say('That one was painted on.'); } else if (e.k === 'flee') say(pick(e.key ? ['Keys have legs.', 'Not that easy.'] : ['Too slow.', 'It does that.', 'Other way.']));
    else if (e.k === 'piece') { const { piece } = ROOMS[at.r]; save.pieces[at.r] = 1; Sound.play('key'); burst(e.o.x + .4, e.o.y + .4, 18, '#ffd23f'); say(pick(['Hey. Put that back.', 'That was in my drawer.', 'You were not supposed to look there.'])); boast([{ label: 'Your front door', name: piece.name, how: `${Object.keys(save.pieces).length} of 5. Yours to keep, dead or alive.`, icon: piece.icon }, ...Road.award(ROOMS, save)]); store(); }
    else if (e.k === 'ghost' && !tries) say('There you are. And there you are.');
  }
}
function burst(x, y, n, c) { for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = 2 + Math.random() * 7; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 4, r: .06 + Math.random() * .12, c, life: .4 + Math.random() * .5 }); } }
function confetti(x, y, n) { for (let i = 0; i < (calm.matches ? 12 : n); i++) bits.push({ x, y, vx: (Math.random() - .5) * 16, vy: -3 - Math.random() * 9, r: .09 + Math.random() * .08, c: pick([LOOKS[at.r][3], '#fff', '#ffd23f', '#5ff0dc', '#ff8fb1']), life: 1 + Math.random() * .8, paper: Math.random() * 6 + .1 }); }

// ---- drawing, in tile units ----
function layout() {
  const w = innerWidth, h = innerHeight, px = n => Math.round(n * dpr) / dpr, cut = k => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cut-' + k)) || 0; dpr = Math.min(finger() ? 2 : 4, devicePixelRatio || 1); /* zooming in on a computer raises this, and stays sharp */ // whole pixels keep the walls seamless
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const tall = h > w * .95; U = Math.max(1, Math.min(w / 1920, h / 1080)); if (!finger()) U = Math.min(U, tall ? w / 340 : w / 620, tall ? h / 560 : h / 330); document.documentElement.style.setProperty('--u', U); // zoomed far out or far in, menus and counters keep their share of the window
  const low = !tall && h < 480, slim = low || (!tall && (w - 18 * (h - 14) / 11.5) / 2 > 84 * U), top = low ? 4 : slim ? 10 : 54 * U + Math.max(0, cut('t') - 8), home = mode === 'title', keys = touch && !home ? (h >= 700 ? 156 : 108) : 16, help = tall && !home && !$('offer').hidden ? 46 : 0, words = (home ? 200 : 78 + help) * U;
  E = { a: 0, b: 20 }; rows = 10; sunk = 0; hand = phone() && !tall; if (hand) upright = false; document.body.classList.toggle('hand', hand); $('say').style.opacity = '';
  const turn = phone() && tall && !upright && !MENUS.includes(mode); if ($('turn').hidden === turn) turned(turn);
  $('hud').classList.toggle('slim', slim); // slim: counters go in the side margins so the room can be taller
  V = mode !== 'title' && s && s.wrap ? { x: 0, y: 0, w: 20, h: 11 } : { x: 1, y: 1, w: 18, h: 10 }; // rooms without edges show their outermost tiles too
  T = Math.floor(Math.min(w / (V.w + .3), tall ? h * .5 / V.h : (h - top - 4) / (V.h + 1.5)) * dpr) / dpr; ox = px((w - 20 * T) / 2);
  if (hand) { // the room fills the width of the screen, and everything else is laid over it. What does not fit the height is looked up at when they climb
    const l = cut('l'), r = cut('r'), b = cut('b'), seat = s && s.objs.some(o => o.k === 'anvil'), strip = Math.max(58 + b, h * .27), high = s && s.H === 11 && (s.q || s.objs.some(o => o.k === 'spikes' && o.dir === 'd')); // seat: rooms where something has to land on his head keep him in the floor. high: rooms with a twin upstairs or teeth in the ceiling show all of their height. b: the strip iPhones keep for swiping home. strip: the land under the floor, tall enough for thumbs to stay off the running
    const whole = !V.y || (mode !== 'title' && at && sight().view); // rooms that turn or have no edges have to be seen whole
    T = Math.floor(Math.min(whole ? h / V.h : seat ? h / 9 : (h - strip) / (high ? 8 : 6), (w - l - r) / V.w) * dpr) / dpr; ox = px(l + (w - l - r - V.w * T) / 2 - V.x * T); oy = -V.y * T; // height to spare goes to the land, where the thumbs are
    if (!whole) { rows = h / T; sunk = Math.max(0, 8 + (seat ? 2 : strip / T) - rows); }
    const edge = Math.max(8, l), k = Math.min(h * .07, T * .72, Math.max(20, (ox + V.x * T - edge) / 4.4)), free = edge + (seat ? 128 : 4.3 * k * 1.25 + 14), land = h - oy - (9 - sunk) * T, pad = Math.min(50, land - 8 - b);
    D = seat ? { x: 17.05, y: 11 - sunk, k: .72, tall } : { x: (edge + 2.15 * k - ox) / T, y: (4 + 2.3 * k - oy) / T, k: k / T, tall, corner: true };
    const st = document.body.style; st.setProperty('--under', seat ? '0px' : 4.05 * k * 1.25 + 'px'); st.setProperty('--pad', pad + 'px'); st.setProperty('--lift', Math.max(b + 4, (land - pad) / 2) + 'px'); // the buttons sit in the middle of the land, with room round them
    if (!V.y) E = { a: 0, b: 20 }; else { const m = Math.max(10 + ox / T, (w - ox) / T - 10); V = { x: 10 - m, y: 1, w: 2 * m, h: 10 }; E = { a: 8 - m, b: 12 + m }; } // even on both sides, so that it can be mirrored and turned over, and a bit over so that a tilted room has no ends
    $('hud').classList.add('slim'); $('offer').classList.remove('under'); $('offer').style.top = ''; $('say').className = seat ? 'bubble' : 'bubble tail';
    Object.assign($('say').style, { left: free + 'px', right: 'auto', width: 'max-content', maxWidth: Math.min(430, w - r - 64 - free) + 'px', top: '10px', bottom: 'auto', maxHeight: 'none' });
    $('title').style.paddingTop = oy + 1.5 * T + 'px'; $('title').classList.remove('tall'); if (s) cam = camTo(); return;
  }
  oy = px(top - V.y * T + (tall ? 0 : Math.max(0, h - top - (V.h + 1.5) * T) / 2));
  $('offer').classList.toggle('under', tall); $('offer').style.top = tall ? (oy + 11 * T + 8) / U + 'px' : '';
  const st = $('say').style, floor = oy + 11 * T; $('say').className = tall ? 'above' : 'beside';
  if (tall) { // phones: the devil gets everything between the room and the buttons
    const free = h - keys - floor - words, k = Math.max(20, Math.min(w / 5.6, free / 4.3)); D = { x: (w / 2 - ox) / T, y: (floor + words + (free - 4.05 * k) / 2 + 2.3 * k - oy) / T, k: k / T, tall };
    const by = oy + D.y * T - 2.35 * k; Object.assign(st, { left: '16px', right: '16px', top: 'auto', bottom: h - by + 10 + 'px', width: 'auto', maxWidth: '', maxHeight: 'none' });
  } else { // otherwise he sits in the floor on the right, and grows when he laughs
    D = { x: 17.05, y: 11, k: .72, tall }; const left = low && touch ? Math.max(ox + T, 176) : ox + T;
    Object.assign(st, { left: left + 'px', right: 'auto', width: ox + 13.4 * T - left + 'px', top: oy + 11.08 * T + 'px', bottom: 'auto', maxWidth: '', maxHeight: 1.36 * T + 'px' });
  }
  $('title').style.paddingTop = (tall ? floor + 14 : oy + 1.5 * T) + 'px'; $('title').classList.toggle('tall', tall);
}
const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const round = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
function fangs(x, y, w, h, up, n = Math.round(w * 2.5)) {
  const b = w / n, base = up ? y + h : y, tip = up ? y : y + h;
  for (let i = 0; i < n; i++) {
    const a = x + i * b, m = a + b / 2;
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(a, base); g.quadraticCurveTo(a + b * .2, (base + tip) / 2, m, tip); g.quadraticCurveTo(a + b * .8, (base + tip) / 2, a + b, base); g.fill();
    g.fillStyle = '#0002'; g.beginPath(); g.moveTo(m, base); g.lineTo(m, tip); g.quadraticCurveTo(a + b * .8, (base + tip) / 2, a + b, base); g.fill();
  }
}
function door(d, c) {
  const y = d.y - .9 - (d.hop || 0) * 1.3;
  g.save(); g.translate(d.x + .5, y + 1.9); if (d.hop) g.rotate(Math.sin(clock * 40) * .1);
  if (d.hop) for (const k of [-1, 1]) round(k * .22 - .07, -.1, .14, .4 + Math.sin(clock * 40 + k) * .12, .06, c[2]);
  g.fillStyle = c[2]; g.beginPath(); g.roundRect(-.5, -1.95, 1, 1.95, [.5, .5, 0, 0]); g.fill();
  g.fillStyle = c[3]; g.beginPath(); g.roundRect(-.39, -1.83, .78, 1.83, [.39, .39, 0, 0]); g.fill();
  g.fillStyle = '#0002'; g.beginPath(); g.roundRect(-.39, -1.83, .24, 1.83, [.39, 0, 0, 0]); g.fill();
  round(-.06, -1.45, .3, .42, .14, '#ffffffb0'); dot(.23, -.82, .07, c[2]); g.restore();
}
const shapes = {};
function pieceShape(o, c) { // a piece of the front door
  const d = ROOMS[at.r].piece.icon, p = shapes[d] = shapes[d] || new Path2D(d), n = calm.matches ? 0 : Math.sin(clock * 2.5) * .05;
  g.save(); g.translate(o.x + .5, o.y + .5 + n); g.scale(.038, .038); g.translate(-12, -12); g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = c[2]; g.stroke(p); g.fillStyle = '#ffd23f'; g.fill(p, 'evenodd'); g.restore();
}
function keyShape(o, c) {
  const y = o.y - (o.hop || 0) * 1.2 + Math.sin(clock * 3) * .06; g.strokeStyle = c[3]; g.lineWidth = .16; g.lineCap = 'round';
  if (o.hop) for (const k of [.45, .75]) round(o.x + k, y + .6, .08, .3, .03, c[2]);
  g.beginPath(); g.arc(o.x + .24, y + .5, .2, 0, 7); g.moveTo(o.x + .46, y + .5); g.lineTo(o.x + .98, y + .5); g.moveTo(o.x + .78, y + .5); g.lineTo(o.x + .78, y + .7); g.moveTo(o.x + .96, y + .5); g.lineTo(o.x + .96, y + .72); g.stroke(); dot(o.x + .24, y + .5, .07, '#fff');
}
function padlock(d, c) {
  g.strokeStyle = '#fff'; g.lineWidth = .1; g.beginPath(); g.arc(d.x + .5, d.y - .02, .17, Math.PI, 0); g.stroke(); round(d.x + .24, d.y - .02, .52, .42, .08, '#fff'); dot(d.x + .5, d.y + .16, .07, c[2]);
}
function guy(x, y, body, eye, o) {
  const w = o.w || .6, h = o.h || .8; g.save(); g.translate(x + w / 2, y + (o.grav < 0 ? 0 : h)); g.scale(w / .6, h / .8 * (o.grav < 0 ? -1 : 1));
  const q = o.squish || 0; g.scale((o.face || 1) * (1 - q * .5), 1 + q);
  const sw = o.air ? .5 : Math.sin(o.walk * 3.2) * (o.moving ? 1 : 0);
  for (const k of [-1, 1]) round(k * .14 - .06 + sw * k * .09, -.2, .13, .2 - Math.max(0, sw * k) * .06, .05, body);
  round(-.31, -.88, .62, .75, .24, body);
  if (o.scarf) { round(-.32, -.44, .64, .13, .06, o.scarf); const f = Math.sin(clock * 14) * .06; g.fillStyle = o.scarf; g.beginPath(); g.moveTo(-.26, -.42); g.quadraticCurveTo(-.5, -.5 + f, -.72, -.36 + f * 2); g.lineTo(-.66, -.22 + f); g.quadraticCurveTo(-.45, -.36 + f, -.26, -.31); g.fill(); }
  for (const k of [.0, .22]) { dot(k, -.62, .115, eye); dot(k + .035, -.61, .055, o.pupil || '#111'); }
  g.restore();
}
const wallAt = (x, y) => (s.grid[Math.floor(y)] || [])[Math.floor(x)] === '#' || s.objs.some(o => ((o.k === 'block' && (!o.hid || o.seen)) || (o.k === 'paint' && !o.seen)) && x > o.x && x < o.x + o.w && y > o.y && y < o.y + o.h);
function solids(c) {
  for (let y = Math.max(0, Math.floor(cam)); y < Math.min(s.H, cam + 12); y++) for (let x = E.b > 20 ? 1 : 0, n = 20 - x; x < n; x++) if (s.grid[y][x] === '#') {
    let n = 1; while (x + n < 20 && s.grid[y][x + n] === '#') n++;
    rect(x - .01, y - .01, n + .02, 1.03, c[2]); x += n - 1;
  }
  for (const o of s.objs) if (o.k === 'block' && (!o.hid || o.seen)) rect(o.x - .01, o.y - .01, o.w + .02, o.h + .02, o.hid ? c[3] : c[2]);
    else if (o.k === 'paint') { g.globalAlpha = o.seen ? .25 : 1; rect(o.x - .01, o.y - .01, o.w + .02, o.h + .02, c[2]); g.globalAlpha = 1; }
}
// On a phone the land and the sky run on past the walls, which are only two posts then. What is in the room stays between them.
function wings(c) {
  const L = E.a - 1, y = s.H - 2, w = 1 - L; rect(L, y, w, 4, c[2]); rect(19, y, w, 4, c[2]); if (rows === 10 && !sunk) { rect(.72, 0, .3, s.H, c[2]); rect(18.98, 0, .3, s.H, c[2]); } // walls, only where the room is much narrower than the screen
  for (const o of s.objs) if (o.k === 'haz' && o.up) { rect(L, o.y + .5, w, o.h, c[2]); rect(19, o.y + .5, w, o.h, c[2]); } else if (o.k === 'haz' && o.skin !== 'drop' && !o.round && o.x + o.w > 1) rect(L, o.y, w, o.h, c[2]); // a mouth that is already inside has eaten what is behind it
  g.beginPath(); g.rect(1, 0, 18, s.H + 2); g.clip();
}
const camTo = () => Math.max(0, Math.min(s.H - 11 + sunk, s.p.y - (s.H > 11 ? rows * .6 : 2.6))); // tall rooms follow the player up and down, others only when they get near the top of the screen
function hills(c) {
  const home = mode === 'title', sun = [home ? 17 : 15.5 - at.l * 1.2, 3 + at.l * 1.1]; // on the title it keeps out of the words
  dot(...sun, 1.5, '#ffffff66'); dot(...sun, 1.1, '#fffc');
  if (!home || D.tall) for (let i = 0; i < 3; i++) { const x = (i * 8 + clock * .25 * (1 + i * .3)) % (E.b - E.a + 5) + E.a - 3, y = 2.3 + i * 1.1; g.fillStyle = '#ffffff50'; g.beginPath(); g.roundRect(x, y, 2.6, .5, .25); g.roundRect(x + .5, y - .35, 1.3, .6, .3); g.fill(); }
  const ridge = (a, h, k, o) => { g.globalAlpha = o; g.fillStyle = c[1]; g.beginPath(); g.moveTo(E.a - 1, 11); for (let x = Math.floor(E.a); x <= E.b + .5; x += .5) g.lineTo(x, h + Math.sin(x * k + at.r * 2 + h) * a + Math.sin(x * k * 2.3) * .25); g.lineTo(E.b + 1, 11); g.fill(); g.globalAlpha = 1; };
  ridge(1.3, 5.7, .55, .55);
  for (const [x, k, o] of [[4.2, .026, .5], [11.6, .036, .62]]) { // the room's landmark, faded into the hills so it never looks like a trap
    g.save(); g.translate(x, 7.9); g.scale(k, k); for (const [q, d] of markPaths[at.r]) { g.fillStyle = mix(c[1], tint(q, c), q === 'd' ? .34 : .2); g.globalAlpha = o; g.fill(d); } g.restore();
  }
  ridge(.7, 7.7, .8, 1);
  g.globalAlpha = at.l * .14; rect(E.a, 0, E.b - E.a, 11, c[2]); g.globalAlpha = 1;
}
const onScreen = ([x, y]) => { if (run && run.mirror) x = 20 - x; y -= cam; return Math.cos(spin) < 0 ? [20 - x, 12 - y] : [x, y]; }; // where a place in the room is seen, in tiles
function caps() { // the first door shows which keys to press, and they light up. Fingers have buttons for that
  if (touch || run || at.r || at.l || (mode !== 'play' && mode !== 'dead')) return; const c = LOOKS[0];
  for (const [x, w, k] of [[2.2, 1.1, 'l'], [3.45, 1.1, 'r'], [5.1, 3, 'j']]) {
    const on = keys.has(k), y = 3.5 + (on ? .1 : 0), m = x + w / 2; round(x, 3.62, w, 1.1, .22, c[2]); round(x, y, w, 1.02, .22, on ? c[3] : '#fff'); g.fillStyle = c[2];
    if (k === 'j') { g.font = '.58px "Lilita One", "Arial Black", sans-serif'; g.textAlign = 'center'; g.fillText('Space', m, y + .71); } else { const d = k === 'l' ? -1 : 1; g.beginPath(); g.moveTo(m + d * .24, y + .51); g.lineTo(m - d * .17, y + .25); g.lineTo(m - d * .17, y + .77); g.fill(); }
  }
}
function face(c) { // he glances at the trap you are about to walk into
  const p = s.p, up = s.objs.find(o => !o.gone && o.k !== 'mod' && ((o.on && o.trig < 0) || (['paint', 'button', 'bottle'].includes(o.k) && !o.seen && !s.pressed) || o.bite) && s.fled >= (o.st || 0) && Math.abs(o.x + (o.w || 1) / 2 - p.x) < 4.5);
  const at2 = up && Math.sin(clock * 2.2) > -.3 ? [up.x + (up.w || 1) / 2, up.y] : [p.x, p.y], flat = v => { const [x, y] = onScreen(v); return [x - D.x, y - D.y]; };
  const grow = 1 + laugh * (D.tall ? .1 : D.corner ? .25 : .7), k = D.k * grow, aim = flat(fell);
  g.save(); g.translate(D.x + (D.tall ? 0 : D.corner ? 2.15 * (k - D.k) : laugh * .35), D.y + (hand && !D.corner ? sunk - cam : 0) + (D.tall ? 0 : D.corner ? 2.3 * (k - D.k) : 1.75 * (D.k - k)) + 1.75 * k * ouch * .45); g.scale(k * (1 + ouch * .25), k * (1 - ouch * .45));
  devil(g, c, { mood: s.stare && mode === 'play' ? ['shut', 'peek', 'stare'][s.look] : mood, face: grin, t: clock, look: flat(at2), aim: Math.atan2(aim[1], aim[0]), still: calm.matches });
  if (crack && laugh) { // your star, in his way: it hangs over him, then comes apart
    const f = 1 - crack, split = Math.max(0, f - .22) * 2.2, path = new Path2D(STAR); g.globalAlpha = Math.min(1, crack * 3);
    for (const k of [-1, 1]) { g.save(); g.translate(k * split * 1.1, -1.05 + split * split * 1.5 - Math.min(1, f * 9) * .2); g.rotate(k * split * .7); g.scale(.085, .085); g.translate(-12, -12); g.beginPath(); if (k < 0) { g.moveTo(-2, -2); g.lineTo(12, -2); g.lineTo(9.500, 7); g.lineTo(14, 12); g.lineTo(10.500, 24); g.lineTo(-2, 24); } else { g.moveTo(26, -2); g.lineTo(12, -2); g.lineTo(9.500, 7); g.lineTo(14, 12); g.lineTo(10.500, 24); g.lineTo(26, 24); } g.clip(); g.fillStyle = c[3]; g.fill(path); g.lineWidth = 1.6; g.strokeStyle = c[2]; g.stroke(path); g.restore(); }
  }
  g.restore();
}
// The same devil on the map, the pause menu and the result card.
function portraits() {
  for (const e of document.querySelectorAll('canvas.imp')) {
    if (!e.offsetWidth) continue;
    const n = Math.round(e.offsetWidth * dpr * U), h = Math.round(e.offsetHeight * dpr * U); if (e.width !== n || e.height !== h) { e.width = n; e.height = h; }
    const q = e.getContext('2d'), k = Math.min(n / 5, h / 4.4); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, n, h); q.setTransform(k, 0, 0, k, n / 2, h / 2 + .27 * k);
    devil(q, LOOKS[at.r], { mood: e.dataset.mood || 'idle', t: clock, look: [Math.sin(clock * .7), mode === 'map' ? -.8 : .5], still: calm.matches });
  }
}
// The dance: four moves of four beats, starting with a different one on each level. Units: the square card is 10 by 10.
const MOVES = [
  b => ({ y: -Math.abs(Math.sin(Math.PI * b)) * .5, turn: Math.sin(Math.PI * b) * .2, l: -2.4 + Math.sin(b * 6) * .3, r: -.7 - Math.sin(b * 6) * .3 }), // hop and wave
  b => ({ x: Math.sin(Math.PI * b / 2) * 1.2, turn: Math.cos(Math.PI * b / 2) * -.22, face: Math.cos(Math.PI * b / 2) < 0 ? 1 : -1, l: 2.6, r: .5 }), // slide backwards
  b => ({ squish: -.25 + Math.abs(Math.sin(Math.PI * b)) * .4, l: Math.floor(b) % 2 ? -2 : 2.6, r: Math.floor(b) % 2 ? .5 : -1.1 }), // one arm, then the other
  b => ({ face: Math.floor(b * 2) % 2 ? 1 : -1, y: -Math.abs(Math.sin(Math.PI * b * 2)) * .15, l: Math.PI, r: 0 }), // spin with arms out
  b => { const f = b % 2 / 2; return { y: -Math.sin(f * Math.PI) * 1.1, turn: f * f * (3 - 2 * f) * Math.PI * 2, l: -2.2, r: -.9 }; }]; // back flip
function paintDance() {
  const card = $('dance'), q = card.getContext('2d'), c = LOOKS[at.r], t = clock - since, b = t * 3, n = roomDeaths, main = g, big = '"Lilita One", "Arial Black", sans-serif', soft = calm.matches; g = q;
  q.setTransform(card.width / 10, 0, 0, card.width / 10, 0, 0); const sky = q.createLinearGradient(0, 0, 0, 10); sky.addColorStop(0, c[0]); sky.addColorStop(1, c[1]); rect(0, 0, 10, 10, sky);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + (soft ? 0 : t * .25); q.fillStyle = '#ffffff22'; q.beginPath(); q.moveTo(5, 6); q.arc(5, 6, 9, a, a + Math.PI / 12); q.fill(); }
  for (const x of [1.35, 8.65]) { q.save(); q.translate(x, 8.1); q.scale(.024, .024); q.globalAlpha = .4; for (const [k, d] of markPaths[at.r]) { q.fillStyle = tint(k, c); q.fill(d); } q.restore(); }
  rect(0, 8.1, 10, 2, c[2]); for (let i = 0; i < 10; i++) round(i + .08, 8.18, .84, .2, .08, (i + (soft ? 0 : Math.floor(b))) % 2 ? c[3] : '#ffffff40');
  const m = { x: 0, y: 0, turn: 0, squish: 0, face: 1, ...(soft ? { l: -2.4, r: -.7 } : MOVES[(at.r + Math.floor(b / 4)) % 5](b)) };
  q.fillStyle = '#0003'; q.beginPath(); q.ellipse(5 + m.x, 8.12, 1.2 + m.y * .4, .1, 0, 0, 7); q.fill();
  q.save(); q.translate(5 + m.x, 8.1 + m.y); q.scale(3.3, 3.3); q.translate(0, -.44); q.rotate(m.turn); q.translate(0, .44); // turns about his middle
  q.lineCap = 'round'; q.strokeStyle = c[2]; q.lineWidth = .12; for (const [x, a] of [[-.24, m.l], [.24, m.r]]) { q.beginPath(); q.moveTo(x, -.42); q.lineTo(x + Math.cos(a) * .36, -.42 + Math.sin(a) * .36); q.stroke(); }
  guy(-.3, -.8, c[2], '#fff', { face: m.face, walk: b, moving: true, squish: m.squish, scarf: c[3] }); q.restore();
  if (!soft) for (let i = 0; i < 26; i++) { const y = (i * 1.7 + t * (1.4 + i % 3 * .5)) % 9 - .5; q.save(); q.translate((i * 2.93 + Math.sin(t * 2 + i) * .3) % 10, y); q.rotate(i + t * 3); q.scale(1, Math.sin(t * 6 + i)); rect(-.1, -.07, .2, .14, [c[3], '#fff', '#ffd23f', '#5ff0dc', '#ff8fb1'][i % 5]); q.restore(); }
  q.fillStyle = c[2]; q.textAlign = 'center'; q.font = `1.25px ${big}`; q.fillText(`${name(at.r)} beaten`, 5, 1.45); q.font = `.62px ${big}`; if (scored) q.fillText(n ? `with ${n} ${n === 1 ? 'death' : 'deaths'}` : 'without dying once', 5, 2.3);
  q.fillStyle = '#fff'; q.textAlign = 'left'; q.font = `.54px ${big}`; q.fillText(LINK.slice(8), .5, 9.32);
  q.save(); q.translate(8.5, 9.05); q.scale(.42, .42); devil(q, c, { mood: 'sulk', t, look: [-1, -.6], still: soft }); q.restore(); g = main;
}
function paint() {
  const c = LOOKS[at.r], p = s.p, k = T * dpr, whole = E.a ? [E.a, 1, E.b - E.a, 10] : [1, 1, 18, 10];
  g.setTransform(1, 0, 0, 1, 0, 0); rect(0, 0, cv.width, cv.height, c[2]);
  const q = calm.matches ? 0 : shake * .6;
  g.setTransform(k, 0, 0, k, Math.round((ox + (Math.random() - .5) * q * T) * dpr), Math.round((oy + (Math.random() - .5) * q * T) * dpr));
  g.save();
  if (run && run.mirror) { g.translate(20, 0); g.scale(-1, 1); }
  g.beginPath(); g.rect(V.x, V.y, V.w, V.h); g.clip();
  if (Math.abs(spin) > .001) { const z = sight().view === 'tilt' ? .88 : 1; g.translate(10, 6); g.rotate(spin); g.scale(z, z); g.translate(-10, -6); g.beginPath(); g.rect(...whole); g.clip(); }
  const sky = g.createLinearGradient(0, 1, 0, 10); sky.addColorStop(0, c[0]); sky.addColorStop(1, c[1]); rect(E.a, 0, E.b - E.a, 11, sky); g.save(); g.translate(0, -sunk); hills(c); caps(); g.restore();
  if (s.wind && mode !== 'title') for (let i = 0; i < 16; i++) { const n = E.b - E.a + 3, x = ((i * 3.7 + clock * s.wind * 3) % n + n) % n + E.a - 2, y = 1.6 + i * 2.3 % 7.1; g.globalAlpha = .75; round(x, y, .7 + i % 4 * .4, .07, .03, '#fff'); g.globalAlpha = 1; }
  g.save(); g.translate(0, -cam); if (E.b > 20) wings(c);
  if (!s.wrap) { rect(1, s.H - 2, 18, 2, '#0003'); fangs(1, Math.min(s.H, s.H - 10 + sunk + rows) - .65, 18, .65, true, 40); if (E.b > 20) rect(.99, s.H - .01, 18.02, 4, c[2]); }
  if (mode !== 'title') for (const o of s.objs) if (o.k === 'fake' && !o.gone) door(o, c);
  if (mode !== 'title') for (const o of s.objs) if (o.k === 'piece' && !o.gone) pieceShape(o, c); // under the floor, if that is where it is
  door(s.door, c);
  const lock = ROOMS[at.r].loops[at.l].lock; if (lock && !s.hasKey && mode !== 'title') padlock(s.door, c);
  for (const o of s.objs) {
    if (o.k === 'spikes') fangs(o.x, o.y, o.w, o.h, o.dir !== 'd');
    else if (o.k === 'spring') { g.strokeStyle = c[2]; g.lineWidth = .08; g.beginPath(); for (let i = 0; i < 5; i++) g.lineTo(o.x + (i % 2 ? .75 : .25), o.y + 1 - i * .07); g.stroke(); round(o.x + .08, o.y + .62, .84, .14, .07, c[3]); }
    else if (o.k === 'pad') { const b = o.g < 0 ? o.y + 1 : o.y; round(o.x + .05, o.g < 0 ? b - .12 : b, .9, .12, .06, c[3]); for (let i = 0; i < 3; i++) { const f = (clock * 1.2 + i / 3) % 1, y = b + (o.g < 0 ? -1 : 1) * (.3 + f * 1.3), v = o.g < 0 ? -.22 : .22; g.globalAlpha = 1 - f; g.strokeStyle = c[3]; g.lineWidth = .12; g.lineCap = 'round'; g.beginPath(); g.moveTo(o.x + .22, y); g.lineTo(o.x + .5, y + v); g.lineTo(o.x + .78, y); g.stroke(); } g.globalAlpha = 1; }
    else if (o.k === 'button') { round(o.x - .1, o.y + .86, 1.2, .16, .06, '#fff'); g.fillStyle = c[3]; g.beginPath(); g.roundRect(o.x + .1, o.y + (s.pressed ? .8 : .6), .8, s.pressed ? .08 : .28, [.2, .2, 0, 0]); g.fill(); }
    else if (o.k === 'key' && !o.gone) keyShape(o, c);
    else if (o.k === 'anvil') { if (o.trig < 0) rect(o.x + .46, 0, .08, o.y + .05, c[2]); round(o.x - .1, o.y, 1.2, .34, .1, c[2]); rect(o.x + .3, o.y + .3, .4, .4, c[2]); round(o.x + .08, o.y + .62, .84, .28, .08, c[2]); rect(o.x, o.y + .07, .9, .07, '#ffffff50'); }
    else if (o.k === 'bottle' && !o.gone) { const k = o.size === 'big' ? 1.25 : o.size === 'small' ? .8 : 1, y = o.y + 1, x = o.x + .5; round(x - .24 * k, y - .52 * k, .48 * k, .52 * k, .14, c[3]); round(x - .1 * k, y - .72 * k, .2 * k, .26 * k, .04, c[3]); round(x - .13 * k, y - .8 * k, .26 * k, .1 * k, .03, c[2]); g.strokeStyle = '#fff'; g.lineWidth = .08; g.lineCap = 'round'; g.beginPath(); const v = o.size === 'big' ? -.1 : o.size === 'small' ? .1 : 0; g.moveTo(x - .12, y - .24 * k - v); g.lineTo(x, y - .24 * k + v); g.lineTo(x + .12, y - .24 * k - v); g.stroke(); }
    else if (o.k === 'haz' && o.up) { const y = o.y, bite = Math.sin(clock * 9) * .12; rect(1, y + .5, 18, o.h, c[2]); for (let i = 0; i < 20; i++) { g.fillStyle = i % 2 ? '#fff' : '#ffe9ee'; g.beginPath(); g.moveTo(1 + i * .9, y + .55); g.lineTo(1.45 + i * .9, y + (i % 2 ? bite : -bite)); g.lineTo(1.9 + i * .9, y + .55); g.fill(); } for (const x of [8.6, 11.4]) { dot(x, y + 1.5, .55, '#fff'); dot(x, y + 1.32, .24, c[2]); } }
    else if (o.k === 'haz' && o.skin === 'drop') fangs(o.x, o.y, o.w, o.h, false, 1);
    else if (o.k === 'haz') { // the mouth: a wall with teeth down its front
      const r = o.x + o.w, bite = Math.sin(clock * 9) * .12; rect(o.round ? o.x : o.x - 20, o.y, o.round ? o.w - .4 : o.w + 19.6, o.h, c[2]);
      for (let i = 0; i < 9; i++) { const y = o.y + i * o.h / 9, h = o.h / 9; g.fillStyle = i % 2 ? '#fff' : '#ffe9ee'; g.beginPath(); g.moveTo(r - .45, y); g.lineTo(r + (i % 2 ? bite : -bite), y + h / 2); g.lineTo(r - .45, y + h); g.fill(); }
      dot(r - 1.3, 3.4, .5, '#fff'); dot(r - 1.12, 3.4, .22, c[2]);
    }
  }
  solids(c);
  for (const o of s.objs) if (o.k === 'flat') { rect(o.x, o.y, o.w, .16, '#fff'); rect(o.x, o.y + .16, o.w, .08, '#0003'); }
  if (s.mods.bounce) for (let x = 1; x < 19; x++) if (!s.objs.some(o => o.k === 'flat' && x >= o.x && x < o.x + o.w)) round(x + .06, 9.02, .88, .2, .1, x % 2 ? c[3] : '#fff');
  if (s.ghostAt) { g.globalAlpha = .85; guy(s.ghostAt[0], s.ghostAt[1], '#fff', c[2], { walk: clock * 6, moving: 1, pupil: '#fff', face: 1 }); g.globalAlpha = 1; }
  const me = b => ({ face: b.face, grav: s.mods.grav, walk, moving: Math.abs(b.vx) > .5, air: !b.ground, squish: b === p ? squish : 0, scarf: c[3], w: b.w, h: b.h });
  if (mode !== 'dead') {
    guy(p.x, p.y, c[2], '#fff', me(p)); if (s.wrap) for (const [x, y] of [[20, 0], [-20, 0], [0, s.H], [0, -s.H]]) guy(p.x + x, p.y + y, c[2], '#fff', me(p)); // half in, half out
    if (s.q) guy(s.q.x, s.q.y, mix(c[2], c[3], .45), '#fff', { ...me(s.q), scarf: '#fff' });
    if (s.left !== null) { g.save(); g.translate(p.x + .3, p.y - .35); if (run && run.mirror) g.scale(-1, 1); g.font = '.8px "Lilita One", "Arial Black", sans-serif'; g.textAlign = 'center'; g.fillStyle = c[2]; g.fillText(s.left, 0, 0); g.restore(); }
  } else if (s.cause === 'squash') guy(p.x + p.w / 2 - .55, p.y + p.h - .16, c[2], '#fff', { ...me(p), w: 1.1, h: .16, squish: 0 });
  else if (s.cause === 'pit') guy(p.x, p.y + timer * 3 + timer * timer * 14, c[2], '#fff', { ...me(p), air: true });
  for (const { x, y, by } of stains) { // only where there is a surface to be on right now, and never pointing at teeth that are still hidden
    if (wallAt(x, y + .1) === wallAt(x, y - .1) || (by >= 0 && !((s.objs[by] || {}).trig >= 0))) continue;
    g.globalAlpha = .8; g.fillStyle = c[3]; g.beginPath(); g.ellipse(x, y, .36, .1, 0, 0, 7); g.ellipse(x - .42, y - .02, .09, .05, 0, 0, 7); g.ellipse(x + .47, y, .07, .05, 0, 0, 7); g.fill(); g.fillRect(x - .16, y, .09, .26); g.fillRect(x + .1, y, .07, .17); g.globalAlpha = 1; }
  if (s.mods.flip || s.mods.flipjump) for (let i = 0; i < 3; i++) dot(p.x + .3 + Math.cos(clock * 5 + i * 2.1) * .5, p.y - .25 + Math.sin(clock * 5 + i * 2.1) * .14, .08, '#fff'); // dizzy
  for (const b of bits) if (b.paper) { g.save(); g.translate(b.x, b.y); g.rotate(b.paper + clock * 5); g.scale(1, Math.sin(clock * 9 + b.paper * 3)); rect(-b.r, -b.r * .7, b.r * 2, b.r * 1.4, b.c); g.restore(); } else dot(b.x, b.y, b.r, b.c);
  g.restore();
  if (s.stare && s.look && mode === 'play') { g.strokeStyle = s.look === 2 ? '#d4002a' : '#fff'; g.lineWidth = s.look === 2 ? .5 : .2; g.strokeRect(V.x, V.y, V.w, V.h - 2 - cam); } // his eyes, felt from the corner of yours
  if (swirl && !calm.matches) { g.globalAlpha = swirl * .25; rect(E.a, 0, E.b - E.a, 11, '#fff'); g.globalAlpha = 1; }
  if (dim > .01) { // lights out: a small pool of light round the player, and a glow round the old you
    const v = g.createRadialGradient(p.x + .3, p.y + .4 - cam, .8, p.x + .3, p.y + .4 - cam, 3.3); v.addColorStop(0, c[2] + '00'); v.addColorStop(1, c[2]); g.globalAlpha = dim; rect(-20, -4, 60, 20, v);
    if (s.ghostAt) guy(s.ghostAt[0], s.ghostAt[1] - cam, '#fff', c[2], { walk: clock * 6, moving: 1, pupil: '#fff', face: 1 }); g.globalAlpha = 1;
  }
  if (iris < 1) { g.fillStyle = c[2]; g.beginPath(); g.rect(-20, -6, 60, 24); g.arc(irisAt[0], irisAt[1] - cam, iris * iris * 26, 7, 0, true); g.fill(); }
  if (Math.abs(spin) > .001) { g.strokeStyle = c[2]; g.lineWidth = .1; g.strokeRect(...whole); } // hide the seam of a turned room
  g.restore(); if (hand && !V.y) { g.setTransform(1, 0, 0, 1, 0, 0); const a = Math.round(ox * dpr), n = Math.round(20 * k), b = cv.width - a - n, y = Math.round(11 * k); if (a > 0) g.drawImage(cv, n, 0, a, y, 0, 0, a, y); if (b > 0) g.drawImage(cv, a, 0, b, y, a + n, 0, b, y); g.setTransform(k, 0, 0, k, a, Math.round(oy * dpr)); } // a room without edges goes on for ever: more of the same at both sides
  if (mode !== 'pause') face(c); // the menu has its own devil
}
addEventListener('resize', () => { layout(); if (mode === 'pause') paint(); // also fires when the page is zoomed or the phone is turned
  if (mode === 'map' && WorldMap.stale) { const a = auto, hi = $('tale').textContent === hello; toMap(WorldMap.chosen); auto = a; if (hi) $('tale').textContent = hello; } }); // not for height alone: phones resize the page when the address bar slides away, and the map must stay where it was scrolled to
{ const had = Road.award(ROOMS, save); if (had.length) { store(); boast(had.length > 1 ? [{ name: `${had.length} trophies`, how: 'You had already earned them. I was hiding them.' }] : had); } } // from before there were trophies
const away = Road.gap(save.last, today()); save.last = today(); store(); // days since they were last here, NaN the first time
soundText(); begun() ? toMap() : toTitle(); requestAnimationFrame(frame);
if (away > 0) track('back', { away, room: Math.max((STAGES[save.max] || { r: 0 }).r, ...Object.keys(save.past)) + 1 });
let hello = ''; // he noticed they were gone. It stays when the phone is turned
if (away > 0 && begun()) $('tale').textContent = hello = away > 6 ? 'Oh. It is you. I had let your room.' : away > 1 ? `${['Two', 'Three', 'Four', 'Five', 'Six'][away - 2]} days. I counted. I was not worried.` : 'Back already? I had only just tidied up.';
