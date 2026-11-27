// The world: the turkey, the farmer, the pickups, the hazards and the rules that join them.
// A run crosses three stages (farmyard, barn, kitchen). In each one the turkey starts on
// the left and must reach the exit gate on the right, eating corn on the way, while the
// farmer hunts it and the stage's hazards — thrown knives, spinning floor knives, and in
// the kitchen a glowing oven — take a life on touch. Three lives; the third hit ends the
// run caught. Clearing the kitchen gate is the escape.
import {
  COMBO_MAX,
  COMBO_WINDOW,
  EVENT_HIT,
  EVENT_OVER,
  EVENT_PICKUP,
  EVENT_SPOTTED,
  EVENT_STAGE,
  EVENT_WIN,
  FARMER,
  PLAYER,
  SCORE,
  STAGES,
  VIEW,
} from './config.js';
import { createFarmer, patrolStep, updateFarmer } from './farmer.js';

function overlapsCircleRect(cx, cy, r, o) {
  const nx = Math.max(o.x, Math.min(cx, o.x + o.w));
  const ny = Math.max(o.y, Math.min(cy, o.y + o.h));
  return (cx - nx) * (cx - nx) + (cy - ny) * (cy - ny) < r * r;
}

function freeSpot(random, obstacles, minX, maxX) {
  for (let tries = 0; tries < 40; tries += 1) {
    const x = random.range(minX, maxX);
    const y = random.range(80, VIEW.height - 80);
    let ok = true;
    for (const o of obstacles) {
      if (x > o.x - 50 && x < o.x + o.w + 50 && y > o.y - 50 && y < o.y + o.h + 50) {
        ok = false;
        break;
      }
    }
    if (ok) return { x, y };
  }
  return { x: random.range(minX, maxX), y: random.range(80, VIEW.height - 80) };
}

export function createWorld(random) {
  const world = {
    random,
    stageIndex: 0,
    stage: STAGES[0],
    obstacles: [],
    exit: STAGES[0].exit,
    knifeRate: 1,
    turkey: null,
    farmer: null,
    corns: [],
    feathers: [],
    knives: [],
    floorKnives: [],
    particles: [],
    score: 0,
    lives: PLAYER.lives,
    combo: 0,
    comboLeft: 0,
    distance: 0,
    bestDistance: 0,
    time: 0,
    stageTime: 0,
    turkeyHidden: false,
    hiddenTime: 0,
    caught: false,
    escaped: false,
    flash: 0,
    shake: 0,
  };
  resetStage(world, 0);
  return world;
}

export function resetStage(world, index) {
  const stage = STAGES[index];
  world.stageIndex = index;
  world.stage = stage;
  world.obstacles = stage.obstacles.map((o) => ({ ...o }));
  world.exit = { ...stage.exit };
  world.knifeRate = stage.knifeRate;
  world.turkey = {
    x: 70,
    y: VIEW.height / 2,
    dir: 1,
    moving: false,
    dashLeft: 0,
    dashCooldown: 0,
    invulnerable: 0,
    gobbleAnim: 0,
  };
  const wps = [
    { x: 640, y: 140 },
    { x: 640, y: 580 },
    { x: 980, y: 360 },
    { x: 420, y: 360 },
  ];
  world.farmer = createFarmer(700, 160, wps, stage.farmerSpeed);
  world.corns = [];
  for (let i = 0; i < stage.corn; i += 1) {
    const p = freeSpot(world.random, world.obstacles, 200, 1160);
    world.corns.push({ x: p.x, y: p.y, taken: false, bob: world.random.range(0, 6) });
  }
  world.feathers = [];
  for (let i = 0; i < stage.feathers; i += 1) {
    const p = freeSpot(world.random, world.obstacles, 300, 1100);
    world.feathers.push({ x: p.x, y: p.y, taken: false });
  }
  world.knives = [];
  world.floorKnives = [];
  for (let i = 0; i < stage.knifeCount; i += 1) {
    const p = freeSpot(world.random, world.obstacles, 420, 1080);
    world.floorKnives.push({ x: p.x, y: p.y, angle: 0, spin: world.random.range(2, 4) });
  }
  world.particles = [];
  world.stageTime = 0;
  world.turkeyHidden = false;
}

/** Slide around solid walls, crates and the oven instead of pushing into them: a push
 * straight away from the wall alone stalls head-on against it, so add a sideways
 * slide toward the clearer side (above the obstacle's middle, or below it). Both the
 * screenshot autopilot and click-to-move steer with this, so neither walks into a
 * fence and stops. Returns the adjusted direction unnormalised, so a caller that adds
 * more steering (the autopilot) keeps the same weights it had before the slide. */
export function slideAroundObstacles(world, x, y, dx, dy) {
  for (const o of world.obstacles) {
    if (o.kind === 'hay') continue;
    const cx = Math.max(o.x, Math.min(x, o.x + o.w));
    const cy = Math.max(o.y, Math.min(y, o.y + o.h));
    const od = Math.hypot(x - cx, y - cy);
    if (od < 90) {
      const ax = (x - cx) / (od || 1);
      const ay = (y - cy) / (od || 1);
      let tx = -ay;
      let ty = ax;
      const centreY = o.y + o.h / 2;
      if ((ty > 0) !== (y > centreY)) {
        tx = -tx;
        ty = -ty;
      }
      const w = (1 - od / 90) * 1.4;
      dx += ax * w + tx * w;
      dy += ay * w + ty * w;
    }
  }
  return { x: dx, y: dy };
}

