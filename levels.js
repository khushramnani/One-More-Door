// Twenty-eight rooms: every fifth one is a breather that mostly mixes old tricks, and three doors let the player get even. Each is beaten several times: the door throws you back in and the level cheats differently.
// Map: # wall, P start, D door. Floor top is y = 9, ceiling bottom is y = 1.
// Trap fields: on = [x0, x1, (y0, y1)] wakes it when the player is there; air = only mid-jump; st = only after the
// door has run away that many times; d = how far it moves; wait/dur/back in seconds; cycle = moves for ever.
// dark: 1 = small light, 2 = light only when standing still. view: flip, tilt or jump turns the picture, not the rules.
// btn = only once the button is pressed; key = only once the key is taken; round = goes off the right and comes back on the left.
// paint = looks like wall, is not there; block with hid = is there, cannot be seen; drop = falls once you stand on it. flat = the part of the bouncy floor that does not bounce.
// Door fields: map, start and door replace the room's own; wrap = no edges; lock = needs the key ('drawn' = only looks locked); jumps = how many
// for the whole door; stare = his eyes, a list of [0 shut, 1 opening, 2 open] and seconds; hurry = standing still is punished, so nobody gets stuck;
// Q on the map = the twin; twinDoor = the twin has to walk in. tip = the answer, said out loud after 5 deaths in the first rooms and 8 later on. Every door needs one.
// anvil = touch it (or press the button) and it lands on the devil, who is sitting on the key: it opens a locked door.
// regrow = seconds after which a fallen step is back, for steps you cannot do without. hush = moves by d with every jump the player makes.
// piece = a piece of the front door, hidden behind door l at a place (at); it is kept even if they die on the spot. icon is drawn on 24 by 24, tale is told in the trophy room.
// bonus = how many stars open the room. Bonus rooms come after the last room of the main road, and beating the last of them is the true ending.
// sound = the room's own band: heart (only a heartbeat), box (slow music box), climb (pitch goes up with you).
// Columns 16 to 18 of the floor stay solid: the devil sits there. tale = what he says about the room on the map.
const ROOMS = (() => { // wrapped, so the short helper names stay in this file
const fall = (x, w, on, more) => ({ k: 'block', x, y: 9, w, h: 2, on, d: [0, 13], dur: .85, ease: 'in', ...more });
const teeth = (x, w, on, more) => on ? { k: 'spikes', x, y: 9.1, w, h: .55, on, d: [0, -.65], dur: .09, ...more } : { k: 'spikes', x, y: 8.45, w, h: .55, ...more };
const slam = (x, w, on, more) => ({ k: 'block', x, y: 1, w, h: 5, on, d: [0, 3], dur: .17, ease: 'in', back: .35, heavy: true, ...more });
const block = (x, y, w, h, more) => ({ k: 'block', x, y, w, h, ...more });
const upper = (x, w, more) => ({ k: 'spikes', x, y: 1, w, h: .55, dir: 'd', ...more });
const mod = (on, set, more) => ({ k: 'mod', on, set, ...more });
const mouth = (on, more) => ({ k: 'haz', skin: 'mouth', x: -2.5, y: 1, w: 2.5, h: 8, on, d: [23, 0], dur: 5, ease: 'lin', ...more });
const fake = (x, y, eat) => ({ k: 'fake', x, y, eat });

const button = (x, more) => ({ k: 'button', x, y: 8, ...more });
const hush = (step, more) => ({ k: 'block', x: 1, y: -6, w: 18, h: 8, hush: true, d: [0, step], dur: .2, ...more });
const anvil = (x, y, more) => ({ k: 'anvil', x, y, w: 1, d: [0, 8.1 - y], dur: .45, ease: 'in', ...more });
const key = (x, y, more) => ({ k: 'key', x, y, ...more });
const paint = (x, y, w, h) => ({ k: 'paint', x, y, w, h });
const bottle = (x, size) => ({ k: 'bottle', x, y: 8, size });

const E = '#..................#', F = '####################', R = '....................';
const TOWER = [F, E, '#................D.#', '#...............####', E, '#............###...#', E, '#........###.......#', E, '#...####...........#', E, '#........###.......#', E, '#............#######', E, '#........###.......#', E, '#....###...........#', '#.P................#', F, F];
const TWOTOPS = TOWER.map((row, y) => y === 5 ? '#...####.....###...#' : row);
const HALVES = [F, E, E, E, '#................Q.#', F, E, E, '#.P..............D.#', F, F];
const LOBBY = [F, E, E, E, E, E, E, E, '#..P.............D.#', '#########..#########', '#########..#########'];

return [
  {
    name: 'Just a hole', tale: 'I took your front door. It ran off this way.', map: LOBBY,
    loops: [
      { say: 'Walk to the door. That is the whole game.', dead: ['The floor was tired.', 'It held for everyone else.'], tip: 'The floor past the hole falls. Keep running and jump again.',
        objs: [fall(12, 2, [11.2, 14.5])] },
      { say: 'Oh, that door? It comes back here. Again.', dead: ['The door is shy.', 'You passed that bit once. I noticed.'], tip: 'The door runs back to the start. The floor before the hole falls on your way back.',
        flee: [{ on: [14.6, 19], to: [1, 8] }], objs: [fall(7, 2, [5, 9.6], { st: 1 }), teeth(13, 1, [11, 15.4], { st: 1 })] },
      { say: 'Last time, promise. Someone you know is joining us.', dead: ['Killed by yourself. Rare.', 'You were faster last time.'], tip: 'Teeth come up just before the hole. Jump early.',
        ghost: true, objs: [teeth(8, 1, [5.9, 9])] }]
  },
  {
    name: 'Teeth', tale: 'It ran past my teeth. Nobody gets past my teeth.', map: [F, E, E, E, E, E, E, E, '#.P..............D.#', F, F],
    loops: [
      { say: 'Two bites of teeth. Jump over them like a normal person.', dead: ['They wanted to see where you were going.', 'Teeth can walk. Now you know.'], tip: 'The first teeth slide to where you land. Hop once, let them move, then jump.',
        objs: [teeth(6, 2, null, { on: [4, 9], air: true, d: [2.3, 0], dur: .22 }), teeth(12, 1), teeth(14, 1, [12.2, 15], { air: true })] },
      { say: 'I took the teeth out. Mostly.', dead: ['Look up. No, now. Too late.', 'Mostly.'], tip: 'Teeth fall from the ceiling half way, then come up after it. Stop, look, go.', grudge: true,
        objs: [teeth(6, 2, null, { on: [3.4, 9], d: [0, .7], dur: .15 }), { k: 'spikes', x: 9, y: 1, w: 2, h: .55, dir: 'd', on: [8, 11], d: [0, 8.2], dur: .42, ease: 'in' }, teeth(13, 1, [11.4, 14.5])] },
      { say: 'Do not look behind you.', dead: ['I was only yawning.', 'Chewy.'], tip: 'Run. Jump the two bites, then once more before the door.', grudge: true,
        objs: [mouth([3.4, 19]), teeth(7, 2), teeth(12, 1), teeth(15, 1, [13.2, 16.5])] }]
  },
  {
    name: 'Low ceiling', tale: 'Then it ducked under the low bit. I lowered it for you.', map: [F, ...Array(5).fill('#.....##..##..##...#'), E, E, '#.P..............D.#', F, F],
    loops: [
      { say: 'Mind your head.', dead: ['You were told about the head.', 'Flat suits you.'], tip: 'Step under a block, step back, let it fall. The third one is the floor.',
        objs: [slam(6, 2, [5.7, 8.4], { wait: .06 }), slam(10, 2, [8.4, 9.6]), block(14, 9, 2, 2, { on: [14, 15.9], d: [0, -2.9], dur: .2, wait: .05, ease: 'in', back: .35, heavy: true })] },
      { say: 'The ceiling said sorry.', dead: ['The floor did not say sorry.', 'Patience. Or do not. I enjoy both.'], tip: 'The floor under the first block falls. Wait for the second one.', grudge: true,
        objs: [fall(6, 2, [5.1, 8]), slam(10, 2, [9.2, 12.2], { back: .9 }), teeth(16, 1, [14.6, 17])] },
      { say: 'Now with rhythm. And with you.', dead: ['Off beat.', 'Two of you and neither can dance.'], tip: 'The blocks keep time. Go as each one rises.', ghost: true,
        objs: [slam(6, 2, null, { cycle: 1.5 }), slam(10, 2, null, { cycle: 1.5, phase: .5 }), slam(14, 2, null, { cycle: 1.5, phase: 1 })] }]
  },
  {
    name: 'Pick a door', tale: 'I hid it with some friends of mine. Hungry friends.', map: [F, E, E, E, E, '#.......####.......#', E, '#....##............#', '#..P..............D#', F, F],
    loops: [
      { say: 'Three doors. How generous of me.', dead: ['That one was hungry.', 'Doors have mouths. Obviously.'], tip: 'The one in the middle bites and the one up there is paint. Take the last one.',
        objs: [fake(13, 8, true), fake(9, 4, false)] },
      { say: 'Same doors. Same answer. Would I lie?', dead: ['I would lie.', 'It worked last time, did it?'], tip: 'It is the door on the high ledge. Use the small step.', door: [9, 4],
        objs: [fake(13, 8, true), fake(18, 8, true)] },
      { say: 'One of them is real. I am not saying they are all in front of you.', dead: ['Colder.', 'Have you tried turning around?', 'It is behind you. It was always behind you.'], tip: 'Walk right a little, then turn round. It is behind you.', door: [-3, 8], flee: [{ on: [5, 19], to: [1, 8] }],
        objs: [fake(13, 8, true), fake(18, 8, true), fake(9, 4, true)] }]
  },
  {
    name: 'Tea break', piece: { l: 0, at: [13.1, 10.1], name: 'The letter box', icon: 'M2 7h20v10H2zM5 10.500v3h14v-3z',
      tale: 'There was a card in it. An invitation. It was not for me.' },
    tale: 'I am having my tea. Go on through. I am not even looking.', map: LOBBY,
    loops: [
      { say: 'I am on my break. I left a door out for you. Two, even.', dead: ['It was a drawing of a door. On a drawing of a floor.', 'I was not even trying.'], tip: 'The first door is paint and the floor under it falls. Jump right over it.',
        objs: [teeth(6, 1), fake(13, 8, false), fall(12, 3, [12.1, 15.4])] },
      { say: 'Still on my break. The door is not.', dead: ['Beaten by a door on its own.', 'I spilled my tea laughing.'], tip: 'The door runs back to the start. Turn round and follow it.',
        flee: [{ on: [14.6, 19], to: [1, 8] }], objs: [teeth(5, 1), teeth(13, 1)] }]
  },
  {
    name: 'Left is right', tale: 'It turned left. Or right. I swapped them.', map: [F, E, E, E, E, E, E, E, '#.P..............D.#', '######..####..######', '######..####..######'],
    loops: [
      { say: 'Something feels off. Probably you.', dead: ['Your other left.', 'Thumbs are hard.'], tip: 'In the middle, left is right. After the last hole it is normal again.',
        objs: [mod([4.4, 8], { flip: true }), mod([14.6, 19], { flip: false })] },
      { say: 'Fixed it. It only swaps when you jump.', dead: ['Left. No, the new left.', 'I can hear your brain from here.'], tip: 'Every jump swaps left and right. Jump, then use the other button.', grudge: true,
        objs: [mod([0, 19], { flipjump: true })] },
      { say: 'Nothing is reversed. You just stopped trusting me.', dead: ['The buttons were normal. That one was you.', 'I really did not touch the buttons.'], tip: 'The buttons are normal. The middle floor falls and teeth wait at the end.', ghost: true,
        objs: [fall(10, 2, [8.2, 12]), teeth(15, 1, [13.4, 16])] }]
  },
  {
    name: 'Which way is up', tale: 'It walked up the wall, so I moved up.', map: [F, E, E, E, E, E, E, E, '#.P..............D.#', '#######......#######', '#######......#######'],
    loops: [
      { say: 'That hole is too wide. Try the arrow.', dead: ['The ceiling has teeth too.', 'Down is a matter of opinion.'], tip: 'Step on the arrow, then jump over the teeth on the ceiling.',
        objs: [{ k: 'pad', x: 5, y: 8, g: -1 }, upper(9, 1, { y: .35, on: [7.2, 10], d: [0, .65], dur: .09 }), { k: 'pad', x: 14, y: 1, g: 1 }] },
      { say: 'Same arrows. Trust the arrows.', dead: ['Never trust an arrow.', 'Pointy welcome.'], tip: 'Hold right as the arrow lifts you, and again on the way down.',
        objs: [{ k: 'pad', x: 5, y: 8, g: -1 }, upper(4, 3, { y: .35, on: [3, 9, 1, 7.8], d: [0, .65], dur: .09 }), upper(11, 1), { k: 'pad', x: 14, y: 1, g: 1 }, teeth(14, 1, [12, 16, 1, 7.5])] },
      { say: 'I broke the jump button. It does something else now.', dead: ['Up you go.', 'You and you, both upside down.'], tip: 'Jump turns you upside down. Swap before each set of teeth.', ghost: true,
        objs: [mod([0, 19], { gravjump: true }), teeth(5, 1), upper(9, 2), upper(15, 2)] }]
  },
  {
    name: 'Shy furniture', tale: 'It is resting in my living room. Please do not touch anything.', map: [F, E, E, E, E, E, E, E, '#.P..............D.#', '#####..........#####', '#####..........#####'],
    loops: [
      { say: 'Two steps and you are across.', dead: ['It moved because you looked at it.', 'So close. To the wrong place.'], tip: 'Get off the first step fast. The second one slides under you, so jump long.',
        objs: [block(7, 8, 2, 1, { on: [6.8, 9.2, 5, 8], d: [0, 6], dur: 1.1, ease: 'in', wait: .15 }), block(11, 8, 2, 1, { on: [9.1, 11], air: true, d: [-1.7, 0], dur: .2 })] },
      { say: 'I added a trampoline. You are welcome.', dead: ['The ceiling says hi.', 'Everything that goes up meets me.'], tip: 'Land past the trampoline. The second step shoots up, so jump off it at once.',
        objs: [block(7, 8, 2, 1), { k: 'spring', x: 7, y: 7 }, upper(6, 5), block(11, 8, 2, 1, { on: [10.8, 13.2, 6, 8], d: [0, -6.4], dur: .5, ease: 'in', wait: .06 }), upper(11, 2)] },
      { say: 'Do not stop. Do not hurry either.', dead: ['There was something there. There is now.', 'You pushed you.'], tip: 'Both steps fall. There is a hidden block above the last hole, so jump low.', ghost: true,
        objs: [block(7, 8, 2, 1, { on: [6.8, 9.2, 5, 8], d: [0, 6], dur: .9, ease: 'in', wait: .3 }), block(11, 8, 2, 1, { on: [10.8, 13.2, 5, 8], d: [0, 6], dur: .9, ease: 'in', wait: .3 }), block(14, 5, 1, 1, { hid: true })] }]
  },
  {
    name: 'Freshly mopped', tale: 'I mopped the floor. You are welcome.', map: LOBBY,
    loops: [
      { say: 'Careful. Wet floor. Also, no sign.', dead: ['Whee.', 'Stopping is for other levels.'], tip: 'You slide when you land. Jump again straight away, twice.',
        objs: [mod([0, 19], { slip: true }), teeth(13, 1), teeth(15, 1, [13.3, 16.4])] },
      { say: 'All dry now. I used honey.', dead: ['Sticky end.', 'You can hurry slower than that.'], tip: 'Honey makes you slow. Teeth fall near the start and the floor goes after the hole.', grudge: true,
        objs: [mod([0, 19], { slow: true }), fall(12, 2, [11, 14.4]), { k: 'spikes', x: 7, y: 1, w: 1, h: .55, dir: 'd', on: [5.6, 8], d: [0, 8.2], dur: .5, ease: 'in' }] },
      { say: 'Mopped again. The door has skates.', dead: ['Slid right into yourself.', 'The door is better at this than you.'], tip: 'The door slides back to the left. Turn early, and jump the new teeth.', ghost: true,
        flee: [{ on: [14.4, 19], to: [5, 8] }], objs: [mod([0, 19], { slip: true }), teeth(7, 1, [5, 9.2], { st: 1 })] }]
  },
  {
    name: 'Lost property', piece: { l: 0, at: [16.6, 1.1], name: 'The knocker', icon: 'M12 2a3 3 0 0 1 2.400 4.800A8 8 0 1 1 9.600 6.800 3 3 0 0 1 12 2zM12 9a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
      tale: 'Nobody knocks at my place. I wanted to know what it sounds like.' },
    tale: 'Bits left over from other rooms. And something heavy I should put away.', map: [F, E, E, E, E, E, E, E, '#.P..............D.#', '#######......#######', '#######......#######'],
    loops: [
      { say: 'If you are upside down, then so are left and right. Fair is fair.', dead: ['You know the arrow. You know the swap. And yet.', 'Your ceiling left. Not your floor left.'], tip: 'On the ceiling left and right are swapped. Hold left to go right, and jump both sets of teeth.',
        objs: [{ k: 'pad', x: 5, y: 8, g: -1 }, mod([4, 13.4, 1, 4.5], { flip: true }), upper(8, 1), upper(11, 1, { y: .35, on: [9.4, 12], d: [0, .65], dur: .09 }), { k: 'pad', x: 14, y: 1, g: 1 }, mod([13.4, 19, 5, 9], { flip: false })] },
      { say: 'Locked. I am sitting on the key. What will you do, drop something on me?', dead: ['Even my furniture is on my side.', 'Safe down here. Very safe.'], tip: 'Climb the step on the right and jump into the anvil. It lands on my head.', lock: true, map: [F, E, E, E, E, E, E, '#............###...#', '#..D..P............#', F, F],
        objs: [teeth(9, 1), anvil(16.55, 4, { on: [16, 18.8, 2, 5.6] })] }]
  },
  {
    name: 'Lights out', sound: 'heart', tale: 'You looked tired, so I turned the lights off.', map: [F, E, E, E, E, E, E, E, '#.P....##..##....D.#', F, F],
    loops: [
      { say: 'Boo.', dead: ['Did you hear something? That was you.', 'It was darker than it looked.'], tip: 'Teeth between the two blocks, then more after them. Jump from block to block.', dark: 1,
        objs: [teeth(9, 2), teeth(14, 1, [12.6, 15.5])] },
      { say: 'The lamp is shy. It only comes on when you stand still.', dead: ['It was right there. In the dark.', 'Stop. Look. Regret.'], tip: 'Stand still to see. The floor between the blocks falls.', dark: 2,
        objs: [teeth(5, 1), fall(9, 2, [7, 11]), teeth(14, 1), teeth(16, 1, [14.6, 17])] },
      { say: 'I left one light on. It is following you.', dead: ['That door was a decoy. A hungry one.', 'You do glow nicely.'], tip: 'The first door eats you. Jump over it.', dark: 1, ghost: true,
        objs: [teeth(9, 2), fake(5, 8, true), teeth(14, 1, [12.6, 15.5])] }]
  },
  {
    name: 'Personal space', tale: 'It is cosy in here. It is getting cosier.', map: [F, E, E, E, E, E, E, '#.......##.........#', '#.P.....##.......D.#', F, F],
    loops: [
      { say: 'Take your time.', dead: ['I said take your time. I lied.', 'Compact.'], tip: 'The ceiling is coming down. Get over the wall fast, then jump the teeth that come up near the door.',
        objs: [block(1, -7, 18, 8, { on: [3.4, 19], d: [0, 8], dur: 3.3, ease: 'lin' }), teeth(13, 2, [11.4, 15.6])] },
      { say: 'The door is right there. So is the wall.', dead: ['Pushed. Politely.', 'The wall says you were in its way.'], tip: 'The door runs back to the start. Turn round at once and jump early: the floor just before it falls.', door: [8, 6],
        flee: [{ on: [6.4, 10.5, 1, 7.2], to: [1, 8] }], objs: [block(19, 1, 16, 8, { on: [3.2, 19], d: [-17.8, 0], dur: 4.1, ease: 'lin' }), fall(4, 2, [3.4, 6], { st: 1, dur: .6 })] },
      { say: 'Breathe in. Breathe out.', dead: ['I was breathing in.', 'Two of you do not fit.'], tip: 'The ceiling breathes. Cross the wall as it goes up.', ghost: true,
        objs: [block(1, -7, 18, 8, { cycle: 2.4, d: [0, 5.7] }), teeth(13, 1)] }]
  },
  {
    name: 'Wrong angle', tale: 'You are looking at this all wrong.', map: [F, E, E, E, E, E, E, E, '#.P..............D.#', '######..####..######', '######..####..######'],
    loops: [
      { say: 'Nothing moved. I turned your screen round.', dead: ['Try standing on your head.', 'The floor is up there. Obviously.'], tip: 'Teeth come up on the middle island. Land, stop, jump.', view: 'flip',
        objs: [teeth(10, 1, [8.3, 11])] },
      { say: 'Hold on, I am carrying the room.', dead: ['Oops. Slipped.', 'My arms are tired.'], tip: 'The middle island falls. Only its right edge holds, so jump long and do not stop.', view: 'tilt',
        objs: [fall(8, 3, [7.6, 11]), teeth(15, 1, [13.4, 16])] },
      { say: 'Every jump turns the world over. Yours, not mine.', dead: ['Dizzy?', 'You both looked lost.'], tip: 'Only the picture turns. Your buttons stay the same.', view: 'jump', ghost: true,
        objs: [teeth(11, 1), teeth(15, 1, [13.4, 16])] }]
  },
  {
    name: 'Long way up', sound: 'climb', tale: 'It went upstairs. I added some stairs.', map: TOWER,
    loops: [
      { say: 'It is only stairs. What could stairs do?', dead: ['That step had somewhere to be.', 'All that way up. For that.'], tip: 'Fallen steps come back. At the top the door jumps down to the middle, so drop after it.',
        flee: [{ on: [14, 19, 0, 5], to: [10, 10] }], objs: [block(13, 13, 6, 1, { on: [9, 13, 10, 15], air: true, d: [4, 0], dur: .14, back: .5 }), teeth(10, 1, [8.2, 12, 4, 7], { y: 7.1 }), fall(4, 4, [3.6, 7.4, 7, 9], { y: 9, h: 1, wait: .35, regrow: 2.2 })] },
      { say: 'Two doors up there now. And something hungry down here.', dead: ['I was hungry, so I got up.', 'One of them is a door. You found the other one.'], tip: 'My mouth climbs from the bottom, so keep moving. The door on the right bites. Go left at the top.', map: TWOTOPS, door: [5, 4],
        objs: [fake(17, 2, true), { k: 'haz', skin: 'mouth', up: true, x: 1, y: 21.5, w: 18, h: 20, on: [3.2, 19], d: [0, -19], dur: 11, ease: 'lin' }, fall(9, 3, [8.8, 12.2, 9, 11], { y: 11, h: 1, wait: .2 })] },
      { say: 'Now go back down. You left the door at the bottom.', dead: ['Falling is easy. Landing is the hobby.', 'Two of you. One of the stairs.'], tip: 'Steer as you fall, left of the teeth. The door runs to the left wall, so turn round and jump twice.', ghost: true, start: [17, 2], door: [17, 18],
        flee: [{ on: [14.4, 19, 16, 19], to: [2, 18] }], objs: [teeth(10, 1, [8.6, 12.4, 16, 19], { y: 19.1, st: 1 }), teeth(9, 2, null, { y: 6.45 }), fall(13, 3, [12.8, 16.4, 3, 5], { y: 5, h: 1, wait: .25 }), teeth(9, 1, null, { y: 14.45 }), teeth(13, 1, [10.6, 15.5, 16, 19], { y: 19.1 })] }]
  },
  {
    name: 'Nap time', piece: { l: 0, at: [1.3, 5.9], name: 'The bell', icon: 'M12 2a2 2 0 0 1 2 2.300A7 7 0 0 1 19 11v5l2 2v1H3v-1l2-2v-5a7 7 0 0 1 5-6.700A2 2 0 0 1 12 2zM9.500 20h5a2.500 2.500 0 0 1-5 0z',
      tale: 'I rang it once and ran away. You came out and laughed. So I rang it again.' },
    tale: 'Shh. I am having a lie down. Every jump you make shakes the ceiling.', map: LOBBY,
    loops: [
      { say: 'Quiet, please. The ceiling comes down a bit every time you jump.', dead: ['You woke me up for that?', 'So many jumps. So little ceiling.'], tip: 'Every jump lowers the ceiling. You only need four: teeth, hole, teeth, teeth.',
        objs: [hush(1.25), teeth(6, 1), teeth(12, 1), teeth(15, 1, [13.3, 16.4])] },
      { say: 'You are still here. So I gave the ceiling some teeth.', dead: ['It bites in its sleep.', 'The door sleepwalks. Did I not say?'], tip: 'The door runs back to the start. Save your jumps, and tap them when the ceiling is low.', map: [F, E, E, E, E, E, E, E, '#.P..............D.#', F, F],
        flee: [{ on: [14.6, 19], to: [1, 8] }], objs: [hush(.95), { k: 'spikes', x: 1, y: 2, w: 18, h: .55, dir: 'd', hush: true, d: [0, .95], dur: .2 }, teeth(6, 1), teeth(11, 1)] }]
  },
  {
    name: 'Staring contest', tale: 'I am watching this one. Closely.', map: LOBBY,
    loops: [
      { say: 'When my eyes are open, you do not move.', dead: ['I saw that.', 'You twitched.'], tip: 'Walk while my eyes are shut. Stop dead when they start to open.', stare: { beat: [[0, 1.3], [1, .45], [2, .9]] },
        objs: [teeth(13, 1)] },
      { say: 'Same game. I am getting sleepy.', dead: ['I was resting ONE eye.', 'Fake blink. Real teeth.'], tip: 'The first blink is fake. The second one is quick. Take small steps.', stare: { beat: [[0, .9], [1, .35], [0, .75], [1, .35], [2, .8], [0, .6], [1, .35], [2, .6]] },
        objs: [teeth(6, 1), teeth(14, 1, [12.2, 15.4])] },
      { say: 'New rule. I get bored when you stand still.', dead: ['Dance for me.', 'You stopped. I noticed. You did too.'], tip: 'It is the other way round now. Keep moving while my eyes are open.', stare: { still: true, beat: [[0, 1], [1, .4], [2, 1.3]] }, ghost: true,
        objs: [{ k: 'block', x: 13, y: 1, w: 2, h: 5, cycle: 2.6, phase: 2.1, d: [0, 3], heavy: true }, teeth(6, 1)] }]
  },
  {
    name: 'Windy day', tale: 'I opened a window. All of them.', map: [F, E, E, E, E, E, E, E, '#.P..............D.#', F, F],
    loops: [
      { say: 'Lovely breeze. It is right behind you.', dead: ['You flew. Briefly.', 'The wind says sorry. It does not mean it.'], tip: 'The wind makes jumps longer. Tap jump, do not hold it.',
        objs: [mod([0, 19], { wind: 2.8 }), teeth(6, 1), teeth(10, 2), teeth(14, 1, [12.4, 15.4])] },
      { say: 'It changes its mind when you jump. So would I.', dead: ['Wrong way. It was the right way before.', 'Blown it.'], tip: 'Each jump turns the wind round. With it behind you jump short, against it hold jump.', map: LOBBY,
        objs: [mod([0, 19], { wind: 3.4, windjump: true }), teeth(5, 1), teeth(15, 1, [13.2, 17]), teeth(13, 2)] },
      { say: 'Gusts now. In. And out.', dead: ['In. That was in.', 'You should have held on to something.'], tip: 'The gust comes and goes. Wait for the lull, then jump.', grudge: true,
        objs: [mod([0, 19], { wind: -7.6, gust: 1.8 }), teeth(5, 2), teeth(14, 2)] }]
  },
  {
    name: 'A present', tale: 'I got you something. Do not thank me.', map: [F, '#.....#######......#', E, E, E, '#........##........#', '#........##........#', '#........##........#', '#.P......##......D.#', F, F],
    loops: [
      { say: 'A second jump! Use it in mid-air. My treat.', dead: ['Too much of a good thing.', 'The ceiling got you something too.'], tip: 'Jump again in mid-air, but tap it. A full second jump reaches my ceiling teeth.',
        objs: [mod([0, 19], { air: 1 }), upper(6, 7, { y: 2 }), teeth(12, 1, [10.4, 14])] },
      { say: 'Have ALL the jumps.', dead: ['Flap flap. Flat.', 'More jumps, more ceiling.'], tip: 'Tap jump to flap across. Wait in the gap between the two slams.', map: [F, E, E, E, E, E, E, E, '#.P..............D.#', '#####..........#####', '#####..........#####'],
        objs: [mod([0, 19], { air: 99 }), { k: 'block', x: 7, y: 1, w: 2, h: 3, cycle: 2, d: [0, 6], heavy: true }, { k: 'block', x: 11, y: 1, w: 2, h: 3, cycle: 2, phase: 1, d: [0, 6], heavy: true }] },
      { say: 'I need them back. You may keep three.', dead: ['Out of jumps. Out of luck.', 'You spent one on nothing. Classic.'], tip: 'Three jumps, three problems: teeth, hole, falling floor. Do not waste one.', map: LOBBY, jumps: 3, hurry: true, ghost: true,
        objs: [teeth(6, 1), fall(13, 2, [11.8, 15.4])] }]
  },
  {
    name: 'Key, please', tale: 'It is locked. I left the key somewhere safe.', map: [F, E, E, E, E, E, E, E, '#.P..............D.#', F, F],
    loops: [
      { say: 'Locked. The key is just there. Help yourself.', dead: ['The key was holding the floor up.', 'You took it. The floor took you.'], tip: 'The floor goes when you take the key. Grab it on the run and jump.', lock: true,
        objs: [key(9, 8), fall(8, 4, null, { key: true, dur: .7 }), teeth(14, 1, [12.4, 15.6], { key: true })] },
      { say: 'It learned that from the door.', dead: ['Keys have legs. Did you not know?', 'It is faster than you and it is a key.'], tip: 'The key runs left, then up over the middle. Jump for it there.', lock: true,
        objs: [key(10, 8, { flee: [{ on: [7.6, 13], to: [2, 8] }, { on: [1, 4.8], to: [11, 6] }] }), teeth(13, 1, [11.6, 14.6], { key: true })] },
      { say: 'Locked again. Fetch.', dead: ['It was never locked. I just drew a lock.', 'The key bites. The door does not.'], tip: 'The door is open. Jump over the key.', lock: 'drawn', ghost: true,
        objs: [key(9, 8, { bite: true }), teeth(14, 1, [12.2, 15.4])] }]
  },
  {
    name: 'Fresh air', piece: { l: 0, at: [9.6, 1.8], name: 'The handle', icon: 'M5 3h6v18H5zM11 9h9a2 2 0 0 1 0 4h-9z',
      tale: 'I only tried it to see. It was open. At yours it is always open.' },
    tale: 'Have some of the good jumps. I am hiding the key better this time.', map: [F, E, E, E, E, E, E, E, '#.P..............D.#', '#####..........#####', '#####..........#####'],
    loops: [
      { say: 'All the jumps, and the wind behind you. Have a nice flight.', dead: ['You had wings and everything.', 'I even gave you wind.'], tip: 'Tap jump again and again to flap across. Stay under the ceiling teeth.',
        objs: [mod([0, 19], { air: 99, wind: 2.2 }), upper(9, 2)] },
      { say: 'Locked. And I hung the heavy thing right up there, where nobody can reach it.', dead: ['Nobody can reach it, I said.', 'That was the floor. The anvil is up.'], tip: 'Jump, then jump again in mid-air, straight into the anvil.', lock: true, map: [F, E, E, E, E, E, E, E, '#..D..P............#', F, F],
        objs: [mod([0, 19], { air: 1 }), teeth(9, 1), teeth(13, 1), anvil(16.55, 2.6, { on: [16, 18.8, 1, 4.6] })] }]
  },
  {
    name: 'No edges', tale: 'I took the walls away. You will not miss them.', map: [F, R, R, R, R, R, R, R, '....P...............', F, F],
    loops: [
      { say: 'The door is right behind that wall. So sad.', dead: ['You found the shortcut. It found you.', 'Out one side, in the other. Ouch.'], tip: 'Walk off the left edge. You come back in on the right.', wrap: true, door: [12, 8], map: [F, ...Array(7).fill('........##..........'), '....P...##..........', F, F],
        objs: [teeth(16, 1, [14.2, 18.4]), teeth(1, 1)] },
      { say: 'It is up there. The only way is down.', dead: ['Same place as last time? Cute.', 'That is not the bottom. There is no bottom.'], tip: 'Fall through the hole and you drop from the ceiling. Steer right on to the ledge.', wrap: true, door: [10, 3], map: ['#####..#############', R, R, R, '.......#####........', R, R, R, '..P.................', '#####..#############', '#####..#############'],
        objs: [fake(12, 8, true), teeth(8, 1, [4.6, 9, 0, 4.2], { y: 4.1 })] },
      { say: 'Run. There is nowhere to run to.', dead: ['Round and round and in.', 'I do laps. I did not mention that.'], tip: 'Do not turn round. Keep running right and jump my teeth. The door gives up in the end.', wrap: true, door: [15, 8],
        flee: [{ on: [12.4, 17.5], to: [3, 8] }, { on: [.6, 3.2], to: [13, 8] }], objs: [{ k: 'haz', skin: 'mouth', round: true, x: -2.5, y: 1, w: 2.5, h: 8, on: [5, 20], d: [200, 0], dur: 40, ease: 'lin' }, teeth(8, 1), teeth(18, 1, [16, 19.8])] }]
  },
  {
    name: 'Bouncy castle', tale: 'No shoes on the castle. No feet either.', map: [F, E, E, E, E, E, E, E, '#.P..............D.#', F, F],
    loops: [
      { say: 'Hold jump to bounce high. Let go to bounce low.', dead: ['Boing. Crunch.', 'Too much boing.'], tip: 'High over the teeth, low under the ceiling, then hold jump at once: the floor after it falls.', map: [F, ...Array(4).fill('#.........####.....#'), E, E, E, '#.P..............D.#', F, F],
        objs: [mod([0, 19], { bounce: true }), teeth(5, 2), upper(10, 4, { y: 5 }), fall(14, 2, [12.6, 16], { dur: .7 })] },
      { say: 'One bit is extra bouncy. One bit is just floor. And the door had sugar.', dead: ['Straight up. As promised by nobody.', 'The door bounces better than you.'], tip: 'Jump over the red spring. On the pale patch press jump yourself. Then do it all again backwards.',
        flee: [{ on: [14.8, 19], to: [1, 8] }], objs: [mod([0, 19], { bounce: true }), { k: 'spring', x: 6, y: 8 }, upper(4, 6), { k: 'flat', x: 10, w: 2, y: 9 }, teeth(12, 2)] },
      { say: 'The springs like you. They follow.', dead: ['It only wanted a hug.', 'You bounced off yourself.'], tip: 'The springs slide to where you are about to land. Bounce low, then go high over them. Teeth at both ends.', ghost: true,
        objs: [mod([0, 19], { bounce: true }), teeth(4, 1, [2.6, 5.6]), { k: 'spring', x: 6, y: 8, w: 1, on: [3.8, 7], air: true, d: [2, 0], dur: .25 }, { k: 'spring', x: 10, y: 8 }, { k: 'spring', x: 12, y: 8, w: 1, on: [10.4, 13], air: true, d: [2, 0], dur: .25 }, upper(5, 11), teeth(14, 1, [12.2, 16.6])] }]
  },
  {
    name: 'Do not press', tale: 'There is a button. It is not for you.', map: [F, E, E, E, E, E, E, E, '#.P..............D.#', '########......######', '########......######'],
    loops: [
      { say: 'There is a big red button. Please leave it alone.', dead: ['You did as you were told. Mistake.', 'I built you a bridge. I never said how much.'], tip: 'Press the button. It builds a bridge, but the far half falls. Jump off the near half.',
        objs: [button(5), block(8, 11, 2, 1, { btn: true, d: [0, -2], dur: .5 }), block(10, 11, 4, 1, { btn: true, d: [0, -2], dur: .5, drop: true }), teeth(15, 1, [12.8, 16.4])] },
      { say: 'You liked the button. It likes you too.', dead: ['It only wanted to be pressed.', 'It worked last time, did it?'], tip: 'Touch no button. They slide to where you land, so hop once on the spot, let them move, then jump.', map: [F, E, E, E, E, E, E, E, '#.P..............D.#', F, F],
        objs: [button(5, { on: [3, 8], air: true, d: [2.4, 0], dur: .22 }), button(10, { on: [8.6, 13], air: true, d: [2.2, 0], dur: .22 }), teeth(14, 1, [12.6, 15.6]), fall(4, 11, null, { btn: true, dur: .6 })] },
      { say: 'I moved the button somewhere you will find it.', dead: ['You always land there. I took notes.', 'Down comes everything.'], tip: 'The button sits where you like to land. Land somewhere else.', grudge: 'button', map: [F, E, E, E, E, E, E, E, '#.P..............D.#', F, F],
        objs: [button(8), teeth(11, 1), block(1, -7, 18, 8, { btn: true, d: [0, 7.9], dur: .4, wait: .1, ease: 'in', heavy: true })] }]
  },
  {
    name: 'Second opinion', tale: 'I made another you. It agrees with nothing you do.', map: HALVES,
    loops: [
      { say: 'Your half is empty. Look at that. So peaceful.', dead: ['It was you. The other you.', 'You killed your only fan.'], tip: 'Watch the twin upstairs, not yourself. If it dies, you die.',
        objs: [teeth(13, 1, null, { y: 4.45 }), teeth(8, 2, null, { y: 4.45 }), teeth(4, 1, [11.5, 18, 6, 9], { y: 5.1 })] },
      { say: 'I put up some walls. Now you disagree.', dead: ['You were out of step.', 'One of you is always wrong.'], tip: 'Walls stop only one of you. Use them to change how far apart you are.', map: [F, E, E, '#...........#......#', '#...........#....Q.#', F, E, '#..............#...#', '#.P............#.D.#', F, F],
        objs: [teeth(6, 1), teeth(8, 1, null, { y: 4.45 }), teeth(4, 1, null, { y: 4.45 })] },
      { say: 'This time the door is upstairs. It is not for you.', dead: ['That door was yours. I ate it.', 'Three of you now. It is getting crowded.'], tip: 'The twin has to reach the door upstairs. Lean on the wall and let it catch up.', twinDoor: true, door: [2, 4], ghost: true, map: [F, E, E, E, '#................Q.#', F, E, '#.............#....#', '#.P...........#....#', F, F],
        objs: [fake(17, 8, true), teeth(6, 1), teeth(9, 1, null, { y: 4.45 })] }]
  },
  {
    name: 'Day off', piece: { l: 0, at: [13.6, 5], name: 'The number', icon: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zM10 7v2h1.500v6H10v2h5v-2h-1.500V7z',
      tale: 'I have hundreds of doors. Nobody has ever gone looking for one of them.' },
    tale: 'Last rest before the end. I tidied up. All my heavy things are on one shelf.', map: [F, E, E, E, E, E, E, E, '#.P..............D.#', F, F],
    loops: [
      { say: 'I pumped the castle back up. Outdoors. In a storm.', dead: ['Bounced away. Like litter.', 'Fun has weather in it.'], tip: 'The wind blows you back and then stops. Bounce low while it blows, high when it stops.',
        objs: [mod([0, 19], { bounce: true, wind: -5, gust: 2 }), teeth(6, 1), teeth(12, 1)] },
      { say: 'Locked. That big red button is mine. Do NOT press it.', dead: ['Good. Stay away from my button.', 'Not the button. Good.'], tip: 'Press the button. For once, it is a good idea.', lock: true, map: [F, E, E, E, E, E, E, E, '#..D..P............#', F, F],
        objs: [teeth(9, 1), button(13), anvil(15.7, 2, { btn: true, wait: .1 }), anvil(17.4, 2, { btn: true, wait: .5 }), anvil(16.55, 2, { btn: true, wait: .9 })] }]
  },
  {
    name: 'Painted on', tale: 'I redecorated. Some of it is even real.', map: [F, E, E, E, E, E, E, E, '#.P..............D.#', '########...#########', '########...#########'],
    loops: [
      { say: 'I fixed the hole. Nearly.', dead: ['Still wet.', 'That floor was a picture of a floor.'], tip: 'The first tile after the hole is paint. So is one further on. Jump long.',
        objs: [paint(10, 9, 1, 2), paint(14, 9, 1, 2)] },
      { say: 'Two nice platforms. And nothing at all in front of them.', dead: ['Lovely brushwork, though.', 'You jumped into a painting.'], tip: 'The platforms are paint. Walk straight out on to nothing, then jump over them.', map: [F, E, E, E, E, E, E, E, '#.P..............D.#', '#####..........#####', '#####..........#####'],
        objs: [paint(8, 8, 2, 1), paint(11, 8, 2, 1), block(5, 9, 3, 1, { hid: true }), block(12, 9, 3, 1, { hid: true })] },
      { say: 'Dead end. Sorry. Go home.', dead: ['You were so close to the wall.', 'Mind the paint. And what is in it.'], tip: 'The wall is paint. Walk through it and jump once inside.', grudge: true, map: [F, E, E, E, E, E, E, E, '#.P..............D.#', F, F],
        objs: [teeth(6, 1), paint(11, 1, 8, 8), teeth(15, 1, [12.2, 16.4])] }]
  },
  {
    name: 'Growing pains', tale: 'You looked a bit small. Or a bit big. I fixed it.', map: [F, E, E, E, E, E, E, E, '#.P..............D.#', '###########..#######', '###########..#######'],
    loops: [
      { say: 'Drink me. It is only a small drink.', dead: ['Small legs. Small jump. Big hole.', 'Little you, littler chance.'], tip: 'Drink it, walk under the wall and jump from the very edge. Teeth come up where you land, so jump again.',
        objs: [bottle(4, 'small'), block(6, 1, 3, 7.4), teeth(14, 1, [13, 15.4])] },
      { say: 'Another drink? You must be thirsty.', dead: ['You outgrew the room.', 'Big head. Small door.'], tip: 'Jump over the big bottle or you will not fit under the ceiling.', map: [F, ...Array(6).fill('#........#####.....#'), '#........#####.....#', '#.P..............D.#', F, F], hurry: true,
        objs: [bottle(1, 'mid'), bottle(6, 'big'), teeth(11, 1, [16, 19]), teeth(15, 1, [13.8, 16.6])] },
      { say: 'Now every jump changes your size.', dead: ['Wrong size. Try the other one.', 'Big you, small you, dead you.'], tip: 'Be small for the tunnel and big for the wall. Jump on the spot to swap.', ghost: true, map: [F, E, E, E, E, E, '#............##....#', '#............##....#', '#.P..........##..D.#', F, F],
        objs: [mod([0, 19], { sizejump: true }), teeth(5, 1), teeth(11, 1, [9.2, 13.6]), block(7, 1, 3, 7.4)] }]
  },
  {
    name: 'Home, sort of', sound: 'box', tale: 'That is your house. That is your door. Go on, walk in.', map: LOBBY,
    loops: [
      { say: 'Walk to the door. That is the whole game.', dead: ['You remembered this room. So did I.', 'It was easy the first time. I was being nice.', 'Home is where the teeth are.'], tip: 'Teeth come up before the hole. Jump long, the floor behind it goes. Then keep running and jump once more.',
        objs: [teeth(6, 1, [4, 7.4]), fall(11, 2, [8.4, 13.4]), { k: 'spikes', x: 13, y: .35, w: 1, h: .55, dir: 'd', on: [11.6, 14.6], d: [0, 8.85], dur: .5, ease: 'in' }, teeth(15, 1, [13.6, 16.5])] },
      { say: 'You looked nervous. That was lovely.', dead: ['It is only a door. Chase it.', 'I open wide.'], tip: 'Follow the door back, then forward again. Then run from my mouth.',
        flee: [{ on: [14.6, 19], to: [1, 8] }, { on: [1, 4.4], to: [17, 8] }], objs: [mouth([0, 19], { st: 2, dur: 4.4 }), teeth(12, 1, [10.4, 14], { st: 2 })] },
      { say: 'All my favourites at once.', dead: ['That one is a classic.', 'I am running out of teeth. Not really.'], tip: 'Your buttons swap before the hole. The floor after it falls and teeth wait at the end.', grudge: true,
        objs: [mod([5, 9], { flip: true }), fall(12, 2, [11.2, 14.5]), mod([14.4, 19], { flip: false }), teeth(15, 1, [13.6, 16.6])] },
      { say: 'This is the last door. I will miss you. So will you.', dead: ['Stay. We have teeth.', 'One more. Just one more.'], tip: 'The door runs back once. Both floors by the hole fall, so keep jumping.', ghost: true, last: true,
        flee: [{ on: [15, 19], to: [1, 8] }], objs: [fall(12, 2, [11.2, 14.5]), fall(6, 2, [4.6, 9.2], { st: 1 })] }]
  },
  {
    name: 'The attic', bonus: 30, sound: 'heart', tale: 'I keep things up here. Things that slide. In the dark.', map: LOBBY,
    loops: [
      { say: 'Mind your step. I polished the floor and lost the light bulb.', dead: ['That was my good box.', 'Something soft. Oh. You.'], tip: 'You slide in the dark. Jump the teeth, the hole, the teeth, and then once more.', dark: 1,
        objs: [mod([0, 19], { slip: true }), teeth(6, 1), teeth(12, 1), teeth(15, 1, [13.2, 16.4])] },
      { say: 'The jump button is up here too. The broken one.', dead: ['The attic has two floors. One of them is a ceiling.', 'Even the dark felt that.'], tip: 'Jump turns you upside down. Swap before each set of teeth, on the floor and on the ceiling.', dark: 1, ghost: true, map: [F, E, E, E, E, E, E, E, '#.P..............D.#', '########.....#######', '########.....#######'],
        objs: [mod([0, 19], { gravjump: true }), teeth(5, 1), upper(10, 2), upper(14, 1), teeth(15, 1)] }]
  },
  {
    name: 'Rush hour', bonus: 50, tale: 'You are late. I am right behind you. Hungry.', map: [F, E, E, E, E, E, E, E, '#.P..............D.#', '######...###...#####', '######...###...#####'],
    loops: [
      { say: 'Run. I would, if I were you. I am glad I am not you.', dead: ['Late. And lunch.', 'You stopped to think. Adorable.'], tip: 'You have a second jump in mid-air. Jump both holes, and keep running all the way.',
        objs: [mouth([3, 19], { dur: 3.9 }), mod([0, 19], { air: 1 }), teeth(10, 1), teeth(15, 1, [13.4, 16.6])] },
      { say: 'Now with the wind behind you. And me behind the wind.', dead: ['Fast food.', 'You ran out of floor before I ran out of teeth.'], tip: 'The wind makes jumps long, so tap. The middle floor falls. Jump off its near edge, then twice more over teeth that come up.', ghost: true, map: [F, E, E, E, E, E, E, E, '#.P..............D.#', F, F],
        objs: [mouth([3, 19], { dur: 3.7 }), mod([0, 19], { wind: 2.4 }), teeth(5, 1), fall(8, 4, [6.4, 12]), teeth(13, 1, [11.4, 14.2]), teeth(16, 1, [14.2, 17])] }]
  },
  {
    name: 'The spare key', bonus: 60, sound: 'box', tale: 'No. Not that one. That is the key to YOUR door. I need that.', map: [F, E, E, E, E, E, E, E, '#.P..............D.#', F, F],
    loops: [
      { say: 'You want the key? The key does not want you.', dead: ['It bites back when I train it.', 'It ran. You did not run enough.'], tip: 'The key runs to the start, then over the middle. The floor there goes when you take it.', lock: true,
        objs: [teeth(6, 1), key(10, 8, { flee: [{ on: [7.6, 13], to: [2, 8] }, { on: [1, 4.8], to: [10, 6] }] }), fall(9, 3, null, { key: true, dur: .7 }), teeth(14, 1, [12.4, 15.6], { key: true })] },
      { say: 'Shh. If you jump, the ceiling hears you. Then it comes to look.', dead: ['It only wanted to see you up close.', 'Quietly, I said. Louder than you died.'], tip: 'Every jump lowers the ceiling. Take the key on the way, and jump only over teeth.', lock: true, ghost: true,
        objs: [hush(1.25), teeth(6, 1), key(9, 8), teeth(12, 1, [10.2, 13.4]), teeth(15, 1)] },
      { say: 'I am sitting on it. For good. You cannot reach up there. Nobody can.', dead: ['Safe. Comfortable. Winning.', 'You will never drop that on me. Never.'], tip: 'Two jumps in the air, straight into the anvil. Then walk back to the door on the left.', lock: true, map: [F, E, E, E, E, E, E, E, '#..D..P............#', F, F],
        flee: [{ on: [1, 6.4], to: [11, 8] }], objs: [mod([0, 19], { air: 1 }), teeth(9, 1), teeth(13, 1, [10.8, 14.6]), anvil(16.55, 2.6, { on: [16, 18.8, 1, 4.6] })] }]
  }
];
})();
if (typeof module !== 'undefined') module.exports = ROOMS;
