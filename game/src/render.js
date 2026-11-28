// render.js — drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Flat shapes (a turkey, a farmer, fences and hay, ovens, thrown knives, corn and water),
// canvas text for the HUD and the panels. Text holding a number is rebuilt only when the number
// changes, so a frame allocates nothing.
import { FIELD, FONT, PALETTE, LIVES, STAGES } from './config.js';
import { KIND_OBSTACLE, KIND_KNIFE, KIND_CORN, KIND_WATER } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

const PANEL = { width: 660, top: 120, line: 36, pad: 40 };
const LIFE_SIZE = 22;
const LIFE_GAP = 8;

function cachedNum(prefix, suffix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next + (suffix || '');
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedNum('Score ', '');
  const distanceLabel = cachedNum('', ' m');
  const stageLabel = cachedNum('', '');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, weight) {
    context.font = `${weight || 600} ${size}px ${FONT}`;
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function rounded(x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    context.beginPath();
    context.moveTo(x + rad, y);
    context.arcTo(x + w, y, x + w, y + h, rad);
    context.arcTo(x + w, y + h, x, y + h, rad);
    context.arcTo(x, y + h, x, y, rad);
    context.arcTo(x, y, x + w, y, rad);
    context.closePath();
  }

  function panel(lines, opts) {
    const height = PANEL.pad * 2 + lines.length * PANEL.line;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = PANEL.top;
    context.fillStyle = PALETTE.panel;
    rounded(x, y, PANEL.width, height, 18);
    context.fill();
    context.lineWidth = 3;
    context.strokeStyle = PALETTE.panelEdge;
    context.stroke();
    let ty = y + PANEL.pad + 26;
    for (const line of lines) {
      text(line.t, FIELD.width / 2, ty, line.s || 26, line.c || PALETTE.text, 'center', line.w || 600);
      ty += PANEL.line;
    }
    return { x, y, height };
  }

  function drawTurkey(player) {
    const cx = player.x + 38;
    const top = player.y;
    const h = player.height;
    // Body: an oval.
    context.fillStyle = PALETTE.turkeyBody;
    context.beginPath();
    context.ellipse(cx, top + h * 0.62, 34, h * 0.36, 0, 0, Math.PI * 2);
    context.fill();
    // Tail feathers, fanned.
    context.fillStyle = PALETTE.feather[2];
    context.beginPath();
    context.moveTo(cx - 18, top + h * 0.5);
    context.lineTo(cx - 60, top + h * 0.2);
    context.lineTo(cx - 52, top + h * 0.62);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.feather[1];
    context.beginPath();
    context.moveTo(cx - 14, top + h * 0.62);
    context.lineTo(cx - 66, top + h * 0.66);
    context.lineTo(cx - 46, top + h * 0.86);
    context.closePath();
    context.fill();
    // Wing.
    context.fillStyle = PALETTE.turkeyWing;
    context.beginPath();
    context.ellipse(cx - 6, top + h * 0.66, 18, h * 0.22, -0.2, 0, Math.PI * 2);
    context.fill();
    // Neck and head.
    context.strokeStyle = PALETTE.turkeyBody;
    context.lineWidth = 14;
    context.beginPath();
    context.moveTo(cx + 20, top + h * 0.5);
    context.lineTo(cx + 34, top + h * 0.2);
    context.stroke();
    context.fillStyle = PALETTE.turkeyHead;
    context.beginPath();
    context.arc(cx + 36, top + h * 0.18, 13, 0, Math.PI * 2);
    context.fill();
    // Beak and wattle.
    context.fillStyle = PALETTE.turkeyBeak;
    context.beginPath();
    context.moveTo(cx + 47, top + h * 0.16);
    context.lineTo(cx + 60, top + h * 0.2);
    context.lineTo(cx + 47, top + h * 0.24);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.turkeyWattle;
    context.beginPath();
    context.arc(cx + 40, top + h * 0.3, 6, 0, Math.PI * 2);
    context.fill();
    // Eye.
    context.fillStyle = '#22262e';
    context.beginPath();
    context.arc(cx + 40, top + h * 0.14, 3, 0, Math.PI * 2);
    context.fill();
    // Legs (skip while airborne).
    if (player.onGround) {
      const stride = Math.sin(player.runTime * 18) * 8;
      context.strokeStyle = PALETTE.turkeyLeg;
      context.lineWidth = 6;
      context.beginPath();
      context.moveTo(cx - 6, top + h * 0.94);
      context.lineTo(cx - 6 + stride, top + h + 8);
      context.moveTo(cx + 12, top + h * 0.94);
      context.lineTo(cx + 12 - stride, top + h + 8);
      context.stroke();
    } else {
      context.strokeStyle = PALETTE.turkeyLeg;
      context.lineWidth = 6;
      context.beginPath();
      context.moveTo(cx - 6, top + h * 0.94);
      context.lineTo(cx - 16, top + h * 0.7 + 14);
      context.moveTo(cx + 12, top + h * 0.94);
      context.lineTo(cx + 22, top + h * 0.7 + 14);
      context.stroke();
    }
  }

  function drawFarmer(farmer) {
    const x = farmer.x;
    const top = FIELD.groundY - 108;
    const leaning = farmer.stumble > 0 ? Math.sin(farmer.stumble * 30) * 8 : 0;
    const bob = Math.sin(performance.now() / 90) * 3;
    // Legs.
    context.fillStyle = PALETTE.farmerOveralls;
    context.fillRect(x + 16, top + 66, 18, 42);
    context.fillRect(x + 48, top + 66, 18, 42);
    // Body / overalls.
    context.fillStyle = PALETTE.farmerBody;
    rounded(x + 10 + leaning, top + 26 + bob, 64, 48, 10);
    context.fill();
    context.fillStyle = PALETTE.farmerOveralls;
    context.fillRect(x + 26 + leaning, top + 46 + bob, 32, 30);
    // Head.
    context.fillStyle = PALETTE.farmerSkin;
    context.beginPath();
    context.arc(x + 42 + leaning, top + 14 + bob, 20, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.farmerHat;
    context.beginPath();
    context.ellipse(x + 42 + leaning, top + 4 + bob, 30, 8, 0, 0, Math.PI * 2);
    context.fill();
    context.fillRect(x + 26 + leaning, top - 12 + bob, 32, 14);
    // Eyes.
    context.fillStyle = '#22262e';
    context.beginPath();
    context.arc(x + 36 + leaning, top + 14 + bob, 2.6, 0, Math.PI * 2);
    context.arc(x + 50 + leaning, top + 14 + bob, 2.6, 0, Math.PI * 2);
    context.fill();
    // Pitchfork arm.
    context.strokeStyle = PALETTE.farmerSkin;
    context.lineWidth = 7;
    context.beginPath();
    context.moveTo(x + 70, top + 46 + bob);
    context.lineTo(x + 92, top + 30 + bob);
    context.stroke();
    context.strokeStyle = '#8a5a2b';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(x + 92, top + 30 + bob);
    context.lineTo(x + 108, top + 6 + bob);
    context.stroke();
    context.beginPath();
    context.moveTo(x + 100, top + 14 + bob);
    context.lineTo(x + 116, top + 10 + bob);
    context.moveTo(x + 104, top + 2 + bob);
    context.lineTo(x + 120, top - 2 + bob);
    context.stroke();
  }

  function drawObstacle(item, ground) {
    if (item.prop === 'oven') {
      context.fillStyle = PALETTE.oven;
      rounded(item.x, item.y, item.width, item.height, 8);
      context.fill();
      context.fillStyle = PALETTE.ovenGlow;
      rounded(item.x + 18, item.y + 34, item.width - 36, item.height - 56, 6);
      context.fill();
      context.fillStyle = '#1a1a1e';
      context.fillRect(item.x + 12, item.y + 8, item.width - 24, 16);
    } else if (item.prop === 'hay') {
      context.fillStyle = PALETTE.hay;
      rounded(item.x, item.y + 10, item.width, item.height - 10, 12);
      context.fill();
      context.strokeStyle = '#b58a34';
      context.lineWidth = 3;
      for (let i = 1; i < 3; i += 1) {
        context.beginPath();
        context.moveTo(item.x + 6, item.y + 10 + (item.height - 10) * (i / 3));
        context.lineTo(item.x + item.width - 6, item.y + 10 + (item.height - 10) * (i / 3));
        context.stroke();
      }
      context.beginPath();
      context.moveTo(item.x + item.width / 2, item.y + 6);
      context.lineTo(item.x + item.width / 2 - 8, item.y - 6);
      context.moveTo(item.x + item.width / 2, item.y + 6);
      context.lineTo(item.x + item.width / 2 + 8, item.y - 6);
      context.stroke();
    } else {
      const stage = STAGES[0];
      context.fillStyle = PALETTE.hay && item.prop === 'fence' ? (STAGES[0].fenceColor) : stage.fenceColor;
      const posts = item.prop === 'hurdle' ? 2 : 3;
      const gap = item.width / posts;
      context.fillRect(item.x, item.y + item.height * 0.28, item.width, 8);
      context.fillRect(item.x, item.y + item.height * 0.62, item.width, 8);
      for (let i = 0; i < posts; i += 1) {
        context.fillRect(item.x + i * gap + gap / 2 - 4, item.y, 8, item.height);
      }
    }
  }

  function drawKnife(item) {
    context.save();
    context.translate(item.x + item.width / 2, item.y + item.height / 2);
    context.rotate(Math.PI + item.spin * 0.15);
    context.fillStyle = PALETTE.knife;
    context.beginPath();
    context.moveTo(-24, -6);
    context.lineTo(14, -6);
    context.lineTo(24, 0);
    context.lineTo(14, 6);
    context.lineTo(-24, 6);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.knifeHandle;
    context.fillRect(-38, -7, 16, 14);
    context.restore();
  }

  function drawCorn(item) {
    context.save();
    context.translate(item.x + item.width / 2, item.y + item.height / 2);
    context.rotate(Math.sin(item.spin) * 0.2);
    context.fillStyle = PALETTE.cornLeaf;
    context.beginPath();
    context.ellipse(0, 0, item.width * 0.62, item.height * 0.42, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.corn;
    context.beginPath();
    context.ellipse(0, 0, item.width * 0.4, item.height * 0.62, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(0,0,0,0.14)';
    for (let i = -1; i <= 1; i += 1) context.fillRect(i * 6 - 1, -item.height * 0.5, 2, item.height);
    context.restore();
  }

  function drawWater(item) {
    context.fillStyle = PALETTE.water;
    rounded(item.x, item.y, item.width, item.height, 10);
    context.fill();
    context.fillStyle = '#bfe0f5';
    context.beginPath();
    context.ellipse(item.x + item.width / 2, item.y + 10, item.width * 0.36, 5, 0, 0, Math.PI * 2);
    context.fill();
  }

  function drawPuffs(puffs) {
    for (const puff of puffs) {
      if (!puff.active) continue;
      context.globalAlpha = Math.max(0, puff.life / 0.5);
      context.fillStyle = PALETTE.feather[Math.floor(puff.x) % PALETTE.feather.length];
      context.beginPath();
      context.ellipse(puff.x, puff.y, 6, 3, puff.vx * 0.01, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawScenery(state) {
    const stage = STAGES[Math.min(state.stage, STAGES.length - 1)];
    // Sky: a vertical gradient from the stage's sky colour down to a hazy horizon tone, then a
    // soft band of light where the ground will meet it.
    const grad = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    grad.addColorStop(0, stage.sky);
    grad.addColorStop(0.7, stage.skyLow || stage.sky);
    grad.addColorStop(1, stage.haze || stage.skyLow || stage.sky);
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Sun / moon.
    context.globalAlpha = 0.9;
    context.fillStyle = state.stage >= 2 ? '#e8e0c0' : '#fff4c2';
    context.beginPath();
    context.arc(FIELD.width - 180, 130, 52, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
    // Rolling hills, parallaxed twice.
    context.fillStyle = 'rgba(255,255,255,0.14)';
    const off1 = (state.scroll * 0.15) % 640;
    for (let i = -1; i < 3; i += 1) {
      context.beginPath();
      context.arc(i * 640 - off1 + 320, FIELD.groundY - 20, 260, Math.PI, 0);
      context.fill();
    }
    // Ground: a bright strip of turf at the top, the darker soil below it.
    context.fillStyle = stage.ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, 22);
    context.fillStyle = stage.groundDark || stage.ground;
    context.fillRect(0, FIELD.groundY + 22, FIELD.width, FIELD.height - FIELD.groundY - 22);
    // Grass tufts and soil speckles, scrolling with the world.
    context.fillStyle = 'rgba(255,255,255,0.16)';
    const off2 = (state.scroll * 0.75) % 96;
    for (let x = -off2; x < FIELD.width; x += 96) {
      context.fillRect(x, FIELD.groundY, 46, 5);
      context.fillRect(x + 60, FIELD.groundY + 9, 24, 4);
    }
    context.fillStyle = 'rgba(0,0,0,0.16)';
    const off3 = (state.scroll * 0.55) % 140;
    for (let x = -off3; x < FIELD.width; x += 140) {
      context.fillRect(x, FIELD.groundY + 44, 70, 8);
    }
  }

  function drawHud(state) {
    // Score panel (top-left).
    context.fillStyle = 'rgba(20,24,32,0.62)';
    rounded(24, 22, 300, 74, 14);
    context.fill();
    text('SCORE', 44, 52, 15, PALETTE.muted, 'left', 700);
    text(scoreLabel(state.score), 44, 84, 30, PALETTE.text, 'left', 800);

    // Distance panel (top-middle).
    context.fillStyle = 'rgba(20,24,32,0.62)';
    rounded(FIELD.width / 2 - 130, 22, 260, 74, 14);
    context.fill();
    text('DISTANCE', FIELD.width / 2, 52, 15, PALETTE.muted, 'center', 700);
    text(distanceLabel(Math.floor(state.distance)), FIELD.width / 2, 84, 30, PALETTE.text, 'center', 800);

    // Stage name (top-right).
    const stage = STAGES[Math.min(state.stage, STAGES.length - 1)];
    context.fillStyle = 'rgba(20,24,32,0.62)';
    rounded(FIELD.width - 324, 22, 300, 74, 14);
    context.fill();
    text('STAGE', FIELD.width - 300, 52, 15, PALETTE.muted, 'right', 700);
    text(stageLabel(stage.name), FIELD.width - 44, 84, 26, PALETTE.text, 'right', 800);

    // Lives as little turkey heads (bottom-left).
    for (let i = 0; i < state.lives; i += 1) {
      const x = 40 + i * (LIFE_SIZE + LIFE_GAP);
      const y = FIELD.height - 52;
      context.fillStyle = PALETTE.turkeyHead;
      context.beginPath();
      context.arc(x, y, LIFE_SIZE / 2, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.turkeyWattle;
      context.beginPath();
      context.arc(x + 5, y + 7, 4, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#22262e';
      context.beginPath();
      context.arc(x - 2, y - 3, 2.4, 0, Math.PI * 2);
      context.fill();
    }

    // A nudge toward the farmer when he is breathing down the turkey's neck.
    const gap = state.player.x - (state.farmer.x + 84);
    if (gap < 260) {
      text('!', FIELD.width - 60, 160, 40, PALETTE.danger, 'center', 800);
    }
  }

  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);

    drawScenery(state);
    drawPuffs(state.puffs);

    // Items behind the turkey: obstacles and knives, then pickups.
    for (const item of state.items) {
      if (!item.active) continue;
      if (item.kind === KIND_OBSTACLE) drawObstacle(item);
      else if (item.kind === KIND_KNIFE) drawKnife(item);
      else if (item.kind === KIND_CORN) drawCorn(item);
      else if (item.kind === KIND_WATER) drawWater(item);
    }

    drawFarmer(state.farmer);
    drawTurkey(state.player);
    drawHud(state);

    if (screen === SCREEN_TITLE) {
      context.fillStyle = 'rgba(17,20,27,0.72)';
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      const lines = [
        { t: 'TURKEY RUN', s: 64, c: PALETTE.turkeyBeak, w: 900 },
        { t: 'Escape the Farm', s: 28, c: PALETTE.text },
        { t: '', s: 8 },
        { t: 'A turkey is running for its life. The farmer is right behind.', s: 20, c: PALETTE.muted },
        { t: 'SPACE / ↑ jump    ↓ slide    ← → weave    P pause', s: 20, c: PALETTE.muted },
        { t: '', s: 8 },
        { t: 'Press SPACE to run', s: 26, c: PALETTE.good, w: 800 },
      ];
      if (best) lines.push({ t: `Best: ${best.score} pts · ${Math.floor(best.distance)} m`, s: 18, c: PALETTE.muted });
      panel(lines);
    } else if (screen === SCREEN_PAUSED) {
      context.fillStyle = 'rgba(17,20,27,0.6)';
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      panel([{ t: 'PAUSED', s: 48, c: PALETTE.text, w: 800 }, { t: 'Press P to resume', s: 22, c: PALETTE.muted }]);
    } else if (screen === SCREEN_OVER) {
      context.fillStyle = 'rgba(60,17,20,0.72)';
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      panel([
        { t: 'CAUGHT!', s: 56, c: PALETTE.danger, w: 900 },
        { t: 'The farmer got you.', s: 24, c: PALETTE.text },
        { t: '', s: 8 },
        { t: `Score ${state.score}   ·   ${Math.floor(state.distance)} m   ·   ${STAGES[Math.min(state.stage, STAGES.length - 1)].name}`, s: 24, c: PALETTE.text, w: 700 },
        { t: '', s: 8 },
        { t: 'Press SPACE to run again', s: 24, c: PALETTE.good, w: 800 },
      ]);
    } else if (screen === SCREEN_ESCAPED) {
      context.fillStyle = 'rgba(17,45,20,0.72)';
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      panel([
        { t: 'ESCAPED!', s: 56, c: PALETTE.good, w: 900 },
        { t: 'You made it past the kitchen and out of reach.', s: 24, c: PALETTE.text },
        { t: '', s: 8 },
        { t: `Score ${state.score}   ·   ${Math.floor(state.distance)} m`, s: 24, c: PALETTE.text, w: 700 },
        { t: '', s: 8 },
        { t: 'Press SPACE to run again', s: 24, c: PALETTE.good, w: 800 },
      ]);
    }
  }

  resize();
  return { draw, resize };
}
