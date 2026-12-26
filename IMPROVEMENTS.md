# One More Door: improvement plan

Handoff notes from a design review on 2026-12-25. All five steps were built the same
day; the numbers chosen are at the bottom and "Current state" describes the game before.
The owner agreed with the direction of every section; exact numbers marked
"proposed" are still open to tuning.

## The goal

Keep the game as addictive as it is now, polish it, and give deaths and stars
a meaning. Right now a player only cares about finishing a level.

## Principles (apply to every change)

1. **Never take progress away.** Deaths are the content of a troll
   platformer: the first death to each trap is the joke. Punishing it punishes
   playing as designed.
2. **Retry stays instant and free.** This is the "one more try" pull that
   Level Devil, Celeste and Super Meat Boy all rely on.
3. **A stuck player always has somewhere else to go.** Frustration with no
   exit is where people quit.
4. **Stakes are visible or opt-in, never forced.** Loss should be something
   the player watches happen (a star breaking) or chose (a bet).
5. **Locked things stay visible.** A locked room or mode with a name on it
   teases; a hidden one does nothing.
6. **Everything speaks in the devil's voice.** No developer words ("Title"),
   no settings-form layouts.

Research caveat: the evidence behind these is design commentary and reviews.
No hard retention numbers were found for lives versus instant retry.

---

## 1. Deaths and stars

### Rejected: demoting the player a level after too many deaths

The owner's original idea. Not doing it, because:

- It breaks principle 1.
- These rooms are knowledge puzzles. Once the trick is known, the earlier
  level has no challenge, so replaying it is a chore.
- The penalty lands when the player is most frustrated, which is when they
  close the tab.
- The genre moved away from progress-loss penalties, Kaizo games included.

The instinct behind it (deaths should have stakes) is right and is delivered
by the items below instead.

### Current state

- Stars exist: 3 for under 4 deaths in a room, 2 for under 12, else 1
  (`save.stars`, set in `game.js` where `roomDeaths` is checked on room clear).
- `roomDeaths` counts a whole room from its first door and is `null` if the
  room was entered part-way or skipped.
- Stars are invisible during play, unlock nothing, and the game never says
  they are a replay goal. A first run cannot realistically earn 3.

### Build, in this order

1. **Live stars in the HUD.** Show three stars while playing a room. At the
   4th death the devil breaks one in front of the player with a line; at the
   12th he breaks another. This is the "death limit": crossing it costs
   something visible, never progress.
2. **Stars on the win screen.** Show the stars earned next to the dance, with
   a near-miss line such as "2 more deaths and I'd have kept that star", so
   the replay itch starts there.
3. **A reason to collect stars.** Show the star total on the map. Gate bonus
   rooms and a "true ending" behind the total (the devil keeps the key at the
   normal ending; enough stars wins it back). Needs new rooms; thresholds not
   decided.
4. **Double or nothing.** After a room is beaten, the devil offers a bet:
   replay it under N deaths to win a star, fail and lose one. Opt-in only.
   This is the demotion idea in a safe form.
5. **A daily door.** Seed the forever loop by date: one attempt, 3 lives,
   shareable result. The forever loop already has lives, so this is where a
   lives mode belongs.

### Do not

- Do not gate the main road by stars (see section 2).
- Do not add a currency, shop or cosmetics yet. Add only if stars prove that
  people replay.
- Do not add lives or any death cap to the main road.

---

## 2. Map unlocking

### Current state

Commit `657ab27` opened every room. Later doors inside a room ("stones")
still have to be reached. The rule is `open` in `map.js`.

The owner's reason for opening everything is correct: a stuck player with
nowhere to go quits. But a fully open map has costs:

- Beating a room changes nothing on the map, so the win feels smaller.
- Nothing is left to wonder about.
- Anyone can walk into the last room ("Home, sort of") on minute one, so the
  chase story has no payoff.
- Later rooms build on earlier tricks; jumping ahead gives deaths the player
  cannot understand.

### Decision

- **Rolling window.** Rooms are open up to 3 (proposed) past the furthest
  room beaten or skipped. A stuck player always has alternatives, and every
  win visibly opens a new room.
- **Last room locked** until every other room is beaten or skipped.
- **Locked rooms stay visible** with their name and the devil's line.
- **Sub-doors stay locked** as they are now. Each room is one joke that
  escalates door by door, and stars count deaths from the first door.
- **Stars never gate the main road.** Main road opens by beating or skipping.
  Stars open extras only (bonus rooms, true ending). Otherwise a weak player
  is stuck again.

Scope: the `open` rule in `map.js`, plus a test in `test.js`.

---

## 3. Opening screen and home

### Problems

- The map's back button says "Title", a developer word. "Back to the title"
  also appears on the pause and end screens.
- "Keep going" is used twice for different actions: continue the save (title
  screen) and unpause (pause menu). On the title it does not say where to.
- A returning player gets an extra tap: title, then map.
- Music and sound can only be changed by pausing mid-level.

### Decision

- **First visit only:** show the name, the story line and "Play".
- **Every later visit:** open straight on the map with the little guy on the
  current room. The map is home.
- **Remove the "Title" button** and every "Back to the title". Put small
  music and sound icons in that corner of the map.
