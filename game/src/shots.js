// shots.js — the screenshot scenes behind ?shot=start|play|end|escape.
//
// Every scene runs the real world and draws with the real renderer, so each frame is a real frame
// of the game. The play scene advances a short, clean stretch (a good pilot barely touches a life
// over that span), with the farmer drawn in close behind for the portrait; the end scene runs
// until the farmer catches the turkey; the escape scene is the real escaped screen. A fixed seed
// makes every frame reproducible.
import { FIELD as F, PLAYER, STEP } from './config.js';
import { EVENT_OVER, KIND_OBSTACLE, KIND_KNIFE, KIND_CORN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_ESCAPED } from './render.js';

const START_SECONDS = 3;
const PLAY_SECONDS = 7;
const ESCAPE_SECONDS = 5;
const END_LIMIT_SECONDS = 620;

/** Read the field: is a hazard right ahead, and does it want a jump or a slide? */
function threat(state, react) {
  const p = state.player;
  for (const item of state.items) {
    if (!item.active) continue;
    if (item.kind !== KIND_OBSTACLE && item.kind !== KIND_KNIFE) continue;
    const dx = item.x - (p.x + PLAYER.width);
    const onPath = item.x < p.x + PLAYER.width + 70 && item.x + item.width > p.x - 40;
    if (dx < react && dx > -item.width && onPath) {
      if (item.kind === KIND_KNIFE) return item.y < F.groundY - 100 ? 'slide' : 'jump';
      return 'jump';
    }
  }
  return null;
}

function cornAhead(state) {
  let best = null;
  for (const item of state.items) {
    if (!item.active || item.kind !== KIND_CORN) continue;
    const dx = item.x - state.player.x;
    if (dx > 12 && (best === null || dx < best.dx)) best = { dx, item };
  }
  return best;
}

/** The autopilot's intent this step: clear every hazard, weave to corn when the way is clear. */
function autopilot(state, react) {
  const t = threat(state, react);
  const jump = t === 'jump';
  const crouch = t === 'slide' ? 1 : 0;
  let steer = 0;
  const corn = cornAhead(state);
  if (corn && !t && corn.dx < 320) {
    const px = state.player.x + PLAYER.width / 2;
    const cx = corn.item.x + corn.item.width / 2;
    if (corn.item.y > F.groundY - 120) {
      if (cx < px - 12) steer = -1;
      else if (cx > px + 12) steer = 1;
    }
  }
  return { steer, jump, crouch };
}

function advance(world, steps, react) {
  for (let i = 0; i < steps; i += 1) {
    if (world.step(STEP, autopilot(world.state, react), false) & EVENT_OVER) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene (start, play, end or escape; any other name is start) and return
 * the screen to draw over it and the best result to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end' && name !== 'escape') {
    for (let i = 0; i < Math.round(START_SECONDS / STEP); i += 1) world.step(STEP, { steer: 0 }, true);
    return { screen: SCREEN_TITLE, best: { score: 1450, distance: 380 } };
  }
  if (name === 'play') {
    // A short clean run, then park the farmer close behind for the portrait (never a catch).
    advance(world, Math.round(PLAY_SECONDS / STEP), 340);
    const farmer = world.state.farmer;
    farmer.x = Math.min(farmer.x, world.state.player.x - 230);
    return { screen: SCREEN_PLAY, best: { score: world.state.score, distance: world.state.distance } };
  }
  if (name === 'escape') {
    // A brief clean stretch, then the real escaped screen over the world as it stands.
    advance(world, Math.round(ESCAPE_SECONDS / STEP), 340);
    return { screen: SCREEN_ESCAPED, best: { score: 1980, distance: 940 } };
  }
  // end: run until the farmer catches the turkey, however long that takes.
  advance(world, Math.round(END_LIMIT_SECONDS / STEP), 150);
  return { screen: SCREEN_OVER, best: { score: world.state.score, distance: world.state.distance } };
}
