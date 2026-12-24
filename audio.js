// All sound is synthesised: a sneaky oom-pah that trips over itself every time you die.
const Sound = (() => {
  let ac = null, out, muted = false, next = 0, beat = 0, held = true, mood = 0;
  const f = n => 220 * 2 ** (n / 12);
  function tone(t, a, dur, vol, type = 'sine', b = a) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + .02);
  }
  function noise(t, dur, vol, cut, type = 'lowpass') {
    const b = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
    const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = b; l.type = type; l.frequency.value = cut; g.gain.value = vol; s.connect(l).connect(g).connect(out); s.start(t);
  }
  const BASS = [0, 0, 5, 5, 7, 7, 0, 7], TUNE = [12, 15, null, 14, 12, null, 11, 12, null, 19, 18, null, 15, null, 14, null];
  function music() {
    while (next < ac.currentTime + .2) {
      const b = beat % 32, root = BASS[(beat >> 2) % 8] + mood;
      if (b % 4 === 0) tone(next, f(root - 24), .2, .2, 'triangle');
      if (b % 4 === 2) { tone(next, f(root + 3 - 12), .07, .04, 'square'); tone(next, f(root + 7 - 12), .07, .04, 'square'); noise(next, .03, .06, 6000, 'highpass'); }
      const n = TUNE[b % 16]; if (n !== null && (beat >> 5) % 2) tone(next, f(n + mood), .13, .045, 'square');
      next += .125 + (b % 2 ? .02 : -.02); beat++;
    }
  }
  const fx = {
    jump: t => tone(t, 260, .13, .13, 'square', 560),
    land: t => noise(t, .05, .14, 500),
    bonk: t => tone(t, 180, .08, .2, 'square', 120),
    trap: t => { noise(t, .1, .3, 2600, 'highpass'); tone(t, 900, .08, .1, 'sawtooth', 300); },
    slam: t => { noise(t, .3, .9, 320); tone(t, 90, .25, .5, 'sine', 35); },
    flee: t => { for (let i = 0; i < 5; i++) tone(t + i * .07, 420 + i * 90, .05, .11, 'square'); },
    poof: t => noise(t, .3, .35, 1500), mod: t => { tone(t, 700, .3, .12, 'triangle', 200); tone(t + .1, 200, .3, .12, 'triangle', 700); },
    grav: t => tone(t, 200, .35, .16, 'triangle', 900), spring: t => tone(t, 160, .35, .2, 'sawtooth', 1000),
    reveal: t => tone(t, 1300, .15, .12, 'triangle', 1100), drop: t => tone(t, 1400, .6, .12, 'sine', 200),
    ghost: t => { tone(t, f(12), .8, .09, 'sine', f(13)); tone(t, f(18), .8, .07, 'sine', f(17)); },
    die: t => { // splat, the band slides off its chairs, then the level laughs
      noise(t, .12, .6, 1200); tone(t, 420, .4, .2, 'sawtooth', 70);
      for (let i = 0; i < 4; i++) tone(t + .22 + i * .1, 190 - i * 14, .08, .2, 'sawtooth', 130 - i * 8);
      next = Math.max(next, t + .75);
    },
    clear: t => [0, 4, 7, 12].forEach((n, i) => tone(t + i * .06, f(n + 12), .16, .11, 'square')),
    win: t => [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => tone(t + i * .11, f(n + 3), .35, .12, 'square')),
    shut: t => tone(t, 300, .08, .07, 'triangle', 220), peek: t => { tone(t, 500, .1, .13, 'square', 640); tone(t + .16, 640, .1, .13, 'square', 800); }, stare: t => { tone(t, 1200, .25, .13, 'square', 1190); tone(t, 1270, .25, .1, 'square', 1260); },
    press: t => { tone(t, 150, .1, .35, 'square', 70); noise(t + .05, .15, .5, 900); }, key: t => [12, 19, 24].forEach((n, i) => tone(t + i * .06, f(n), .2, .11, 'triangle')), locked: t => { tone(t, 160, .07, .2, 'square', 120); tone(t + .1, 160, .07, .2, 'square', 120); },
    size: t => { tone(t, 250, .14, .14, 'triangle', 900); tone(t + .12, 900, .16, .12, 'triangle', 300); }, boing: t => tone(t, 190, .16, .12, 'sine', 420),
    ui: t => tone(t, 500, .06, .1, 'square', 700)
  };
  return {
    start() { // browsers only allow sound after a tap or key press
      if (!ac) {
        const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
        ac = new C(); out = ac.createGain(); out.gain.value = muted ? 0 : .7; out.connect(ac.destination);
        setInterval(() => { if (ac.state === 'running' && !held) { next = Math.max(next, ac.currentTime + .02); music(); } }, 60);
      }
      if (ac.state === 'suspended') ac.resume();
    },
    play(k) { if (ac && fx[k]) fx[k](ac.currentTime); },
    hold(v) { held = v; }, mood(n) { mood = n; },
    mute(v) { muted = v; if (out) out.gain.value = v ? 0 : .7; }
  };
})();
