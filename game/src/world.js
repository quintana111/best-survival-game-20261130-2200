// Emberwild world: generation, rules and the step function. Nothing here
// touches the DOM or the canvas; render.js draws whatever state this holds.
import {
  BERRY_FOOD,
  BUSH,
  CANVAS,
  COLORS,
  COSTS,
  DAY_LENGTH,
  FIRE,
  HUNGER_DRAIN,
  MEAT_FOOD,
  PHASES,
  PLAYER,
  REGEN_DELAY,
  REGEN_RATE,
  ROCK,
  SCORE,
  STARVE_DAMAGE,
  TREE,
  WALL,
  WOLF,
  WORLD,
} from './config.js';
import { makeRng } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

/** A fresh world for `seed`. The island, the pond and every tree are fixed. */
export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed,
    rng,
    time: 0, // seconds since the first dawn
    day: 1,
    player: {
      x: WORLD.width / 2,
      y: WORLD.height / 2,
      fx: 1,
      fy: 0,
      health: PLAYER.maxHealth,
      hunger: PLAYER.maxHunger,
      lastDamageAt: -99,
      swingAt: -99,
      moving: false,
    },
    inv: { wood: 0, stone: 0, berry: 0, meat: 0 },
    trees: [],
    rocks: [],
    bushes: [],
    pond: { x: WORLD.width * 0.78, y: WORLD.height * 0.24, rx: 150, ry: 95 },
    tufts: [],
    flowers: [],
    fires: [],
    walls: [],
    wolves: [],
    particles: [],
    floats: [],
    toasts: [],
    events: [],
    gathered: 0,
    kills: 0,
    score: 0,
    over: false,
    started: false,
    paused: false,
    wolvesSpawnedTonight: 0,
    spawnTimer: 0,
    wasNight: false,
  };

  const clearOf = (x, y, r) =>
    dist(x, y, world.player.x, world.player.y) > r + 90 &&
    dist(x, y, world.pond.x, world.pond.y) > r + 170;

  for (let i = 0; i < 15; i += 1) {
    let x = 0;
    let y = 0;
    let tries = 0;
    do {
      x = rng.range(60, WORLD.width - 60);
      y = rng.range(60, WORLD.height - 60);
      tries += 1;
    } while (!clearOf(x, y, 26) && tries < 40);
    world.trees.push({ x, y, r: 22, hp: TREE.hp, kind: rng.pick(['pine', 'pine', 'oak']), shake: 0 });
  }
  for (let i = 0; i < 8; i += 1) {
    let x = 0;
    let y = 0;
    let tries = 0;
    do {
      x = rng.range(60, WORLD.width - 60);
      y = rng.range(60, WORLD.height - 60);
      tries += 1;
    } while (!clearOf(x, y, 20) && tries < 40);
    world.rocks.push({ x, y, r: 17, hp: ROCK.hp });
  }
  for (let i = 0; i < 7; i += 1) {
    let x = 0;
    let y = 0;
    let tries = 0;
    do {
      x = rng.range(60, WORLD.width - 60);
      y = rng.range(60, WORLD.height - 60);
      tries += 1;
    } while (!clearOf(x, y, 16) && tries < 40);
    world.bushes.push({ x, y, r: 15, berries: BUSH.berries });
  }
  for (let i = 0; i < 90; i += 1) {
    world.tufts.push({
      x: rng.range(20, WORLD.width - 20),
      y: rng.range(20, WORLD.height - 20),
      kind: rng.pick(['grass', 'grass', 'flower']),
    });
  }
  for (let i = 0; i < 26; i += 1) {
    world.flowers.push({
      x: rng.range(30, WORLD.width - 30),
      y: rng.range(30, WORLD.height - 30),
      color: rng.pick(['#e8e36a', '#e87ab0', '#f2f2f2', '#ff9d5c']),
    });
  }
  return world;
}

/** Fraction of the day that has passed, 0 at dawn, 1 at the next dawn. */
export function dayFraction(world) {
  return (world.time % DAY_LENGTH) / DAY_LENGTH;
}

export function phaseOf(world) {
  const f = dayFraction(world);
  if (f < PHASES.dayEnd) return 'day';
  if (f < PHASES.duskEnd) return 'dusk';
  if (f < PHASES.nightEnd) return 'night';
  return 'dawn';
}

