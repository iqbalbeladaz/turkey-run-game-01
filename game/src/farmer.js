// The farmer: a little state machine that patrols, chases, searches and corners.
//  - PATROL: walks between waypoints, slow, looking around.
//  - CHASE: the turkey is in sight (close, in the open, not hidden in hay) — he runs at
//    the turkey, faster than the turkey walks, but his stamina drains and he must stop
//    and catch his breath, which is what makes a narrow escape fair.
//  - SEARCH: he lost the turkey — he hurries to the last place he saw it and looks around.
//  - CORNER: the turkey is backed against the right wall with the farmer between it and
//    the exit — he smells dinner and runs faster, with a warning shout.
// He also throws his carving knife when the turkey is ahead of him and in range.
import { FARMER } from './config.js';

export const FARMER_PATROL = 'patrol';
export const FARMER_CHASE = 'chase';
export const FARMER_SEARCH = 'search';
export const FARMER_CORNER = 'corner';
export const FARMER_BREATH = 'breath';

export function createFarmer(x, y, waypoints, speedScale) {
  return {
    x,
    y,
    dir: 1,
    state: FARMER_PATROL,
    waypoint: 0,
    waypoints,
    speedScale,
    stamina: FARMER.staminaMax,
    breathLeft: 0,
    searchLeft: 0,
    lastSeen: { x, y },
    knifeTimer: 2,
    throwAnim: 0,
    spottedAt: -99,
    detour: null,
    detourSetAt: 0,
  };
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function isSolid(o) {
  return o.kind !== 'hay';
}

function circleHitsRect(x, y, r, o) {
  const nx = Math.max(o.x, Math.min(x, o.x + o.w));
  const ny = Math.max(o.y, Math.min(y, o.y + o.h));
  return (x - nx) * (x - nx) + (y - ny) * (y - ny) < r * r;
}

/**
 * Where the farmer should walk to get toward (tx, ty): straight there, unless a wall,
 * crate or oven stands in the way 70 px ahead — then around the nearer of its two
 * ahead corners, so he slides around fences instead of pushing into them forever.
 * (A farmer who walks straight at a fence and never gets past it is a stuck farmer,
 * and a stuck farmer is a broken game.) The detour latches: once he is going around
 * a corner he keeps going until he gets there, instead of flip-flopping between the
 * direct path and the detour every step and bobbing in place.
 */
function steerDirection(f, tx, ty, obstacles, now) {
  if (f.detour) {
    const dd = Math.hypot(f.detour.x - f.x, f.detour.y - f.y);
    if (dd < 30 || now - f.detourSetAt > 3) f.detour = null;
    else {
      const bx = f.detour.x - f.x;
      const by = f.detour.y - f.y;
      const bd = Math.hypot(bx, by) || 1;
      return { x: bx / bd, y: by / bd };
    }
  }
  const dx = tx - f.x;
  const dy = ty - f.y;
  const d = Math.hypot(dx, dy) || 1;
  const dirX = dx / d;
  const dirY = dy / d;
  const px = f.x + dirX * 70;
  const py = f.y + dirY * 70;
  let blocker = null;
  for (const o of obstacles) {
    if (isSolid(o) && circleHitsRect(px, py, FARMER.radius, o)) {
      blocker = o;
      break;
    }
  }
  if (!blocker) return { x: dirX, y: dirY };
  // Around the nearer of the obstacle's far corners: only a corner past the obstacle's
  // middle, along the way the farmer is travelling, counts — the near corner behind
  // him is where he already is, and steering for it stalls him in place forever.
  const centreX = blocker.x + blocker.w / 2;
  const centreY = blocker.y + blocker.h / 2;
  const centreAlong = (centreX - f.x) * dirX + (centreY - f.y) * dirY;
  let best = null;
  let bestScore = Infinity;
  const corners = [
    [blocker.x, blocker.y],
    [blocker.x + blocker.w, blocker.y],
    [blocker.x, blocker.y + blocker.h],
    [blocker.x + blocker.w, blocker.y + blocker.h],
  ];
  for (const [cx, cy] of corners) {
    const along = (cx - f.x) * dirX + (cy - f.y) * dirY;
    if (along <= centreAlong) continue;
    const ox = cx + (cx < centreX ? -1 : 1) * (FARMER.radius + 10);
    const oy = cy + (cy < centreY ? -1 : 1) * (FARMER.radius + 10);
    const score = Math.hypot(ox - f.x, oy - f.y) + Math.hypot(tx - ox, ty - oy);
    if (score < bestScore) {
      bestScore = score;
      best = { x: ox, y: oy };
    }
  }
  if (!best) return { x: dirX, y: dirY };
  f.detour = best;
  f.detourSetAt = now;
  const bx = best.x - f.x;
  const by = best.y - f.y;
  const bd = Math.hypot(bx, by) || 1;
  return { x: bx / bd, y: by / bd };
}

function moveToward(f, tx, ty, speed, dt, obstacles, now) {
  const dx = tx - f.x;
  const dy = ty - f.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) return;
  const dir = obstacles ? steerDirection(f, tx, ty, obstacles, now ?? 0) : { x: dx / d, y: dy / d };
  f.x += dir.x * speed * dt;
  f.y += dir.y * speed * dt;
  f.dir = dir.x >= 0 ? 1 : -1;
}

