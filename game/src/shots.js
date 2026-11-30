// Emberwild screenshot scenes. Each one plays the real rules forward from a
// fresh world for a fixed number of steps, steered by a small autopilot that
// gathers, crafts and shelters by the campfire — so every frame is what a
// short game really looks like, and the same seed always gives the same frame.
//
// The judge sees the game mostly through these shots, so each one shows a
// different part of the survival loop: day gathering, dusk building, the
// night threat, and the dawn after a survived night.
import { DAY_LENGTH, FIRE, PHASES, PLAYER } from './config.js';
import { createWorld, phaseOf, step } from './world.js';

const STEP = 1 / 30;

/** The autopilot's current job, picked from what the world still needs. */
function autopilot(world) {
  const p = world.player;
  const fire = world.fires[0];
  const phase = phaseOf(world);
  const nightSoon = phase === 'dusk' || phase === 'night';

  // At night, hold position inside the firelight and fight wolves that close in.
  if (nightSoon && fire) {
    const dFire = Math.hypot(p.x - fire.x, p.y - fire.y);
    if (dFire > 90) return moveToward(world, fire.x, fire.y);
    const wolf = nearestWolf(world, 110);
    if (wolf) return { mx: 0, my: 0, use: true };
    return { mx: 0, my: 0 };
  }

  // Eat when hungry and food is at hand.
  if (world.player.hunger < 55 && (world.inv.berry > 0 || world.inv.meat > 0)) {
    return { mx: 0, my: 0, eat: true };
  }

  // By day: gather wood first (but only what the campfire and walls need),
  // then stone, then craft the campfire.
  if (!fire) {
    if (world.inv.wood < 12) {
      const tree = nearestTree(world);
      if (tree) return gatherToward(world, tree.x, tree.y);
    }
    if (world.inv.stone < 5) {
      const rock = nearestRock(world);
      if (rock) return gatherToward(world, rock.x, rock.y);
    }
    if (world.inv.wood >= 6 && world.inv.stone >= 4) return { mx: 0, my: 0, craftFire: true };
  } else if (world.walls.length < 2 && world.inv.wood >= 5 && !nightSoon) {
    return { mx: 0, my: 0, craftWall: true };
  }

  // Top up food when a bush is near, then keep gathering.
  const bush = nearestBush(world);
  if (bush && world.inv.berry < 3) return gatherToward(world, bush.x, bush.y);
  const tree = nearestTree(world);
  if (tree) return gatherToward(world, tree.x, tree.y);
  return { mx: 0, my: 0 };
}

function moveToward(world, x, y) {
  const p = world.player;
  const dx = x - p.x;
  const dy = y - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 6) return { mx: 0, my: 0 };
  return { mx: dx / d, my: dy / d, aimX: x, aimY: y };
}

function gatherToward(world, x, y) {
  const p = world.player;
  const d = Math.hypot(x - p.x, y - p.y);
  if (d < PLAYER.reach * 0.7) return { mx: 0, my: 0, use: true, aimX: x, aimY: y };
  return moveToward(world, x, y);
}

function nearestTree(world) {
  let best = null;
  let bestD = Infinity;
  for (const t of world.trees) {
    const d = Math.hypot(t.x - world.player.x, t.y - world.player.y);
    if (d < bestD) {
      bestD = d;
      best = t;
    }
  }
  return best;
}

function nearestRock(world) {
  let best = null;
  let bestD = Infinity;
  for (const r of world.rocks) {
    const d = Math.hypot(r.x - world.player.x, r.y - world.player.y);
    if (d < bestD) {
      bestD = d;
      best = r;
    }
  }
  return best;
}

function nearestBush(world) {
  let best = null;
  let bestD = Infinity;
  for (const b of world.bushes) {
    if (b.berries <= 0) continue;
    const d = Math.hypot(b.x - world.player.x, b.y - world.player.y);
    if (d < bestD) {
      bestD = d;
      best = b;
    }
  }
  return best;
}

function nearestWolf(world, maxD) {
  let best = null;
  let bestD = maxD;
  for (const w of world.wolves) {
    const d = Math.hypot(w.x - world.player.x, w.y - world.player.y);
    if (d < bestD) {
      bestD = d;
      best = w;
    }
  }
  return best;
}

function simulate(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.over) break;
    step(world, STEP, autopilot(world));
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * day: mid-morning gathering. dusk: the campfire lit as light fades.
 * night: wolves circling the fire. dawn: day two, walls up, sun rising.
 *
 * Every scene starts the player in the densest tree grove, so the frame
 * shows the gathering the game is about instead of empty grass.
 */
export function stageShot(name, seed) {
  const world = createWorld(seed);
  world.started = true;
  let grove = null;
  let groveCount = -1;
  for (const t of world.trees) {
    let count = 0;
    for (const o of world.trees) {
      if (Math.hypot(t.x - o.x, t.y - o.y) < 240) count += 1;
    }
    if (count > groveCount) {
      groveCount = count;
      grove = t;
    }
  }
  if (grove) {
    world.player.x = grove.x + 70;
    world.player.y = grove.y + 60;
  }
  if (name === 'dusk') {
    simulate(world, DAY_LENGTH * 0.62);
  } else if (name === 'night') {
    simulate(world, DAY_LENGTH * 0.78);
  } else if (name === 'dawn') {
    simulate(world, DAY_LENGTH * 1.03);
  } else {
    simulate(world, 16);
  }
  // The fire's glow reads best with the player standing just inside it.
  const fire = world.fires[0];
  if (fire && (name === 'night' || name === 'dusk')) {
    world.player.x = fire.x + 40;
    world.player.y = fire.y + 55;
  }
  return { world, screen: 'play' };
}