/** 0 in bright daylight, 1 in the dead of night. Drives the light overlay. */
export function darkness(world) {
  const f = dayFraction(world);
  if (f < PHASES.dayEnd) return 0;
  if (f < PHASES.duskEnd) return (f - PHASES.dayEnd) / (PHASES.duskEnd - PHASES.dayEnd) * 0.85;
  if (f < PHASES.nightEnd) return 0.85;
  return 0.85 * (1 - (f - PHASES.nightEnd) / (1 - PHASES.nightEnd));
}

export function isNight(world) {
  const p = phaseOf(world);
  return p === 'night' || p === 'dusk';
}

function addFloat(world, x, y, text, color) {
  // A little sideways jitter so repeated pickups do not print on one spot.
  world.floats.push({ x: x + world.rng.range(-14, 14), y, text, life: 1.1, color });
}

function burst(world, x, y, color, n, speed) {
  for (let i = 0; i < n; i += 1) {
    const a = world.rng.range(0, Math.PI * 2);
    const s = world.rng.range(speed * 0.3, speed);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - 20,
      life: world.rng.range(0.4, 0.9),
      maxLife: 0.9,
      color,
      size: world.rng.range(2, 5),
    });
  }
}

function toast(world, text) {
  world.toasts.push({ text, life: 3.2 });
  if (world.toasts.length > 3) world.toasts.shift();
}

function damagePlayer(world, amount, cause) {
  const p = world.player;
  p.health = Math.max(0, p.health - amount);
  p.lastDamageAt = world.time;
  world.events.push('hurt');
  addFloat(world, p.x, p.y - 26, `-${amount}`, '#ff5a4e');
  if (p.health <= 0 && !world.over) {
    world.over = true;
    world.events.push('die');
  }
}