- **Forever loop shown on the map as a locked item** ("Beat 6 doors") until
  unlocked, instead of hidden.

Scope: `#title`, `#world`, `#back` in `index.html`; `toTitle`, `toMap` and
the button wiring in `game.js`.

---

## 4. Pause menu

### Problems

- Seven stacked pill buttons under "Giving up?" reads like a settings form.
- "Skip this one" is solid white directly under the main button: the second
  loudest control, one tap, no confirmation.
- "Tell me the trick" is quieter than skip, though it keeps people playing.
- Play, help, settings and leaving are mixed in one column.
- Two exits (Map, Back to the title) do nearly the same job.
- The sheet is 94% opaque and hides the room and its face.

### Decision

- **Three tiers:**
  1. One big "Keep going".
  2. A row of two quiet help buttons: "Tell me the trick" and "Skip".
  3. A row of small round icons: music, sound, map.
- **Lighter dim** so the frozen room stays visible behind the devil.
- **Help escalates:** hint after 3 deaths (as now), skip only after about 8
  (proposed).
- **The devil offers help in the room itself** after enough deaths, because
  frustrated players often never open pause.
- **One exit**, to the map.

Scope: `#menu` in `index.html`; `pause`, `skip`, `hint` wiring in `game.js`.
No game logic changes.

---

## Suggested build order

1. Live HUD stars + stars on the win screen (section 1, items 1 and 2).
2. Map as home + pause menu redesign (sections 3 and 4).
3. Rolling window unlock (section 2).
4. Star total, bonus rooms and true ending (section 1, item 3).
5. Double or nothing, then daily door (section 1, items 4 and 5).

Steps 1 to 3 need no new rooms. Run `node test.js` after each.

## Numbers chosen (still open to tuning)

- Window: 3 rooms ahead (`Road.AHEAD` in `map.js`).
- Skip: offered after 8 deaths on one door (`SKIP` in `game.js`), in the room and in the pause menu.
- Bonus rooms: three, at 30, 50 and 60 of 93 stars (the last was 70 until 2026-12-26) (`bonus` in `levels.js`).
  Beating the third, "The spare key", is the true ending.
- Double or nothing: removed on 2026-12-26, see below. Stars can no longer be lost.
- Today's door: 3 lives, one go a day, open after the first 6 levels since 2026-12-26 (it was 10).

---

## Progression plan (agreed 2026-12-26)

Cut down from a longer ChatGPT spec after checking it against the code.

1. **Basics (built 2026-12-26).** Stars are best records and never go down. One go at
   a whole room: at most 1 death per door for 3 stars, under 4 per door for 2
   (`Road.most`). Skipping a door gives no stars until every door of the room is
   beaten, which gives one. The HUD, win screen and share text count this go only.
   The bet became a free "Again for 3 stars". Skipped rooms are marked on the map.
   Save is version 6; the old save is kept under `one-more-door-before-6`.
   Deaths per mode (`save.by`) are counted from version 6 on: older ones cannot be split.
2. **Trophies and stats (built 2026-12-26).** 22 trophies worked out from the save
   (`Road.trophies`): the 15 of the spec, three stars on all 28 levels of the road, the
   five pieces of step 4, four for dying and one for seven days running at today's door.
   Four are secret: they show as ??? until they are won.
   Trophy room and numbers are one page, opened from the map. A card at the top tells
   of a new trophy without stopping the game. A day counts for the daily trophies once
   five of its doors are done.
3. **Daily door (built 2026-12-26).** `Road.daily` works it out from the date alone, so
   everybody gets the same five doors: one each from five of the first 6 levels, easy
   ones first, never one with an anvil. Open once those 6 are beaten or skipped
   (`Road.SOON`). One trick of the light a day, in turn: back to front, lights out, upside
   down, all at sea. They change the picture and never the rules, so test.js still
   proves the doors. Written down after every door and death, so a reload costs nothing.
   Resets at local midnight. The share text is five squares, like Wordle.
4. **Extras (built 2026-12-26).** Five pieces of the front door, one in each quiet room
   (`piece` in `levels.js`), kept even if you die on the spot. test.js proves each can be
   reached. A 17th trophy for all five. The forever loop has lines at 5, 10, 15, 20, 30
   and 50 doors and remembers the last five goes.

Cut: weekly contract, forever loop ghost (its doors are random, so there is no run to
race), a second secret ending, a new save layout and an event system.

## Coming back (built 2026-12-26)

1. **Counting.** `track` in `game.js` sends a few events to Vercel Web Analytics: `start`,
   `room`, `skip`, `again`, `daily`, `daily_done`, `back` and `share`. It was on the cut list
   until the goal became bringing people back. Nothing is sent until Web Analytics is on in the
   Vercel dashboard and its script tag is in `index.html`. Custom events need a paid plan.
2. **A link** in every share text and on the dance card (`LINK`).
3. **The star counter** shows the next bonus room, not the total.
4. **Days running** at today's door (`Road.turnUp`). Turning up counts, winning does not. One
   missed day is forgiven, and the next one after a full week. He also says what tomorrow is.
5. **A line** when they have been away for a day or more (`save.last`).
