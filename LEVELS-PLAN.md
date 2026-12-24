# One More Door: 11 new rooms (12 → 23 rooms, 37 → 70 doors)

Status: design agreed, no code written yet. This file is the handoff: a new session can build from it alone.

## What the research says
- Level Devil groups stages into themed "doors" of about five, each built on one trick that keeps mutating. Our rooms with 3 loops already do this.
- Reviews call it "brutally fair": you always see why you died, and the next try punishes the habit the last trap taught you.
- Troll-level guides agree: a steady run of surprises, each one funny, never one cheap trick at the end.
- Inspiration only. Every room below is a new idea built on our devil, door and ghost. Do not copy Level Devil's levels, art or names.

## Rules every new room follows
- One new idea per room, never reused as the main trick elsewhere.
- Three beats: door 1 teaches it, door 2 betrays what door 1 taught, door 3 remixes it with the ghost or the grudge.
- The devil's eyes still glance at the next trap, and his death line always names the cause.
- Each door is 10 to 25 seconds long.
- Each room gets its own palette, landmark, music mood and one-line tale.
- Devil's voice: short, dry, plain words, as in the existing `say` and `dead` lines.

## Always beatable: annoying, never impossible
- Proof by machine: `node test.js` searches for a winning run of every door. No new door ships until it passes, and each new rule is added to the solver first.
- Worst case covered: the solver must also win with grudge teeth on every possible spot, with the impatient drop, and against the ghost, as it does today.
- Human-sized timing: the solver only decides every 0.13 s, so no door can need frame-perfect input. Every jump keeps at least half a tile of spare room.
- No luck: traps sit in the same place and fire the same way every try, so each death teaches something that still holds next try.
- One new lesson per death: at most 3 or 4 surprises per door, so a first-time player clears it in about 3 to 8 deaths. More than that in playtest means the door gets softened.
- Each surprise is survivable once known: after you have seen a trap, beating it takes ordinary skill, not a trick.
- The game eases off when you struggle, as now: the ghost slows after each death, the devil's eyes point at the next trap, the pause menu hints after 4 deaths.
- New: after 8 deaths on one door the devil's death line names the answer outright (for example "The button. Jump over the button.").
- The way out stays: instant restart, and Skip in the pause menu.

## The new rooms (rooms 13 to 22, then "Home, sort of" becomes room 23 and stays last)

### 13. Staring contest (vibe: playground game, tense and silly)
- Idea: the devil blinks. Move while his eyes are open and he eats you.
- Door 1: slow, even blinks. Door 2: he fake-blinks and peeks early. Door 3: reversed, standing still while he looks kills you, plus ghost.
- Tale: "I am watching this one. Closely."

### 14. Windy day (vibe: washing lines, kites, pale sky)
- Idea: wind pushes you sideways the whole time.
- Door 1: tailwind makes every jump overshoot into teeth. Door 2: the wind turns round each time you jump. Door 3: gusts on a rhythm, with grudge teeth.
- Tale: "I opened a window. All of them."

### 15. A present (vibe: birthday, ribbons, too generous)
- Idea: he gives you extra jumps, and every gift is a trap.
- Door 1: double jump, under ceiling teeth. Door 2: endless jumps through slamming ceilings, flappy style. Door 3: only three jumps for the whole room, counted on screen, plus ghost.
- Tale: "I got you something. Do not thank me."

### 16. No edges (vibe: night sky, stars, endless)
- Idea: the room wraps. Walk off the left, arrive on the right. Fall in a pit, drop from the ceiling.
- Door 1: the door is walled off, the only way is backwards. Door 2: you must fall through a pit to land on a high ledge. Door 3: the mouth chases and wraps round too.
- Tale: "I took the walls away. You will not miss them."

### 17. Do not press (vibe: control room, one big red button)
- Idea: a button on your path that changes the room.
- Door 1: pressing it builds the bridge. Door 2: same button drops the floor, so jump over it. Door 3: the button moves to where you like to land (grudge).
- Tale: "There is a button. It is not for you."

### 18. Key, please (vibe: hotel lobby, brass and carpet)
- Idea: the door is locked and the key has its own ideas.
- Door 1: grab the key, the floor leaves as you take it. Door 2: the key runs away like the door does. Door 3: the door was never locked, the key bites, plus ghost.
- Tale: "It is locked. I left the key somewhere safe."

### 19. Painted on (vibe: cardboard theatre set, flat and fake)
- Idea: some floor is paint you fall through, some empty air is solid.
- Door 1: one painted floor tile over the pit. Door 2: the real path is an invisible bridge, the visible one is paint. Door 3: walls are paint too, the door sits behind one, with grudge teeth.
- Tale: "I redecorated. Some of it is even real."

