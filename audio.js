// All sound is synthesised: a sneaky toy box. Plucked strings, tiptoe bass, woodblock, slide whistle.
const Sound = (() => {
  let ac = null, tape = null, band, fxBus, bus, wind, voice = null, musicOn = true, soundOn = true, next = 0, beat = 0, held = true, quiet = false, blow = 0, lift = 0, room = 0, kind = null;
  const f = n => 220 * 2 ** (n / 12);
  function tone(t, a, dur, vol, type = 'sine', b = a, sing = false) { // sing: hold the note instead of plucking it
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain[sing ? 'linearRampToValueAtTime' : 'exponentialRampToValueAtTime'](.0001, t + dur);
    o.connect(g).connect(bus); o.start(t); o.stop(t + dur + .02);
  }
  function hiss(dur, shape) {
    const b = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * shape(i / d.length);
    return b;
  }
  function noise(t, dur, vol, cut, type = 'lowpass') {
    const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = hiss(dur, x => (1 - x) ** 2); l.type = type; l.frequency.value = cut; g.gain.value = vol; s.connect(l).connect(g).connect(bus); s.start(t);
  }
  const wood = (t, vol, a = 950) => { tone(t, a, .045, vol, 'sine', a * .8); tone(t, a * 1.52, .025, vol * .5); };
  const LEADS = [(t, n, v) => { tone(t, f(n), .22, v, 'triangle'); tone(t, f(n + 12), .09, v * .3); }, // plucked string
    (t, n, v) => { tone(t, f(n), .3, v * 1.1); tone(t, f(n) * 4, .05, v * .3); }, // marimba
    (t, n, v) => { tone(t, f(n + 12), .45, v * .7); tone(t, f(n + 12) * 3, .12, v * .25); }]; // music box
  // Every room gets its own mix of these, its own key and its own pace. Room 1 is the first of each; the last room plays it again as a music box.
  const BASSES = [[0, 0, 5, 5, 7, 7, 0, 7], [0, 7, 0, 7, 5, 0, 7, 7], [0, 3, 5, 3, 0, 3, 7, 5]];
  const TUNES = [[12, 15, null, 14, 12, null, 11, 12, null, 19, 18, null, 15, null, 14, null], [12, null, 12, 15, null, 18, 19, null, 15, null, 12, null, 11, null, null, null],
    [19, null, 15, null, 12, 14, 15, null, 17, null, 14, null, 11, 12, 14, null], [null, 12, 11, 12, null, 15, 14, 15, null, 19, 18, 19, 24, null, 19, null]];
  function music() {
    bus = band;
    while (next < ac.currentTime + .2) {
      const b = beat % 32;
      if (kind === 'heart') { tone(next, 95, .14, .5, 'triangle', 50); tone(next + .2, 80, .12, .32, 'triangle', 45); next += .95; beat++; continue; }
      if (kind === 'box') { const n = TUNES[0][b % 16]; if (n !== null) LEADS[2](next, n, .16); if (b % 8 === 0) tone(next, f(BASSES[0][b >> 2] - 12), .9, .09); next += .27; beat++; continue; }
      const key = (room * 5 + 6) % 12 - 6 + lift, root = BASSES[room % 3][(beat >> 2) % 8] + key;
      if (b % 4 === 0) tone(next, f(root - 24), .16, .24, 'triangle'); // tiptoe
      if (b % 4 === 2) { tone(next, f(root - 9), .08, .06, 'triangle'); tone(next, f(root - 5), .08, .06, 'triangle'); wood(next, .07); }
      const n = TUNES[room % 4][b % 16]; if (n !== null && (beat >> 5) % 2) LEADS[room % 3](next, n + key, .08);
      const step = .12 + room % 5 * .008; next += step + (b % 2 ? .02 : -.02); beat++;
    }
  }
  const mouth = t => { if (voice) voice.gain.setTargetAtTime(0, t, .01); voice = ac.createGain(); voice.connect(fxBus); bus = voice; }; // he only has one, so a new line cuts the last
  const chomp = t => { for (const d of [0, .1]) { noise(t + d, .06, .5, 1700); wood(t + d, .2, 420); } }, whistle = (t, dur, vol) => { tone(t, 1150, dur, vol, 'sine', 260, true); tone(t, 1165, dur, vol * .4, 'triangle', 262, true); };
  const splat = t => { noise(t, .14, .6, 900); tone(t, 170, .16, .35, 'triangle', 50); };
  const DEATHS = { pit: t => whistle(t, .27, .16), teeth: chomp, door: chomp, key: chomp, mouth: chomp };
  const fx = {
    jump: t => { const k = 2 ** ((Math.random() * 4 - 2) / 12); tone(t, 300 * k, .07, .07, 'triangle', 470 * k); },
    land: t => noise(t, .05, .12, 500),
    bonk: t => wood(t, .2, 380),
    trap: t => { noise(t, .08, .25, 2200); wood(t, .2, 700); },
    snap: t => { chomp(t); for (const [i, a] of [2090, 1760, 1310, 980].entries()) tone(t + .16 + i * .05, a, .22, .12, 'triangle', a * .7); },
    hush: t => { noise(t, .22, .45, 260); tone(t, 75, .2, .3, 'sine', 45); }, regrow: t => tone(t, 260, .1, .1, 'triangle', 390),
    slam: t => { noise(t, .3, .8, 320); tone(t, 90, .25, .5, 'sine', 35); },
    flee: t => { for (let i = 0; i < 5; i++) wood(t + i * .07, .16, 520 + i * 90); },
    poof: t => noise(t, .3, .35, 1500), mod: t => { tone(t, 700, .3, .12, 'triangle', 200); tone(t + .1, 200, .3, .12, 'triangle', 700); },
    grav: t => tone(t, 200, .35, .16, 'triangle', 900), spring: t => tone(t, 160, .35, .22, 'triangle', 1000),
    reveal: t => tone(t, 1300, .15, .12, 'triangle', 1100), drop: t => tone(t, 1400, .6, .12, 'sine', 200),
    ghost: t => { tone(t, f(12), .8, .09, 'sine', f(13)); tone(t, f(18), .8, .07, 'sine', f(17)); },
    die: (t, cause) => (DEATHS[cause] || splat)(t), // short, and the band plays on
    laugh: (t, wait = .28) => { mouth(t); for (let i = 0; i < 4; i++) tone(t + wait + i * .1, 210 - i * 14, .08, .22, 'triangle', 140 - i * 8); },
    mumble: (t, text, wait = 0) => { mouth(t); for (let i = 0; i < Math.min(9, text.length / 5); i++) { const a = 135 + text.charCodeAt(i * 5) % 7 * 11; tone(t + wait + i * .085, a, .075, .13, 'triangle', a * .82); } },
    clear: t => { // the best sound in the game: thunk, a run up the stairs, a chord, and somebody is not happy
      tone(t, 130, .16, .6, 'triangle', 55); noise(t, .1, .5, 700);
      [0, 3, 7, 12, 15, 19].forEach((n, i) => LEADS[0](t + .1 + i * .06, n, .24));
      [0, 7, 12, 16, 24].forEach(n => { tone(t + .48, f(n), 1, .2, 'triangle'); });
      noise(t + 1.15, .1, .2, 600); tone(t + 1.2, 150, .24, .4, 'triangle', 88);
    },
    win: t => [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => LEADS[2](t + i * .13, n, .3)),
    shut: t => tone(t, 300, .08, .09, 'triangle', 220), peek: t => { tone(t, 500, .1, .2, 'triangle', 640); tone(t + .16, 640, .1, .2, 'triangle', 800); }, stare: t => { tone(t, 1200, .25, .16, 'triangle', 1190); tone(t, 1270, .25, .13, 'triangle', 1260); },
    press: t => { tone(t, 150, .1, .4, 'triangle', 70); noise(t + .05, .15, .5, 900); }, key: t => [12, 19, 24].forEach((n, i) => tone(t + i * .06, f(n), .2, .13, 'triangle')), locked: t => { wood(t, .25, 300); wood(t + .1, .25, 300); },
    size: t => { tone(t, 250, .14, .14, 'triangle', 900); tone(t + .12, 900, .16, .12, 'triangle', 300); }, boing: t => tone(t, 190, .16, .12, 'sine', 420),
    whistle: t => whistle(t, .45, .16), clang: t => { for (const [a, d] of [[523, .7], [1310, .5], [2090, .3]]) tone(t, a, d, .16, 'triangle'); splat(t); }
  };
  const to = (p, v, k) => p.setTargetAtTime(v, ac.currentTime, k);
  const levels = () => { if (ac) { to(band.gain, musicOn && !quiet ? .5 : 0, .005); to(fxBus.gain, soundOn ? 1 : 0, .005); } };
  function live(hush = false, w = 0, up = 0) { // called every frame: his eyes, the wind, how high you are
    lift = up; if (!ac) return;
    if (hush !== quiet) { quiet = hush; levels(); }
    if ((w = Math.abs(w)) !== blow) { blow = w; to(wind.gain.gain, w ? .08 + w * .03 : 0, .12); to(wind.cut.frequency, 300 + w * 70, .15); }
  }
  function build(C) {
    ac = new C(); band = ac.createGain(); fxBus = ac.createGain(); band.gain.value = fxBus.gain.value = 0;
    const soft = ac.createBiquadFilter(), room = ac.createConvolver(), wet = ac.createGain(), squeeze = ac.createDynamicsCompressor(), out = ac.createGain();
    soft.frequency.value = 4800; room.buffer = hiss(.7, x => (1 - x) ** 4); wet.gain.value = .2; squeeze.threshold.value = -16; squeeze.ratio.value = 5; out.gain.value = .9;
    band.connect(soft); fxBus.connect(soft); soft.connect(squeeze); soft.connect(room).connect(wet).connect(squeeze); squeeze.connect(out).connect(ac.destination);
    tape = ac.createMediaStreamDestination(); out.connect(tape); // the dance is filmed with its music
    const air = ac.createBufferSource(); wind = { gain: ac.createGain(), cut: ac.createBiquadFilter() }; // one long breath, turned up and down
    air.buffer = hiss(3, () => 1); air.loop = true; wind.cut.type = 'bandpass'; wind.cut.frequency.value = 300; wind.gain.gain.value = 0; air.connect(wind.cut).connect(wind.gain).connect(fxBus); air.start();
    levels();
  }
  return {
    start() { // browsers only allow sound after a tap or key press
      if (!ac) {
        const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
        build(C);
        setInterval(() => { if (ac.state === 'running' && !held && !quiet) { next = Math.max(next, ac.currentTime + .02); music(); } }, 60);
      }
      if (ac.state === 'suspended') ac.resume();
    },
    track: () => tape && tape.stream.getAudioTracks()[0].clone(),
    play(k, ...more) { if (ac && soundOn && fx[k]) { bus = fxBus; fx[k](ac.currentTime, ...more); } },
    hold(v) { held = v; live(); }, room(r, k = null) { room = r; kind = k; }, live,
    set(music, sound) { musicOn = music; soundOn = sound; levels(); }
  };
})();
