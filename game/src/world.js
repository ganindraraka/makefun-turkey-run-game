// world.js — Turkey Run's rules and state, with no drawing and no browser in it: the running
// turkey, the chasing farmer, the obstacles and thrown knives, the corn and water, distance,
// score, lives and stages. step() advances one fixed step and returns what happened as bit
// flags, so the caller reacts without the world knowing about screens or sound.
//
// The world scrolls right: the turkey holds its own screen x and the ground moves under it, so
// distance is the scroll total. Nothing here allocates after createWorld returns.
import {
  FIELD, PLAYER, FARMER, OBSTACLE, KNIFE, PICKUP, PUFF, LIVES, EXTRA_LIFE_SCORES,
  STAGES, RUN_SPEED_MAX, METRES_PER_PIXEL, STEP,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_OVER = 4;
export const EVENT_WATER = 8;
export const EVENT_JUMP = 16;
export const EVENT_LAND = 32;
export const EVENT_STAGE = 64;
export const EVENT_ESCAPE = 128;

export const KIND_OBSTACLE = 0;
export const KIND_KNIFE = 1;
export const KIND_CORN = 2;
export const KIND_WATER = 3;

const POOL_SIZE = 72;

function overlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export function createWorld(random) {
  const player = {
    x: PLAYER.x, y: FIELD.groundY - PLAYER.height, vy: 0,
    height: PLAYER.height, crouch: 0, onGround: true, jumps: 0, invulnerable: 0, runTime: 0,
  };
  const farmer = { x: PLAYER.x - FARMER.startGap, stumble: 0, catch: 0 };
  const items = [];
  for (let i = 0; i < POOL_SIZE; i += 1) {
    items.push({ active: false, kind: KIND_OBSTACLE, prop: 'fence', x: 0, y: 0, width: 0, height: 0, speed: 0, scored: false, spin: 0 });
  }
  const puffs = [];
  for (let i = 0; i < PUFF.max; i += 1) puffs.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0 });

  const state = {
    player, farmer, items, puffs,
    distance: 0, score: 0, lives: LIVES, stage: 0, scroll: 0,
    runSpeed: PLAYER.runSpeed, elapsed: 0,
    obstacleTimer: 0, knifeTimer: 0, cornTimer: 0, waterTimer: 0,
    extraLifeFlags: EXTRA_LIFE_SCORES.map(() => false),
    caught: false, escaped: false, featherTimer: 0,
  };

  function reset() {
    player.y = FIELD.groundY - PLAYER.height;
    player.vy = 0;
    player.height = PLAYER.height;
    player.crouch = 0;
    player.onGround = true;
    player.jumps = 0;
    player.invulnerable = 0;
    player.runTime = 0;
    farmer.x = PLAYER.x - FARMER.startGap;
    farmer.stumble = 0;
    farmer.catch = 0;
    for (const item of items) item.active = false;
    for (const puff of puffs) puff.active = false;
    state.distance = 0;
    state.score = 0;
    state.lives = LIVES;
    state.stage = 0;
    state.scroll = 0;
    state.runSpeed = PLAYER.runSpeed;
    state.elapsed = 0;
    state.obstacleTimer = OBSTACLE.minGap;
    state.knifeTimer = KNIFE.interval;
    state.cornTimer = PICKUP.corn.interval;
    state.waterTimer = PICKUP.water.interval;
    state.extraLifeFlags = EXTRA_LIFE_SCORES.map(() => false);
    state.caught = false;
    state.escaped = false;
    state.featherTimer = 0;
  }

  function freeItem() {
    for (let i = 0; i < items.length; i += 1) if (!items[i].active) return items[i];
    return null;
  }

  function spawnPuff(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      const puff = puffs.find((p) => !p.active);
      if (!puff) return;
      puff.active = true;
      puff.x = x;
      puff.y = y;
      puff.vx = random() * 160 - 80;
      puff.vy = -random() * 200 - 40;
      puff.life = PUFF.life;
    }
  }

  function spawnObstacle() {
    const item = freeItem();
    if (item === null) return;
    const stage = STAGES[Math.min(state.stage, STAGES.length - 1)];
    const prop = stage.props[Math.floor(random() * stage.props.length)];
    const dims = OBSTACLE[prop];
    item.active = true;
    item.kind = KIND_OBSTACLE;
    item.prop = prop;
    item.width = dims.width;
    item.height = dims.height;
    item.x = FIELD.width + item.width;
    item.y = FIELD.groundY - item.height;
    item.scored = false;
    item.spin = 0;
  }

  function spawnKnife() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_KNIFE;
    item.width = KNIFE.width;
    item.height = KNIFE.height;
    item.x = FIELD.width + KNIFE.margin;
    const high = random() < 0.5;
    item.y = high ? KNIFE.highY : KNIFE.lowY;
    item.speed = KNIFE.throwSpeed + KNIFE.throwSpeedPerStage * state.stage + random() * KNIFE.speedJitter;
    item.scored = false;
    item.spin = 0;
  }

  function spawnCorn() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_CORN;
    item.width = PICKUP.corn.size;
    item.height = PICKUP.corn.size;
    item.x = FIELD.width + item.width;
    item.y = random() < 0.5 ? PICKUP.y.low : PICKUP.y.high;
    item.speed = 0;
    item.scored = false;
    item.spin = 0;
  }

  function spawnWater() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_WATER;
    item.width = PICKUP.water.width;
    item.height = PICKUP.water.height;
    item.x = FIELD.width + item.width;
    item.y = FIELD.groundY - item.height - 6;
    item.speed = 0;
    item.scored = false;
    item.spin = 0;
  }

  function stageAt(distance) {
    let stage = 0;
    for (let i = 0; i < STAGES.length; i += 1) if (distance >= STAGES[i].at) stage = i;
    return stage;
  }

  function obstacleInterval() {
    return OBSTACLE.minGap + random() * (OBSTACLE.maxGap - OBSTACLE.minGap);
  }

  function knifeInterval() {
    return Math.max(KNIFE.minInterval, KNIFE.interval * KNIFE.intervalScale ** state.stage);
  }

  /**
   * One fixed step. `intent` is { steer, jump, crouch } from input. With `harmless` set (the
   * title screen's backdrop) the world scrolls and things move but nothing touches the player.
   */
  function step(dt, intent, harmless) {
    const { steer = 0, jump = false, crouch = 0 } = intent || {};
    let events = 0;
    state.elapsed += dt;
    player.runTime += dt;

    state.runSpeed = Math.min(RUN_SPEED_MAX, PLAYER.runSpeed + PLAYER.runSpeedPerStage * state.stage);
    const advance = state.runSpeed * dt;
    state.scroll += advance;
    if (!harmless) state.distance = state.scroll * METRES_PER_PIXEL;

    const nextStage = stageAt(state.distance);
    if (nextStage !== state.stage && !harmless) {
      state.stage = nextStage;
      events |= EVENT_STAGE;
    }

    // The turkey: crouch changes its box, jump leaves the ground, gravity brings it back.
    player.crouch = Math.max(0, Math.min(1, player.crouch + (crouch > 0 ? 6 : -8) * dt));
    const targetHeight = PLAYER.height - player.crouch * (PLAYER.height - PLAYER.slideHeight);
    if (player.onGround) player.height = targetHeight;

    const loom = 1 - player.crouch * 0.6;
    const lateral = steer * 330 * loom;
    player.x = Math.max(120, Math.min(FIELD.width - 220, player.x + lateral * dt));

    if (jump && player.onGround && !harmless) {
      player.vy = -PLAYER.jumpImpulse;
      player.onGround = false;
      player.jumps += 1;
      events |= EVENT_JUMP;
    }
    if (!player.onGround) {
      player.vy += PLAYER.gravity * dt;
      player.y += player.vy * dt;
      const rest = FIELD.groundY - player.height;
      if (player.y >= rest) {
        player.y = rest;
        player.vy = 0;
        player.onGround = true;
        player.jumps = 0;
        events |= EVENT_LAND;
      }
    } else {
      player.y = FIELD.groundY - player.height;
    }
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);

    // Spawns.
    state.obstacleTimer -= dt;
    if (state.obstacleTimer <= 0 && !harmless) {
      spawnObstacle();
      state.obstacleTimer += obstacleInterval();
    }
    state.knifeTimer -= dt;
    if (state.knifeTimer <= 0 && state.stage >= 1 && !harmless) {
      spawnKnife();
      state.knifeTimer += knifeInterval();
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawnCorn();
      state.cornTimer += PICKUP.corn.interval + random() * PICKUP.corn.intervalJitter;
    }
    state.waterTimer -= dt;
    if (state.waterTimer <= 0 && !harmless) {
      if (random() < PICKUP.water.chance) spawnWater();
      state.waterTimer += PICKUP.water.interval + random() * PICKUP.water.intervalJitter;
    }

    // Move the world's items leftwards; resolve what the turkey touches.
    const px = player.x;
    const py = player.y;
    const pw = PLAYER.width;
    const ph = player.height;
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      if (!item.active) continue;
      if (item.kind === KIND_KNIFE) {
        item.x -= item.speed * dt;
        item.spin += dt * 12;
      } else {
        item.x -= advance;
      }
      if (item.kind === KIND_CORN) item.spin += dt * 3;
      if (item.x + item.width < -40) {
        item.active = false;
        if (item.kind === KIND_OBSTACLE && !item.scored && !harmless) {
          state.score += OBSTACLE.points;
          item.scored = true;
        }
        if (item.kind === KIND_KNIFE && !item.scored && !harmless) state.score += KNIFE.points;
        continue;
      }
      if (harmless) continue;
      if (!overlap(px, py, pw, ph, item.x, item.y, item.width, item.height)) continue;

      if (item.kind === KIND_CORN) {
        item.active = false;
        state.score += PICKUP.corn.points;
        spawnPuff(item.x, item.y + item.height, 4);
        events |= EVENT_CORN;
      } else if (item.kind === KIND_WATER) {
        item.active = false;
        farmer.stumble = 0.9;
        spawnPuff(item.x, item.y, 8);
        events |= EVENT_WATER;
      } else if ((item.kind === KIND_OBSTACLE || item.kind === KIND_KNIFE) && player.invulnerable === 0 && !state.caught) {
        item.active = false;
        state.lives -= 1;
        player.invulnerable = PLAYER.invulnerable;
        farmer.x += FARMER.stumbleOnHit;
        events |= EVENT_HIT;
        if (state.lives <= 0) {
          state.caught = true;
          events |= EVENT_OVER;
          break;
        }
      }
    }

    // Extra lives at score milestones.
    for (let i = 0; i < EXTRA_LIFE_SCORES.length; i += 1) {
      if (!state.extraLifeFlags[i] && state.score >= EXTRA_LIFE_SCORES[i]) {
        state.extraLifeFlags[i] = true;
        state.lives += 1;
      }
    }

    // The farmer: stalks from behind, closing unless the turkey runs clean; a catch ends the run.
    // He can only grab a turkey that is not already reeling from a hit (invulnerable), and only
    // while the run is still live — so one step can never cost more than one life.
    const gap = player.x - (farmer.x + FARMER.width);
    if (farmer.stumble > 0) {
      farmer.stumble = Math.max(0, farmer.stumble - dt);
    } else if (!harmless) {
      if (gap > FARMER.minGap) {
        farmer.x += (FARMER.closeRate + FARMER.closeRatePerStage * state.stage) * dt;
      } else if (gap < FARMER.minGap * 1.4) {
        farmer.x -= FARMER.recoverRate * dt;
      }
    }
    farmer.catch = Math.max(0, farmer.catch - dt * 2);
    if (!harmless && !state.caught && player.invulnerable === 0 && gap <= FARMER.grabReach) {
      farmer.catch = 1;
      player.invulnerable = PLAYER.invulnerable;
      state.lives -= 1;
      farmer.x -= FARMER.stumbleOnHit * 2;
      events |= EVENT_HIT;
      if (state.lives <= 0) {
        state.caught = true;
        events |= EVENT_OVER;
      }
    }

    // Feather puffs drift up and fade.
    for (let i = 0; i < puffs.length; i += 1) {
      const puff = puffs[i];
      if (!puff.active) continue;
      puff.life -= dt;
      if (puff.life <= 0) {
        puff.active = false;
        continue;
      }
      puff.x += puff.vx * dt;
      puff.y += puff.vy * dt;
      puff.vy += 260 * dt;
    }

    return events;
  }

  reset();
  return { state, reset, step, STAGES };
}