### 20. Bouncy castle (vibe: fairground, loud colours)
- Idea: the whole floor is springs and you never stop bouncing.
- Door 1: bounce under ceiling teeth by timing short hops. Door 2: one spring is far too strong, one is flat. Door 3: springs slide under you mid-air, plus ghost.
- Tale: "No shoes on the castle. No feet either."

### 21. Growing pains (vibe: toy box, everything the wrong size)
- Idea: bottles on the path change your size. Small fits through gaps but jumps low. Big jumps far but hits every ceiling.
- Door 1: shrink to walk under a wall, then a pit your small jump only just clears. Door 2: a grow bottle sits right before a low ceiling, so jump over the bottle. Door 3: every jump swaps your size, plus ghost.
- Tale: "You looked a bit small. Or a bit big. I fixed it."
- Fair play: bottles only stand in open space, so a size change never squashes you on the spot.

### 22. Second opinion (vibe: hall of mirrors, silver and glass)
- Idea: a twin stands on the far side and copies you back to front. If the twin dies, you die.
- Door 1: your half is empty, the twin's half has teeth, so you jump over nothing. Door 2: walls stop only one of you, use them to fall out of step and line up again. Door 3: the door is on the twin's side and only the twin can walk in, plus ghost.
- Tale: "I made another you. It agrees with nothing you do."

### Tall room, placed as room 12 so the middle of the game gets a change of shape: Long way up (vibe: tower stairwell, cold stone)
- Idea: the room is two screens tall and the camera follows you.
- Door 1: climb the ledges, one pulls back into the wall as you jump for it. Door 2: the mouth rises from the bottom, so do not dawdle. Door 3: you start at the top and the door is at the bottom, steer the fall past the teeth, plus ghost.
- Tale: "It went upstairs. I added some stairs."
- With this at 12, the rooms above shift one up: Staring contest is 13 ... Second opinion is 22, "Home, sort of" is 23.

## How the code is laid out (for whoever builds this)
- `levels.js`: all room data. Read the comment block at its top, it explains every trap field.
- `sim.js`: rules only, no drawing. Player, traps, mods, ghost, door.
- `game.js`: drawing, input, menus, save data, devil lines.
- `imp.js`: `LOOKS` (one palette per room) and `MARKS` (one landmark per room).
- `map.js`: the world map, builds itself from `ROOMS`, needs no change.
- `test.js`: the solver. Run `node test.js` for all rooms or `node test.js 14` for one.

## To add any room, touch these places
- `levels.js`: the room, inserted before "Home, sort of".
- `imp.js`: one new `LOOKS` row and one new `MARKS` entry at the same index.
- `game.js` `look()`: the music mood list has exactly 12 numbers, add one per room.
- `game.js` `finish()`: `WHO` and `NAMES` need an entry for every new death cause (for example stare, wind, twin, key).
- `test.js` `key()`: add any new sim state (wind, jumps left, size, twin position, blink phase) or the solver will wrongly merge states.
- `game.js` line 10, save data: bump to `v: 3`. Old saves index "Home, sort of" as room 11 and stages 33 to 36. Move those to the new last room, and shift `stars`, `paths`, `habits` for room 11 the same way.

## Build cost, cheapest first
- Free, existing parts only: Bouncy castle, Do not press (needs only a button drawing).
- Small rule change in `sim.js`: Windy day (a `wind` mod), A present (a `jumps` mod), Painted on (a draw-only fake block, plus existing `hid` blocks), Key, please (a key pickup and a locked flag on the door).
- Medium: Staring contest (blink cycle in the sim, the drawn devil reads it), No edges (wrap in `tile`, `hit` and the pit check).
- Large, one at a time: Growing pains (player size stops being the constants `PW` and `PH`), Second opinion (player step becomes a function run for two bodies), Long way up (map height no longer fixed at 11 in `sim.js`, `game.js` drawing and the `test.js` assert, and a vertical camera).

## Order of work
- Step 1: the two free rooms, with palette, landmark, mood and the save migration.
- Step 2: the four small-rule rooms, one at a time, each passing `node test.js` before the next.
- Step 3: Staring contest and No edges.
- Step 4: the three large rooms. After each engine change, all old doors must still pass `node test.js` before the new room is written.
- Step 5: the "after 8 deaths, say the answer" line for every door.
- Step 6: play all 23 in order and reshuffle so hard and gentle rooms alternate.

## Sources
- https://poki.com/en/g/level-devil
- https://store.steampowered.com/app/3242750/Level_Devil/
- https://toucharcade.com/?p=319173
- https://www.pocketgamer.com/level-devil/review/
- https://causalzap-astro.pages.dev/en/blogs/level-devil-levels-1-16
- https://www.gamedeveloper.com/design/troll-games-design-a-golden-path
- https://medium.com/@KevinHainline/super-mario-maker-and-the-devious-joy-of-the-troll-level-fdb1894aa7e1
