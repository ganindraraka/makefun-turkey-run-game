// main.js — boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is there. The
// game moves between five screens: title, play, paused, caught and escaped.
//
// ?seed=N fixes the whole run. ?shot=start|play|end|escape (with &seed=N) stages that scene instead
// of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, LIVES, STEP, STAGES } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_HIT, EVENT_CORN, EVENT_OVER, EVENT_WATER, EVENT_JUMP, EVENT_LAND, EVENT_ESCAPE } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_ESCAPED } from './render.js';
import { stageShot } from './shots.js';
import { SFX, resumeAudio } from './audio.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

/** The distance the turkey must reach to be considered escaped (past the kitchen). */
const ESCAPE_DISTANCE = 900;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    const raw = window.localStorage.getItem(BEST_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Number.isFinite(parsed.score)) return parsed;
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
  return null;
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, JSON.stringify(value));
  } catch {
    // ignored
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let flash = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    flash = 0;
    screen = SCREEN_PLAY;
    resumeAudio();
    SFX.start();
    announce(`Playing. ${LIVES} lives.`);
  }

  function finish(escaped) {
    if (escaped) {
      screen = SCREEN_ESCAPED;
      SFX.escape();
      announce(`Escaped. Score ${world.state.score}. Distance ${Math.floor(world.state.distance)} metres.`);
    } else {
      screen = SCREEN_OVER;
      SFX.over();
      announce(`Caught. Score ${world.state.score}.`);
    }
    const result = { score: world.state.score, distance: world.state.distance };
    if (!best || result.score > best.score) {
      best = result;
      saveBest(best);
    }
  }

  function frame(now) {
    const dt = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;

    const actions = input.takeActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_ESCAPED) {
      if (actions & ACTION_CONFIRM) startGame();
    } else if (screen === SCREEN_PLAY) {
      if (actions & ACTION_PAUSE) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      }
    } else if (screen === SCREEN_PAUSED) {
      if (actions & ACTION_PAUSE) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }

    if (screen === SCREEN_PLAY) {
      accumulator += dt;
      const intent = { steer: input.steer(), jump: input.jump(), crouch: input.crouch() };
      let steps = 0;
      while (accumulator >= STEP && steps < 5) {
        const events = world.step(STEP, intent, false);
        accumulator -= STEP;
        steps += 1;
        if (events & EVENT_JUMP) SFX.jump();
        if (events & EVENT_LAND) SFX.land();
        if (events & EVENT_CORN) SFX.corn();
        if (events & EVENT_WATER) {
          SFX.water();
          announce('You soaked the farmer! He stumbles behind you.');
        }
        if (events & EVENT_HIT) {
          SFX.hit();
          flash = 1;
          announce(`Hit! ${world.state.lives} lives left.`);
        }
        if (events & EVENT_OVER) {
          finish(false);
          break;
        }
        if (world.state.distance >= ESCAPE_DISTANCE) {
          finish(true);
          break;
        }
      }
    } else if (screen === SCREEN_TITLE) {
      // A calm backdrop behind the title panel: things drift, nothing bites.
      accumulator += dt;
      while (accumulator >= STEP) {
        world.step(STEP, { steer: 0 }, true);
        accumulator -= STEP;
      }
    }

    if (flash > 0) flash = Math.max(0, flash - dt * 3);
    renderer.draw(world.state, screen, best);
    if (flash > 0) {
      const ctx2 = canvas.getContext('2d');
      ctx2.setTransform(1, 0, 0, 1, 0, 0);
      ctx2.fillStyle = `rgba(229,83,75,${flash * 0.35})`;
      ctx2.fillRect(0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

window.addEventListener('resize', () => renderer.resize());

if (shot) runShot(shot);
else runGame();