/** A full reset: score, lives and stage back to the start. */
export function resetWorld(world) {
  world.score = 0;
  world.lives = PLAYER.lives;
  world.combo = 0;
  world.comboLeft = 0;
  world.distance = 0;
  world.bestDistance = 0;
  world.time = 0;
  world.caught = false;
  world.escaped = false;
  world.flash = 0;
  world.shake = 0;
  resetStage(world, 0);
}

function burst(world, x, y, color, n) {
  for (let i = 0; i < n; i += 1) {
    const a = world.random.range(0, Math.PI * 2);
    const s = world.random.range(40, 160);
    world.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5, color });
  }
}

function hurtTurkey(world, source) {
  const t = world.turkey;
  if (t.invulnerable > 0 || world.caught) return 0;
  world.lives -= 1;
  t.invulnerable = PLAYER.invulnerableTime;
  world.combo = 0;
  world.comboLeft = 0;
  world.flash = 0.35;
  world.shake = 0.5;
  burst(world, t.x, t.y, '#fff3d6', 14);
  if (source) burst(world, source.x, source.y, '#c0392b', 8);
  if (world.lives <= 0) {
    world.caught = true;
    return EVENT_HIT | EVENT_OVER;
  }
  return EVENT_HIT;
}

/** The farmer throws a carving knife at the turkey's current spot. */
function throwKnife(world, fx, fy, tx, ty) {
  const dx = tx - fx;
  const dy = ty - fy;
  const d = Math.hypot(dx, dy) || 1;
  world.knives.push({
    x: fx,
    y: fy,
    vx: (dx / d) * FARMER.knifeSpeed,
    vy: (dy / d) * FARMER.knifeSpeed,
    angle: Math.atan2(dy, dx),
    life: 1.6,
  });
}

/** Slide a circle out of every solid obstacle it overlaps (walls, crates, oven). Hay is
 * soft: the turkey (and the farmer) can walk into it — that is where the turkey hides. */
function collideObstacles(world, body, radius) {
  for (const o of world.obstacles) {
    if (o.kind === 'hay') continue;
    const nx = Math.max(o.x, Math.min(body.x, o.x + o.w));
    const ny = Math.max(o.y, Math.min(body.y, o.y + o.h));
    const dx = body.x - nx;
    const dy = body.y - ny;
    const d2 = dx * dx + dy * dy;
    if (d2 < radius * radius) {
      if (d2 > 0.01) {
        const d = Math.sqrt(d2);
        body.x = nx + (dx / d) * radius;
        body.y = ny + (dy / d) * radius;
      } else {
        body.y = o.y - radius;
      }
    }
  }
}

function turkeyInHay(world) {
  const t = world.turkey;
  for (const o of world.obstacles) {
    if (o.kind !== 'hay') continue;
    if (t.x > o.x + 6 && t.x < o.x + o.w - 6 && t.y > o.y + 6 && t.y < o.y + o.h - 6) return true;
  }
  return false;
}

/**
 * Advance the world one fixed step. `move` is the turkey's wanted direction
 * ({x, y} unit vector, or null to stand still) and `dash` asks for a flap-dash.
 * `attract` is the title screen: the farmer patrols and nothing can hurt the turkey.
 * Returns event bits (see config.js).
 */