/** One patrol step with no hunting: the title screen's ambient farmer. */
export function patrolStep(farmer, dt, obstacles, now) {
  const wp = farmer.waypoints[farmer.waypoint];
  moveToward(farmer, wp.x, wp.y, FARMER.patrolSpeed * farmer.speedScale, dt, obstacles, now ?? 0);
  if (dist(farmer.x, farmer.y, wp.x, wp.y) < 12) {
    farmer.waypoint = (farmer.waypoint + 1) % farmer.waypoints.length;
  }
}

/**
 * Can the farmer see the turkey from where he stands? Hidden in hay: never. Otherwise
 * in range, and no fence, crate or oven wall crossing the line between them.
 */
export function farmerSees(farmer, turkey, obstacles, hidden) {
  if (hidden) return false;
  const d = dist(farmer.x, farmer.y, turkey.x, turkey.y);
  if (d > FARMER.sightRange) return false;
  for (let i = 0; i < obstacles.length; i += 1) {
    const o = obstacles[i];
    if (o.kind === 'hay') continue;
    // Sample the sight line: a solid obstacle on it blocks the view.
    const steps = Math.ceil(d / 12);
    for (let s = 1; s < steps; s += 1) {
      const px = farmer.x + ((turkey.x - farmer.x) * s) / steps;
      const py = farmer.y + ((turkey.y - farmer.y) * s) / steps;
      if (px > o.x && px < o.x + o.w && py > o.y && py < o.y + o.h) return false;
    }
  }
  return true;
}

/**
 * One farmer step. `world` gives the turkey, the obstacles, the exit and a way to spawn a
 * thrown knife. Returns 'spotted' the moment the chase (or corner) begins.
 */
export function updateFarmer(farmer, dt, world, now) {
  const { turkey } = world;
  const hidden = world.turkeyHidden;
  const sees = farmerSees(farmer, turkey, world.obstacles, hidden);
  let spotted = false;

  if (sees) {
    farmer.lastSeen = { x: turkey.x, y: turkey.y };
    if (farmer.state === FARMER_PATROL || farmer.state === FARMER_SEARCH) {
      spotted = true;
      farmer.spottedAt = now;
    }
    // Cornered: the turkey is pinned near the right wall, farmer between it and the exit.
    const pinned = turkey.x > world.exit.x - 260 && farmer.x < turkey.x;
    farmer.state = pinned ? FARMER_CORNER : FARMER_CHASE;
  } else if (farmer.state === FARMER_CHASE || farmer.state === FARMER_CORNER) {
    farmer.state = FARMER_SEARCH;
    farmer.searchLeft = 4;
  }

  const chaseSpeed = FARMER.chaseSpeed * farmer.speedScale;
  const patrolSpeed = FARMER.patrolSpeed * farmer.speedScale;

  if (farmer.state === FARMER_PATROL) {
    const wp = farmer.waypoints[farmer.waypoint];
    moveToward(farmer, wp.x, wp.y, patrolSpeed, dt, world.obstacles, now);
    if (dist(farmer.x, farmer.y, wp.x, wp.y) < 12) {
      farmer.waypoint = (farmer.waypoint + 1) % farmer.waypoints.length;
    }
  } else if (farmer.state === FARMER_CHASE || farmer.state === FARMER_CORNER) {
    const speed = farmer.state === FARMER_CORNER ? chaseSpeed * 1.12 : chaseSpeed;
    moveToward(farmer, turkey.x, turkey.y, speed, dt, world.obstacles, now);
    farmer.stamina -= FARMER.staminaDrain * dt;
    if (farmer.stamina <= 0) {
      farmer.state = FARMER_BREATH;
      farmer.breathLeft = FARMER.breathTime;
      farmer.stamina = FARMER.staminaMax;
    }
    // He throws his carving knife when the turkey is ahead and in range.
    farmer.knifeTimer -= dt;
    if (farmer.knifeTimer <= 0 && dist(farmer.x, farmer.y, turkey.x, turkey.y) < 380) {
      world.throwKnife(farmer.x, farmer.y, turkey.x, turkey.y);
      farmer.knifeTimer = FARMER.knifeCooldown / world.knifeRate;
      farmer.throwAnim = 0.35;
    }
  } else if (farmer.state === FARMER_SEARCH) {
    moveToward(farmer, farmer.lastSeen.x, farmer.lastSeen.y, FARMER.searchSpeed * farmer.speedScale, dt, world.obstacles, now);
    farmer.searchLeft -= dt;
    if (farmer.searchLeft <= 0 || dist(farmer.x, farmer.y, farmer.lastSeen.x, farmer.lastSeen.y) < 14) {
      farmer.state = FARMER_PATROL;
    }
  } else if (farmer.state === FARMER_BREATH) {
    farmer.breathLeft -= dt;
    if (farmer.breathLeft <= 0) farmer.state = FARMER_PATROL;
  }

  if (farmer.throwAnim > 0) farmer.throwAnim -= dt;

  // Keep him inside the yard.
  farmer.x = Math.max(30, Math.min(1250, farmer.x));
  farmer.y = Math.max(30, Math.min(690, farmer.y));
  return spotted ? 'spotted' : null;
}

/** How alarmed the farmer looks right now, 0 (calm) to 1 (on the hunt), for the HUD. */
export function farmerAlert(farmer) {
  if (farmer.state === FARMER_CHASE || farmer.state === FARMER_CORNER) return 1;
  if (farmer.state === FARMER_SEARCH) return 0.6;
  if (farmer.state === FARMER_BREATH) return 0.35;
  return 0.1;
}
