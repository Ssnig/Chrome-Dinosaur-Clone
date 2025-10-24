Neon Runner Project Overview
============================

Files
-----
index.html
  - Sets up the HUD (scoreboard, day/night toggle), the layered game world (sky, terrain, ground, runner, obstacle layer) and informational footer.
  - Loads Google Fonts, the GSAP runtime from CDN, and the main logic file `game.js`.

styles.css
  - Defines the day/night visual themes, parallax terrain styling, penguin player design, obstacle skins, and responsive layout rules.
  - Uses CSS custom properties to keep colors, gradients, and sizing consistent between modes.

game.js
  - Boots the GSAP timelines (`setupTimelines`) that animate the penguin wings/feet, parallax terrain, and drifting clouds.
  - Maintains all gameplay state in the `gameState` object (jump physics, score, spawn timers, day/night cycling, and progressive speed boost).
  - Handles inputs (`keydown`, `keyup`, pointer/touch) so holding the jump button gives longer airtime.
  - Runs the main loop (`updateFrame`) which:
      * Applies gravity with hold-to-jump logic.
      * Increments the endless-runner speed over time (BASE_SPEED + `speedBonus`).
      * Advances the score, spawns obstacles, and flips between day/night on a timer.
  - Creates ground and flying obstacles (`spawnObstacle`) and moves them each frame (`updateObstacles`) while checking for collisions to end the run.

Key Tunables
------------
BASE_SPEED (px/sec)        -- Starting horizontal scroll speed.
SPEED_GROWTH_RATE          -- Additional speed gained each second; higher means difficulty ramps faster.
MAX_SPEED_BONUS            -- Caps how fast the world can get.
JUMP_FORCE                 -- Initial jump impulse; pairs with HOLD/RELEASE gravity multipliers to control jump arc.
HOLD_GRAVITY_MULTIPLIER    -- Lowers gravity while the jump button stays held for floatier jumps.
RELEASE_GRAVITY_MULTIPLIER -- Strengthens gravity after releasing to bring the runner down quickly.
SPAWN_INTERVAL_MIN/MAX     -- Range (ms) for obstacle spawn timing. Reduced automatically as score rises.
DAY_NIGHT_INTERVAL         -- Duration (ms) before the scene toggles between day and night.

Control Reminders
-----------------
Keyboard: Space, W, or Up Arrow to jump (hold for extra height).
Pointer / Touch: Press or tap the game area to jump; hold to stay airborne longer.
Restart Button: Instantly resets the state and starts a new run.

Implementation Notes
--------------------
- Runner is a stylised neon penguin; wings and feet are driven by a looping GSAP timeline for a lively waddle/flap.
- Player hitbox is shrunk (`PLAYER_HITBOX_SHRINK_*`) so visuals feel fairer than the raw bounding box.
- Flying drones no longer track the player; instead they hover with a simple sinusoidal bob (`bobPhase`, `bobSpeed`, `bobAmplitude`).
- The runner's forward speed now ramps continuously as long as you survive, making later obstacles more challenging.
- Day/night mode can be toggled manually with the HUD switch or will auto-cycle every ~26 seconds during play.