export function stepWorld(world, dt, move, dash, attract = false) {
  if (world.caught || world.escaped) return 0;
  if (attract) {
    world.time += dt;
    patrolStep(world.farmer, dt, world.obstacles, world.time);
    return 0;
  }
  world.time += dt;
  world.stageTime += dt;
  let events = 0;
  const t = world.turkey;

  // --- The turkey moves: dash burst, then a walk, then walls push it back out.
  if (dash && t.dashCooldown <= 0 && t.dashLeft <= 0) {
    t.dashLeft = PLAYER.dashTime;
    t.dashCooldown = PLAYER.dashCooldown;
  }
  if (t.dashCooldown > 0) t.dashCooldown -= dt;
  if (t.invulnerable > 0) t.invulnerable -= dt;
  if (t.gobbleAnim > 0) t.gobbleAnim -= dt;
  const speed = t.dashLeft > 0 ? PLAYER.dashSpeed : PLAYER.speed;
  if (t.dashLeft > 0) t.dashLeft -= dt;
  if (move) {
    t.x += move.x * speed * dt;
    t.y += move.y * speed * dt;
    t.moving = true;
    if (move.x !== 0) t.dir = move.x > 0 ? 1 : -1;
  } else {
    t.moving = false;
  }
  t.x = Math.max(PLAYER.radius, Math.min(VIEW.width - PLAYER.radius, t.x));
  t.y = Math.max(PLAYER.radius, Math.min(VIEW.height - PLAYER.radius, t.y));
  collideObstacles(world, t, PLAYER.radius);
  world.turkeyHidden = turkeyInHay(world);
  if (world.turkeyHidden) world.hiddenTime += dt;
  else world.hiddenTime = 0;

  // Distance is the furthest the turkey has got toward the exit, in metres.
  const prog = Math.max(0, t.x - 70) / 10;
  if (prog > world.bestDistance) {
    world.score += Math.round((prog - world.bestDistance) * SCORE.distancePerPx * 10) / 10;
    world.bestDistance = prog;
  }
  world.distance = world.bestDistance + world.stageIndex * 120;

  // --- Combo clock.
  if (world.comboLeft > 0) {
    world.comboLeft -= dt;
    if (world.comboLeft <= 0) world.combo = 0;
  }

  // --- Corn and feathers.
  for (const c of world.corns) {
    if (c.taken) continue;
    c.bob += dt * 3;
    if (Math.hypot(c.x - t.x, c.y - t.y) < PLAYER.radius + 16) {
      c.taken = true;
      world.combo = Math.min(world.combo + 1, COMBO_MAX);
      world.comboLeft = COMBO_WINDOW;
      world.score += SCORE.corn * world.combo;
      burst(world, c.x, c.y, '#ffd23e', 8);
      events |= EVENT_PICKUP;
    }
  }
  for (const f of world.feathers) {
    if (f.taken) continue;
    if (Math.hypot(f.x - t.x, f.y - t.y) < PLAYER.radius + 18) {
      f.taken = true;
      world.score += SCORE.feather;
      // A golden feather drops the farmer's trail: he forgets the turkey and wanders off.
      world.farmer.state = 'patrol';
      world.farmer.stamina = FARMER.staminaMax;
      burst(world, f.x, f.y, '#fff3d6', 12);
      events |= EVENT_PICKUP;
    }
  }

  // --- The farmer hunts.
  world.throwKnife = (fx, fy, tx, ty) => throwKnife(world, fx, fy, tx, ty);
  const farmerEvent = updateFarmer(world.farmer, dt, world, world.time);
  if (farmerEvent === 'spotted') {
    events |= EVENT_SPOTTED;
    world.flash = 0.18;
  }
  collideObstacles(world, world.farmer, FARMER.radius);
  // A turkey the farmer cannot see cannot be grabbed: he can stand next to the hay
  // all day, but he will not reach in for a bird he does not know is there.
  if (!world.turkeyHidden && Math.hypot(world.farmer.x - t.x, world.farmer.y - t.y) < FARMER.catchRadius + PLAYER.radius - 8) {
    events |= hurtTurkey(world, world.farmer);
  }

  // --- Thrown knives fly straight and vanish at a wall or after their life.
  for (const k of world.knives) {
    k.x += k.vx * dt;
    k.y += k.vy * dt;
    k.life -= dt;
    if (Math.hypot(k.x - t.x, k.y - t.y) < PLAYER.radius + 10) {
      k.life = 0;
      events |= hurtTurkey(world, k);
    }
    for (const o of world.obstacles) {
      if (k.x > o.x && k.x < o.x + o.w && k.y > o.y && k.y < o.y + o.h) k.life = 0;
    }
  }
  world.knives = world.knives.filter((k) => k.life > 0 && k.x > -20 && k.x < VIEW.width + 20 && k.y > -20 && k.y < VIEW.height + 20);

  // --- Spinning floor knives hurt on touch; the oven burns anyone standing in its glow.
  for (const fk of world.floorKnives) {
    fk.angle += fk.spin * dt;
    if (Math.hypot(fk.x - t.x, fk.y - t.y) < PLAYER.radius + 14) {
      events |= hurtTurkey(world, fk);
    }
  }
  for (const o of world.obstacles) {
    if (o.kind !== 'oven') continue;
    const glow = { x: o.x - 26, y: o.y - 14, w: o.w + 26, h: o.h + 28 };
    if (overlapsCircleRect(t.x, t.y, PLAYER.radius - 4, glow) && t.invulnerable <= 0) {
      events |= hurtTurkey(world, { x: o.x, y: o.y + o.h / 2 });
    }
  }

  // --- The exit gate.
  const ex = world.exit;
  if (t.x + PLAYER.radius > ex.x && t.y > ex.y && t.y < ex.y + ex.h) {
    if (world.stageIndex >= STAGES.length - 1) {
      world.escaped = true;
      world.score += SCORE.escaped;
      events |= EVENT_WIN;
    } else {
      world.score += SCORE.stageClear;
      resetStage(world, world.stageIndex + 1);
      events |= EVENT_STAGE;
    }
  }

  // --- Particles, flash, shake decay.
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  if (world.flash > 0) world.flash -= dt;
  if (world.shake > 0) world.shake -= dt;

  if (world.caught) events |= EVENT_OVER;
  return events;
}

/** One-line summary of the run for the end screens. */
export function runSummary(world) {
  const corn = world.corns.filter((c) => c.taken).length;
  return {
    score: Math.round(world.score),
    stage: world.stageIndex + 1,
    distance: Math.round(world.distance),
    time: world.time,
    corn,
  };
}