function nearestInReach(world, kind) {
  const p = world.player;
  let best = null;
  let bestD = PLAYER.reach;
  const list = kind === 'tree' ? world.trees : kind === 'rock' ? world.rocks : world.bushes;
  for (const e of list) {
    if (kind === 'bush' && e.berries <= 0) continue;
    const d = dist(p.x, p.y, e.x, e.y) - e.r;
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  return best;
}

function swingAxe(world) {
  const p = world.player;
  if (world.time - p.swingAt < PLAYER.swingCooldown) return;
  p.swingAt = world.time;
  const tree = nearestInReach(world, 'tree');
  const rock = nearestInReach(world, 'rock');
  const bush = nearestInReach(world, 'bush');
  // Hit whichever gatherable is closest to the player.
  let target = null;
  let targetKind = '';
  let targetD = Infinity;
  for (const [e, kind] of [[tree, 'tree'], [rock, 'rock'], [bush, 'bush']]) {
    if (!e) continue;
    const d = dist(p.x, p.y, e.x, e.y) - e.r;
    if (d < targetD) {
      targetD = d;
      target = e;
      targetKind = kind;
    }
  }
  // No gatherable in reach: swing at a wolf close by instead.
  if (!target) {
    for (const w of world.wolves) {
      if (dist(p.x, p.y, w.x, w.y) < PLAYER.reach) {
        w.hp -= 1;
        world.events.push('chop');
        burst(world, w.x, w.y, '#c9c9d4', 8, 90);
        if (w.hp <= 0) killWolf(world, w);
        return;
      }
    }
    world.events.push('swing');
    return;
  }
  if (targetKind === 'tree') {
    target.hp -= 1;
    target.shake = 0.25;
    world.inv.wood += TREE.woodPerHit;
    world.gathered += 1;
    world.score += SCORE.perGather;
    world.events.push('chop');
    burst(world, target.x, target.y - 10, '#8a6b46', 7, 70);
    addFloat(world, target.x, target.y - 34, '+1 Wood', '#ffd23e');
    if (target.hp <= 0) {
      world.inv.wood += TREE.fallBonus;
      world.gathered += TREE.fallBonus;
      world.score += SCORE.perGather * TREE.fallBonus;
      burst(world, target.x, target.y, '#4c8a3a', 16, 120);
      addFloat(world, target.x, target.y - 48, `Tree down! +${TREE.fallBonus} Wood`, '#ffd23e');
      world.trees.splice(world.trees.indexOf(target), 1);
    }
  } else if (targetKind === 'rock') {
    target.hp -= 1;
    world.inv.stone += ROCK.stonePerHit;
    world.gathered += 1;
    world.score += SCORE.perGather;
    world.events.push('chop');
    burst(world, target.x, target.y - 8, '#b9b9c0', 7, 70);
    addFloat(world, target.x, target.y - 30, '+1 Stone', '#d8d8de');
    if (target.hp <= 0) {
      burst(world, target.x, target.y, '#8d8d94', 14, 110);
      world.rocks.splice(world.rocks.indexOf(target), 1);
    }
  } else {
    target.berries -= 1;
    world.inv.berry += 1;
    world.gathered += 1;
    world.score += SCORE.perGather;
    world.events.push('pickup');
    burst(world, target.x, target.y - 6, '#c93a4e', 6, 50);
    addFloat(world, target.x, target.y - 28, '+1 Berry', '#ff7d92');
  }
}

function killWolf(world, wolf) {
  const meat = world.rng.int(1, 2);
  world.inv.meat += meat;
  world.kills += 1;
  world.score += SCORE.perKill;
  world.events.push('kill');
  burst(world, wolf.x, wolf.y, '#7d7d88', 18, 130);
  addFloat(world, wolf.x, wolf.y - 24, `Wolf down! +${meat} Meat`, '#ffb08a');
  world.wolves.splice(world.wolves.indexOf(wolf), 1);
}

function craftFire(world) {
  const p = world.player;
  const c = COSTS.campfire;
  if (world.inv.wood < c.wood || world.inv.stone < c.stone) {
    toast(world, `Campfire needs ${c.wood} wood + ${c.stone} stone`);
    return;
  }
  world.inv.wood -= c.wood;
  world.inv.stone -= c.stone;
  const fx = p.x + p.fx * 46;
  const fy = p.y + p.fy * 46;
  world.fires.push({ x: clamp(fx, 40, WORLD.width - 40), y: clamp(fy, 40, WORLD.height - 40) });
  world.events.push('craft');
  burst(world, fx, fy, '#ff8c1a', 14, 90);
  toast(world, 'Campfire built — its light keeps wolves away');
}

function craftWall(world) {
  const p = world.player;
  const c = COSTS.wall;
  if (world.inv.wood < c.wood) {
    toast(world, `Spike wall needs ${c.wood} wood`);
    return;
  }
  world.inv.wood -= c.wood;
  const angle = Math.atan2(p.fy, p.fx);
  world.walls.push({
    x: clamp(p.x + p.fx * 52, 40, WORLD.width - 40),
    y: clamp(p.y + p.fy * 52, 40, WORLD.height - 40),
    angle,
    hp: WALL.hp,
  });
  world.events.push('craft');
  burst(world, p.x + p.fx * 52, p.y + p.fy * 52, '#c9a06a', 10, 70);
  toast(world, 'Spike wall raised — wolves cannot pass it');
}

function eatBerry(world) {
  const p = world.player;
  if (world.inv.berry > 0) {
    world.inv.berry -= 1;
    p.hunger = Math.min(PLAYER.maxHunger, p.hunger + BERRY_FOOD);
    world.events.push('eat');
    addFloat(world, p.x, p.y - 26, `+${BERRY_FOOD} Hunger`, '#ff9d5c');
    return;
  }
  if (world.inv.meat > 0) {
    world.inv.meat -= 1;
    p.hunger = Math.min(PLAYER.maxHunger, p.hunger + MEAT_FOOD);
    world.events.push('eat');
    addFloat(world, p.x, p.y - 26, `+${MEAT_FOOD} Hunger`, '#ffb08a');
    return;
  }
  toast(world, 'Nothing to eat — pick berries or hunt wolves');
}

function spawnWolf(world) {
  const p = world.player;
  // Spawn at a world edge, far from the player.
  let x = 0;
  let y = 0;
  for (let tries = 0; tries < 12; tries += 1) {
    const edge = world.rng.int(0, 3);
    if (edge === 0) { x = world.rng.range(40, WORLD.width - 40); y = 40; }
    if (edge === 1) { x = world.rng.range(40, WORLD.width - 40); y = WORLD.height - 40; }
    if (edge === 2) { x = 40; y = world.rng.range(40, WORLD.height - 40); }
    if (edge === 3) { x = WORLD.width - 40; y = world.rng.range(40, WORLD.height - 40); }
    if (dist(x, y, p.x, p.y) > 420) break;
  }
  world.wolves.push({ x, y, hp: WOLF.hp, biteAt: -99, wx: 0, wy: 0 });
  world.wolvesSpawnedTonight += 1;
  toast(world, 'A wolf stalks out of the dark…');
  world.events.push('wolf');
}

function updateWolves(world, dt) {
  const p = world.player;
  for (const w of [...world.wolves]) {
    // A wolf will not step into campfire light: it circles the glow instead.
    let tx = p.x;
    let ty = p.y;
    for (const f of world.fires) {
      const dFire = dist(w.x, w.y, f.x, f.y);
      if (dFire < FIRE.wolfKeepOut) {
        const a = Math.atan2(w.y - f.y, w.x - f.x);
        tx = f.x + Math.cos(a + 0.6) * (FIRE.wolfKeepOut + 12);
        ty = f.y + Math.sin(a + 0.6) * (FIRE.wolfKeepOut + 12);
        break;
      }
    }
    const d = dist(w.x, w.y, tx, ty);
    if (d > 4) {
      const step = Math.min(d, WOLF.speed * dt);
      w.x += ((tx - w.x) / d) * step;
      w.y += ((ty - w.y) / d) * step;
    }
    // Walls block wolves: stop at the wall and gnaw it down.
    for (const wall of [...world.walls]) {
      const dx = w.x - wall.x;
      const dy = w.y - wall.y;
      const along = dx * Math.cos(wall.angle) + dy * Math.sin(wall.angle);
      const across = -dx * Math.sin(wall.angle) + dy * Math.cos(wall.angle);
      if (Math.abs(along) < WALL.width / 2 + WOLF.radius && Math.abs(across) < WALL.thickness / 2 + WOLF.radius) {
        const push = (WALL.thickness / 2 + WOLF.radius - Math.abs(across)) * Math.sign(across || 1);
        w.x += -Math.sin(wall.angle) * push;
        w.y += Math.cos(wall.angle) * push;
        if (world.time - w.biteAt > 1) {
          w.biteAt = world.time;
          wall.hp -= 2;
          burst(world, wall.x, wall.y, '#c9a06a', 4, 50);
          if (wall.hp <= 0) {
            burst(world, wall.x, wall.y, '#8a6b46', 16, 110);
            world.walls.splice(world.walls.indexOf(wall), 1);
            toast(world, 'A wolf tore through your spike wall!');
          }
        }
      }
    }
    // Bite the player when close and the cooldown has passed.
    if (dist(w.x, w.y, p.x, p.y) < WOLF.attackRange && world.time - w.biteAt > WOLF.biteCooldown) {
      w.biteAt = world.time;
      damagePlayer(world, WOLF.bite, 'wolf');
    }
    w.x = clamp(w.x, 20, WORLD.width - 20);
    w.y = clamp(w.y, 20, WORLD.height - 20);
  }
}

function collideCircle(world, x, y, r) {
  // Pond and rocks and trees push the player out; walls are thin segments.
  const pond = world.pond;
  const pe = ((x - pond.x) / (pond.rx + r)) ** 2 + ((y - pond.y) / (pond.ry + r)) ** 2;
  if (pe < 1) {
    const a = Math.atan2(y - pond.y, x - pond.x);
    x = pond.x + Math.cos(a) * (pond.rx + r);
    y = pond.y + Math.sin(a) * (pond.ry + r);
  }
  for (const t of world.trees) {
    const d = dist(x, y, t.x, t.y);
    if (d < r + t.r * 0.55 && d > 0.01) {
      x = t.x + ((x - t.x) / d) * (r + t.r * 0.55);
      y = t.y + ((y - t.y) / d) * (r + t.r * 0.55);
    }
  }
  for (const rock of world.rocks) {
    const d = dist(x, y, rock.x, rock.y);
    if (d < r + rock.r * 0.7 && d > 0.01) {
      x = rock.x + ((x - rock.x) / d) * (r + rock.r * 0.7);
      y = rock.y + ((y - rock.y) / d) * (r + rock.r * 0.7);
    }
  }
  return { x, y };
}

/**
 * Advance the world by `dt` seconds. `input` is { mx, my, use, eat,
 * craftFire, craftWall } with mx/my in [-1, 1]; edge flags are consumed here.
 * Returns nothing; sound cues land in world.events for the caller to play.
 */
export function step(world, dt, input) {
  if (world.over || world.paused || !world.started) return;
  world.events.length = 0;
  const p = world.player;
  const prevTime = world.time;
  world.time += dt;

  // Day rollover: a survived night is worth points and a toast.
  if (Math.floor(world.time / DAY_LENGTH) > Math.floor(prevTime / DAY_LENGTH)) {
    world.day += 1;
    world.score += SCORE.perDay;
    world.wolvesSpawnedTonight = 0;
    toast(world, `Day ${world.day} — you survived the night (+${SCORE.perDay})`);
    world.events.push('dawn');
  }

  // Movement, facing the mouse (or the move direction when idle).
  const len = Math.hypot(input.mx, input.my);
  p.moving = len > 0.05;
  if (p.moving) {
    const nx = p.x + (input.mx / Math.max(1, len)) * PLAYER.speed * dt;
    const ny = p.y + (input.my / Math.max(1, len)) * PLAYER.speed * dt;
    const hit = collideCircle(world, clamp(nx, 24, WORLD.width - 24), clamp(ny, 24, WORLD.height - 24), PLAYER.radius);
    p.x = hit.x;
    p.y = hit.y;
    p.fx = input.mx / len;
    p.fy = input.my / len;
  }
  if (input.aimX !== undefined && input.aimY !== undefined) {
    const ad = Math.hypot(input.aimX - p.x, input.aimY - p.y);
    if (ad > 4) {
      p.fx = (input.aimX - p.x) / ad;
      p.fy = (input.aimY - p.y) / ad;
    }
  }
  if (input.use) swingAxe(world);
  if (input.eat) eatBerry(world);
  if (input.craftFire) craftFire(world);
  if (input.craftWall) craftWall(world);

  // Hunger drains; starving hurts; a full belly slowly mends wounds.
  p.hunger = Math.max(0, p.hunger - HUNGER_DRAIN * dt);
  if (p.hunger <= 0) damagePlayer(world, STARVE_DAMAGE * dt, 'starve');
  else if (p.hunger > 60 && world.time - p.lastDamageAt > REGEN_DELAY && p.health < PLAYER.maxHealth) {
    p.health = Math.min(PLAYER.maxHealth, p.health + REGEN_RATE * dt);
  }

  // Wolves arrive after dusk: a few per night, more as the days pass.
  const night = isNight(world);
  if (night && !world.wasNight) {
    world.spawnTimer = 0.5;
    world.wolvesSpawnedTonight = 0;
  }
  world.wasNight = night;
  if (night) {
    const want = Math.min(WOLF.maxAlive, WOLF.spawnPerNight + Math.floor((world.day - 1) / 2));
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0 && world.wolvesSpawnedTonight < want && world.wolves.length < WOLF.maxAlive) {
      spawnWolf(world);
      world.spawnTimer = world.rng.range(8, 14);
    }
  }
  updateWolves(world, dt);

  // Tree shake decay, particles, floating texts and toasts age out.
  for (const t of world.trees) t.shake = Math.max(0, t.shake - dt);
  for (const pt of world.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 60 * dt;
    pt.life -= dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);
  for (const f of world.floats) {
    f.y -= 26 * dt;
    f.life -= dt;
  }
  world.floats = world.floats.filter((f) => f.life > 0);
  for (const t of world.toasts) t.life -= dt;
  world.toasts = world.toasts.filter((t) => t.life > 0);
}

/** Where the camera sits so the player stays in frame. */
export function cameraFor(world) {
  const p = world.player;
  return {
    x: clamp(p.x - CANVAS.width / 2, 0, WORLD.width - CANVAS.width),
    y: clamp(p.y - CANVAS.height / 2, 0, WORLD.height - CANVAS.height),
  };
}
