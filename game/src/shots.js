// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by an autopilot, so the
// frame is what a short game really looks like and the same seed always gives the same frame.
//  - start: the title screen over a living farmyard (the farmer patrols behind it).
//  - play: a good run through the farmyard, eating corn, the farmer on the hunt.
//  - kitchen: the last stage, dodging the oven and the spinning knives.
//  - end: a hurried, careless run — it walks straight at the farmer and gets caught.
import { EVENT_OVER, EVENT_WIN, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN, STEP } from './config.js';
import { resetStage, resetWorld, slideAroundObstacles, stepWorld } from './world.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 6;
const KITCHEN_SECONDS = 16;
const END_LIMIT_SECONDS = 300;
const SAMPLE = 1 / 30;

/** Steer toward the exit, veering away from the farmer, the oven glow and floor knives.
 * `bold` runs at full speed and dashes from the farmer; a careless run walks slowly,
 * ignores the farmer and never detours for corn — it gets caught, as it should. Exported
 * so a logic test can drive the world with the same steering the screenshots use. */
export function autopilot(world, bold) {
  const t = world.turkey;
  const f = world.farmer;
  let dx = world.exit.x - t.x;
  let dy = (world.exit.y + world.exit.h / 2) - t.y;
  const d = Math.hypot(dx, dy) || 1;
  dx /= d;
  dy /= d;
  // Flee the farmer when he is close and hunting — or duck into the nearest hay bale:
  // inside hay he cannot see the turkey at all, so hide there until he gives up.
  const fd = Math.hypot(f.x - t.x, f.y - t.y);
  if (world.turkeyHidden) {
    // Slip out once he has wandered off — or, if he is lingering nearby, once the
    // turkey has waited long enough that staying hidden is stalling the run. Out of
    // the hay, run like any other moment: the steering below does that.
    if (!(fd > 220 || (world.hiddenTime > 6 && fd > 120))) {
      return { move: null, dash: false };
    }
  } else if (bold && (f.state === 'chase' || f.state === 'corner') && fd < 220 && world.exit.x - t.x > 400) {
    // Hide — but in a bale ahead of you, not the one behind: every hide should still
    // carry the turkey toward the exit, or the run stalls in one spot forever.
    // Hide only when he is close AND the exit is far: 200 px from freedom with a dash
    // ready, the turkey runs — it does not stop to hide.
    let hay = null;
    let hayScore = -Infinity;
    for (const o of world.obstacles) {
      if (o.kind !== 'hay') continue;
      const cx = o.x + o.w / 2;
      const cy = o.y + o.h / 2;
      const hd = Math.hypot(cx - t.x, cy - t.y);
      const score = (cx - t.x) - hd * 0.4;
      if (score > hayScore) {
        hay = o;
        hayScore = score;
      }
    }
    if (hay) {
      const hx = hay.x + hay.w / 2 - t.x;
      const hy = hay.y + hay.h / 2 - t.y;
      const hl = Math.hypot(hx, hy) || 1;
      const dash = fd < 220;
      return { move: { x: hx / hl, y: hy / hl }, dash };
    }
  }
  if (bold && fd < 220) {
    const w = (1 - fd / 220) * 1.6;
    dx += ((t.x - f.x) / (fd || 1)) * w;
    dy += ((t.y - f.y) / (fd || 1)) * w;
  }
  // Slide around solid walls, crates and the oven instead of pushing into them.
  const slid = slideAroundObstacles(world, t.x, t.y, dx, dy);
  dx = slid.x;
  dy = slid.y;
  // Keep out of the oven's glow and off the spinning knives.
  for (const o of world.obstacles) {
    if (o.kind === 'oven') {
      const cx = Math.max(o.x - 26, Math.min(t.x, o.x + o.w));
      const cy = Math.max(o.y - 14, Math.min(t.y, o.y + o.h + 14));
      const od = Math.hypot(t.x - cx, t.y - cy);
      if (od < 110) {
        dx += ((t.x - cx) / (od || 1)) * 1.2;
        dy += ((t.y - cy) / (od || 1)) * 1.2;
      }
    }
  }
  for (const fk of world.floorKnives) {
    const kd = Math.hypot(fk.x - t.x, fk.y - t.y);
    if (kd < 100) {
      dx += ((t.x - fk.x) / (kd || 1)) * 1.1;
      dy += ((t.y - fk.y) / (kd || 1)) * 1.1;
    }
  }
  // A nearby corn is worth a detour.
  let corn = null;
  let cornD = 130;
  for (const c of world.corns) {
    if (c.taken) continue;
    const cd = Math.hypot(c.x - t.x, c.y - t.y);
    if (cd < cornD) {
      corn = c;
      cornD = cd;
    }
  }
  if (bold && corn && fd > 120) {
    dx += ((corn.x - t.x) / cornD) * 0.7;
    dy += ((corn.y - t.y) / cornD) * 0.7;
  }
  const len = Math.hypot(dx, dy) || 1;
  const dash = bold && fd < 220 && (f.state === 'chase' || f.state === 'corner');
  return { move: { x: (dx / len) * (bold ? 1 : 0.55), y: (dy / len) * (bold ? 1 : 0.55) }, dash };
}

/** Run the world forward with the autopilot until the limit or the run ends. */
function simulate(world, seconds, bold) {
  for (let i = 0; i < seconds / SAMPLE; i += 1) {
    const { move, dash } = autopilot(world, bold);
    const events = stepWorld(world, SAMPLE, move, dash);
    if (events & EVENT_OVER) return true;
  }
  return false;
}

/**
 * After a run, the turkey may be sitting hidden in the hay while the farmer searches:
 * keep playing until it slips out again, so the shot shows the turkey in the open
 * rather than a bale with a banner over it. At most a few seconds; gives up if the
 * farmer never wanders off.
 */
function waitOutOfHay(world, maxSeconds) {
  for (let i = 0; i < maxSeconds / SAMPLE; i += 1) {
    if (!world.turkeyHidden) return;
    const { move, dash } = autopilot(world, true);
    if (stepWorld(world, SAMPLE, move, dash) & EVENT_OVER) return;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best
 * score to show. Names other than play/kitchen/end are the title scene.
 */
export function stageShot(name, world) {
  resetWorld(world);
  if (name !== 'play' && name !== 'kitchen' && name !== 'end' && name !== 'win') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) stepWorld(world, STEP, null, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'kitchen') {
    // The kitchen is the hardest stage: try a long run, then shorter ones, and keep the
    // first that is still alive — the shot must show a run in play, not a caught turkey.
    for (const seconds of [KITCHEN_SECONDS, 10, 6]) {
      resetWorld(world);
      resetStage(world, 2);
      world.lives = 2;
      world.score = 1840;
      simulate(world, seconds, true);
      if (!world.caught && !world.escaped) break;
    }
    waitOutOfHay(world, 10);
    return { screen: SCREEN_PLAY, best: 1840 };
  }
  if (name === 'win') {
    // A full escape, for verifying the win screen: the bold autopilot runs all three
    // stages. (Not one of the shipped screenshots; the end shot is the caught screen.)
    simulate(world, 600, true);
    return { screen: world.escaped ? SCREEN_WIN : SCREEN_PLAY, best: Math.round(world.score) };
  }
  if (name === 'end') {
    let caught = simulate(world, END_LIMIT_SECONDS, false);
    if (!caught) {
      // The careless run somehow slipped away: restage it with the farmer waiting
      // right on the turkey's path, so the shot shows the caught screen.
      resetWorld(world);
      world.farmer.x = 500;
      world.farmer.y = 360;
      world.farmer.waypoints = [{ x: 500, y: 360 }, { x: 300, y: 360 }];
      caught = simulate(world, END_LIMIT_SECONDS, false);
    }
    return { screen: caught ? SCREEN_OVER : SCREEN_PLAY, best: Math.round(world.score) };
  }
  simulate(world, PLAY_SECONDS, true);
  waitOutOfHay(world, 10);
  return { screen: SCREEN_PLAY, best: Math.round(world.score) };
}
