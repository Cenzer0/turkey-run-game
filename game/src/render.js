// The renderer: everything the game shows is drawn here on one canvas, in flat
// colours, from the world state. The logical field is 1280x720; the canvas is scaled
// to the window by CSS, so drawing code never thinks about the screen size.
import { FIELD, OBSTACLE, PALETTE, PLAYER, THREAT, WIN_DISTANCE_M } from './config.js';
import { hexToRgb, lerpColour } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function rgb(colour) {
  return `rgb(${colour[0]},${colour[1]},${colour[2]})`;
}

function skyColours(dayT) {
  const morning = [PALETTE.skyMorning[0], PALETTE.skyMorning[1]].map(hexToRgb);
  const sunset = [PALETTE.skySunset[0], PALETTE.skySunset[1]].map(hexToRgb);
  const night = [PALETTE.skyNight[0], PALETTE.skyNight[1]].map(hexToRgb);
  if (dayT < 0.5) {
    const t = dayT / 0.5;
    return [lerpColour(morning[0], sunset[0], t), lerpColour(morning[1], sunset[1], t)];
  }
  const t = (dayT - 0.5) / 0.5;
  return [lerpColour(sunset[0], night[0], t), lerpColour(sunset[1], night[1], t)];
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(8, 14);
  ctx.bezierCurveTo(0, 8, 0, 2, 4, 2);
  ctx.bezierCurveTo(6.5, 2, 8, 4, 8, 5.5);
  ctx.bezierCurveTo(8, 4, 9.5, 2, 12, 2);
  ctx.bezierCurveTo(16, 2, 16, 8, 8, 14);
  ctx.closePath();
  ctx.fillStyle = filled ? PALETTE.heart : PALETTE.heartEmpty;
  ctx.fill();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawSky(state) {
    const dayT = Math.min(1, state.distanceM / WIN_DISTANCE_M);
    const [top, bottom] = skyColours(dayT);
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    gradient.addColorStop(0, rgb(top));
    gradient.addColorStop(1, rgb(bottom));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Sun by day, moon by night; both slide across as the run goes on.
    if (dayT < 0.75) {
      const sx = 980 - dayT * 500;
      const sy = 120 - dayT * 30;
      ctx.fillStyle = PALETTE.sun;
      ctx.beginPath();
      ctx.arc(sx, sy, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,217,77,0.25)';
      ctx.beginPath();
      ctx.arc(sx, sy, 62, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = PALETTE.moon;
      ctx.beginPath();
      ctx.arc(240, 110, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rgb(skyColours(dayT)[0]);
      ctx.beginPath();
      ctx.arc(254, 100, 32, 0, Math.PI * 2);
      ctx.fill();
    }
    // Clouds drift with the world.
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (const cloud of state.clouds) {
      ctx.beginPath();
      ctx.ellipse(cloud.x, cloud.y, 52 * cloud.scale, 20 * cloud.scale, 0, 0, Math.PI * 2);
      ctx.ellipse(cloud.x + 34 * cloud.scale, cloud.y + 6 * cloud.scale, 36 * cloud.scale, 16 * cloud.scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHills(state) {
    const far = state.distancePx * 0.12;
    const near = state.distancePx * 0.28;
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 40) {
      ctx.lineTo(x, FIELD.groundY - 90 - Math.sin((x + far) * 0.004) * 46);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 40) {
      ctx.lineTo(x, FIELD.groundY - 46 - Math.sin((x + near) * 0.006 + 2) * 26);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    // Barns and trees stand on the near hill, scrolling with it, wrapping around
    // so the farm never runs out of buildings.
    const span = 2800;
    const wrap = (value) => ((value % span) + span) % span - 200;
    for (const barn of state.barns) {
      const bx = wrap(barn.x - near * 0.6);
      if (bx < -220 || bx > FIELD.width + 60) continue;
      const by = FIELD.groundY - 108;
      ctx.fillStyle = PALETTE.barn;
      ctx.fillRect(bx, by, 150, 108);
      ctx.fillStyle = PALETTE.barnRoof;
      ctx.beginPath();
      ctx.moveTo(bx - 8, by);
      ctx.lineTo(bx + 75, by - 46);
      ctx.lineTo(bx + 158, by);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f4e8c8';
      ctx.fillRect(bx + 58, by + 52, 34, 56);
      ctx.strokeStyle = '#7e2d1e';
      ctx.lineWidth = 3;
      ctx.strokeRect(bx + 58, by + 52, 34, 56);
    }
    for (const tree of state.trees) {
      const tx = wrap(tree.x - near * 0.8);
      if (tx < -80 || tx > FIELD.width + 40) continue;
      const size = 46 * tree.size;
      ctx.fillStyle = PALETTE.trunk;
      ctx.fillRect(tx - 5, FIELD.groundY - 60 * tree.size, 10, 60 * tree.size);
      ctx.fillStyle = PALETTE.tree;
      ctx.beginPath();
      ctx.arc(tx, FIELD.groundY - 60 * tree.size - size * 0.4, size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawGround(state) {
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.groundDark;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 8);
    // Fence posts scroll past at full speed; grass tufts between them.
    const offset = state.distancePx % 90;
    ctx.fillStyle = PALETTE.fenceWood;
    for (let x = -offset; x < FIELD.width; x += 90) {
      ctx.fillRect(x, FIELD.groundY - 34, 8, 34);
    }
    ctx.fillRect(0, FIELD.groundY - 30, FIELD.width, 5);
    ctx.strokeStyle = PALETTE.groundDark;
    ctx.lineWidth = 2;
    for (let x = 30 - (state.distancePx % 60); x < FIELD.width; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, FIELD.groundY + 30);
      ctx.lineTo(x + 6, FIELD.groundY + 16);
      ctx.moveTo(x + 10, FIELD.groundY + 30);
      ctx.lineTo(x + 14, FIELD.groundY + 20);
      ctx.stroke();
    }
  }

  function drawTurkey(state, blink) {
    const player = state.player;
    const height = player.sliding ? PLAYER.slideHeight : PLAYER.height;
    const x = PLAYER.x;
    const feetY = player.feetY;
    const top = feetY - height;
    const bob = player.grounded && !player.sliding ? Math.sin(player.runCycle * 2) * 2 : 0;
    const legSwing = player.grounded ? Math.sin(player.runCycle) * 10 : 6;
    // While invulnerable the turkey blinks, but never vanishes: a screenshot must
    // always catch it on screen.
    if (blink && Math.floor(state.time * 12) % 2 === 0) ctx.globalAlpha = 0.35;
    ctx.save();
    ctx.translate(x, top + bob);
    // Tail fan.
    ctx.fillStyle = PALETTE.turkeyTail[0];
    for (let i = 0; i < 5; i += 1) {
      const angle = -Math.PI / 2 + (i - 2) * 0.32;
      ctx.save();
      ctx.translate(16, 34);
      ctx.rotate(angle);
      ctx.fillStyle = PALETTE.turkeyTail[i % PALETTE.turkeyTail.length];
      ctx.beginPath();
      ctx.ellipse(0, -26, 9, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(40, 36, 34, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyDark;
    ctx.beginPath();
    ctx.ellipse(40, 42, 26, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing.
    ctx.fillStyle = PALETTE.turkeyDark;
    ctx.beginPath();
    ctx.ellipse(38, 34, 18, 11, -0.3, 0, Math.PI * 2);
    ctx.fill();
    // Legs.
    ctx.strokeStyle = PALETTE.turkeyLeg;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(32, 56);
    ctx.lineTo(32 + legSwing, 64);
    ctx.moveTo(48, 56);
    ctx.lineTo(48 - legSwing, 64);
    ctx.stroke();
    if (!player.sliding) {
      // Head, beak and wattle.
      ctx.fillStyle = PALETTE.turkeyHead;
      ctx.beginPath();
      ctx.arc(70, 12, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.turkeyBeak;
      ctx.beginPath();
      ctx.moveTo(79, 10);
      ctx.lineTo(92, 14);
      ctx.lineTo(79, 18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.turkeyWattle;
      ctx.beginPath();
      ctx.ellipse(76, 22, 4, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#20242e';
      ctx.beginPath();
      ctx.arc(73, 9, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawFarmer(state) {
    // The farmer trails the turkey: the closer his threat, the closer he looms.
    const threat = state.threat / THREAT.caughtAt;
    const x = PLAYER.x - 190 + threat * 120;
    const cycle = state.time * 11;
    const bob = Math.abs(Math.sin(cycle)) * 4;
    ctx.save();
    ctx.translate(x, FIELD.groundY - bob);
    // Legs and overalls.
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-6, -34);
    ctx.lineTo(-6 + Math.sin(cycle) * 12, 0);
    ctx.moveTo(6, -34);
    ctx.lineTo(6 - Math.sin(cycle) * 12, 0);
    ctx.stroke();
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-14, -58, 28, 28);
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.fillRect(-14, -82, 28, 26);
    // Arm reaching forward, carving knife in hand.
    ctx.strokeStyle = PALETTE.farmerSkin;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(10, -74);
    ctx.lineTo(34, -62);
    ctx.stroke();
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(34, -66);
    ctx.lineTo(58, -58);
    ctx.lineTo(34, -54);
    ctx.closePath();
    ctx.fill();
    // Head and straw hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(0, -92, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(0, -100, 24, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-10, -114, 20, 14);
    ctx.fillStyle = '#20242e';
    ctx.beginPath();
    ctx.arc(5, -94, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawObstacles(state) {
    for (const obstacle of state.obstacles) {
      const sway = obstacle.kind === 'knife' ? Math.sin(obstacle.swing) * 14 : 0;
      const x = obstacle.x + sway;
      if (obstacle.kind === 'fence') {
        ctx.fillStyle = PALETTE.fenceWood;
        ctx.fillRect(x, FIELD.groundY - 74, 8, 74);
        ctx.fillRect(x + 38, FIELD.groundY - 74, 8, 74);
        ctx.fillRect(x - 4, FIELD.groundY - 66, 54, 8);
        ctx.fillRect(x - 4, FIELD.groundY - 38, 54, 8);
      } else if (obstacle.kind === 'hay') {
        ctx.fillStyle = PALETTE.hay;
        ctx.beginPath();
        ctx.arc(x + 48, FIELD.groundY - 31, 31, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = PALETTE.hayDark;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x + 48, FIELD.groundY - 31, 20, 0, Math.PI * 2);
        ctx.arc(x + 48, FIELD.groundY - 31, 9, 0, Math.PI * 2);
        ctx.stroke();
      } else if (obstacle.kind === 'oven') {
        const night = Math.min(1, state.distanceM / WIN_DISTANCE_M) > 0.6;
        ctx.fillStyle = PALETTE.ovenBody;
        ctx.fillRect(x, FIELD.groundY - 70, 104, 70);
        ctx.fillStyle = PALETTE.ovenDoor;
        ctx.fillRect(x + 14, FIELD.groundY - 56, 76, 44);
        // Fire glows in the oven door; brighter after dark.
        ctx.fillStyle = PALETTE.fire;
        ctx.beginPath();
        ctx.moveTo(x + 26, FIELD.groundY - 16);
        ctx.quadraticCurveTo(x + 36, FIELD.groundY - 50, x + 46, FIELD.groundY - 26);
        ctx.quadraticCurveTo(x + 54, FIELD.groundY - 50, x + 62, FIELD.groundY - 26);
        ctx.quadraticCurveTo(x + 72, FIELD.groundY - 50, x + 78, FIELD.groundY - 16);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = PALETTE.fireCore;
        ctx.beginPath();
        ctx.ellipse(x + 52, FIELD.groundY - 20, 18, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        if (night) {
          ctx.fillStyle = 'rgba(255,122,26,0.18)';
          ctx.beginPath();
          ctx.arc(x + 52, FIELD.groundY - 36, 70, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = PALETTE.ovenBody;
        ctx.fillRect(x + 72, FIELD.groundY - 92, 16, 24);
        ctx.fillStyle = 'rgba(200,200,210,0.5)';
        ctx.beginPath();
        ctx.ellipse(x + 80, FIELD.groundY - 102 - ((state.time * 22 + x) % 40), 9, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (obstacle.kind === 'knife') {
        ctx.strokeStyle = PALETTE.rope;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x + 13, 0);
        ctx.lineTo(x + 13, OBSTACLE.knife.ropeTop);
        ctx.stroke();
        ctx.fillStyle = PALETTE.knifeHandle;
        ctx.fillRect(x + 4, OBSTACLE.knife.ropeTop, 18, 26);
        ctx.fillStyle = PALETTE.knifeBlade;
        ctx.beginPath();
        ctx.moveTo(x + 4, OBSTACLE.knife.ropeTop + 26);
        ctx.lineTo(x + 22, OBSTACLE.knife.ropeTop + 26);
        ctx.lineTo(x + 13, OBSTACLE.knife.bladeBottom);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fillRect(x + 8, OBSTACLE.knife.ropeTop + 32, 3, 44);
      }
    }
  }

  function drawPickups(state) {
    for (const pickup of state.pickups) {
      if (pickup.taken) continue;
      if (pickup.kind === 'corn') {
        ctx.fillStyle = PALETTE.cornHusk;
        ctx.beginPath();
        ctx.moveTo(pickup.x - 12, pickup.y + 12);
        ctx.lineTo(pickup.x, pickup.y - 16);
        ctx.lineTo(pickup.x + 12, pickup.y + 12);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = PALETTE.corn;
        ctx.beginPath();
        ctx.ellipse(pickup.x, pickup.y - 2, 11, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d9a91f';
        for (let row = -1; row <= 1; row += 1) {
          ctx.fillRect(pickup.x - 7, pickup.y + row * 8 - 2, 14, 2);
        }
      } else {
        const glow = 0.6 + Math.sin(state.time * 5) * 0.4;
        ctx.fillStyle = `rgba(255,217,77,${0.25 * glow})`;
        ctx.beginPath();
        ctx.arc(pickup.x, pickup.y, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PALETTE.feather;
        ctx.beginPath();
        ctx.ellipse(pickup.x, pickup.y, 8, 20, 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#b98a1d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pickup.x, pickup.y - 18);
        ctx.lineTo(pickup.x, pickup.y + 18);
        ctx.stroke();
      }
    }
  }

  function drawParticles(state) {
    for (const particle of state.particles) {
      ctx.globalAlpha = 1 - particle.age / particle.life;
      ctx.fillStyle = particle.colour;
      ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(state, best) {
    ctx.fillStyle = 'rgba(20,24,32,0.72)';
    ctx.beginPath();
    ctx.roundRect(16, 14, 560, 58, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 26px ' + 'system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`SCORE ${state.score}`, 34, 44);
    ctx.fillText(`${Math.floor(state.distanceM)} m`, 300, 44);
    ctx.textAlign = 'right';
    ctx.fillText(`BEST ${Math.max(best, state.score)}`, 556, 44);
    ctx.textAlign = 'left';
    // Hearts, top right.
    for (let i = 0; i < 3; i += 1) {
      drawHeart(ctx, FIELD.width - 150 + i * 40, 43, 30, i < state.lives);
    }
    // The farmer's threat bar: how close he is to grabbing the turkey. The label
    // sits inside the same dark pill as the bar, so it reads against any sky.
    ctx.fillStyle = 'rgba(20,24,32,0.72)';
    ctx.beginPath();
    ctx.roundRect(FIELD.width - 330, 84, 314, 22, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('FARMER', FIELD.width - 320, 95);
    ctx.fillStyle = state.threat > 60 ? '#e5534b' : '#e8912d';
    const threatWidth = Math.max(0, (state.threat / THREAT.caughtAt) * 198);
    if (threatWidth > 0) {
      ctx.beginPath();
      ctx.roundRect(FIELD.width - 222, 88, threatWidth, 14, 6);
      ctx.fill();
    }
    // Escape progress: a thin bar to 1000 m, bottom of the screen.
    ctx.fillStyle = 'rgba(20,24,32,0.55)';
    ctx.fillRect(0, FIELD.height - 14, FIELD.width, 14);
    ctx.fillStyle = '#7ec8f2';
    ctx.fillRect(0, FIELD.height - 14, FIELD.width * Math.min(1, state.distanceM / WIN_DISTANCE_M), 14);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText(`ESCAPE: ${Math.floor(state.distanceM)} / ${WIN_DISTANCE_M} m`, 12, FIELD.height - 22);
  }

  function panel(title, lines, accent) {
    const width = 640;
    const height = 150 + lines.length * 34;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2 - 30;
    ctx.fillStyle = 'rgba(16,19,26,0.82)';
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 16);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.font = '800 54px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, FIELD.width / 2, y + 62);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '400 22px system-ui, sans-serif';
    lines.forEach((line, i) => {
      ctx.fillText(line, FIELD.width / 2, y + 122 + i * 34);
    });
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '400 18px system-ui, sans-serif';
    ctx.fillText('Press SPACE or click to play again', FIELD.width / 2, y + height - 24);
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(16,19,26,0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#ffd94d';
    ctx.font = '900 96px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TURKEY RUN', FIELD.width / 2, 150);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 34px system-ui, sans-serif';
    ctx.fillText('Escape the farm — don\'t become Thanksgiving dinner!', FIELD.width / 2, 216);
    ctx.font = '400 24px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('SPACE / ↑ jump  •  ↓ slide under the carving knife  •  P pause  •  M mute', FIELD.width / 2, 268);
    ctx.fillText('Grab corn (+50) and golden feathers (+200). Reach 1000 m to escape.', FIELD.width / 2, 304);
    if (best > 0) {
      ctx.fillStyle = '#ffd94d';
      ctx.font = '700 26px system-ui, sans-serif';
      ctx.fillText(`BEST SCORE ${best}`, FIELD.width / 2, 352);
    }
    const blink = Math.floor(state.time * 2) % 2 === 0;
    if (blink) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = '800 30px system-ui, sans-serif';
      ctx.fillText('▶  PRESS SPACE OR CLICK TO RUN  ◀', FIELD.width / 2, 420);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(16,19,26,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel('PAUSED', ['Take a breath. The farmer waits for no turkey.'], '#7ec8f2');
  }

  function drawOver(state, best) {
    const escaped = state.phase === 'escaped';
    if (escaped) {
      panel('ESCAPED!', [
        `You ran ${Math.floor(state.distanceM)} m and Thanksgiving dinner is safe.`,
        `Score ${state.score}   •   Best ${Math.max(best, state.score)}`,
        'The farmer is still looking for you. Gobble gobble!',
      ], '#7ec8f2');
    } else {
      panel('CAUGHT!', [
        'The farmer got you. The oven was already warm.',
        `Score ${state.score}   •   Best ${Math.max(best, state.score)}`,
        'Run again — the farm gate is still open.',
      ], '#e5534b');
    }
  }

  return {
    draw(state, screen, best) {
      ctx.clearRect(0, 0, FIELD.width, FIELD.height);
      drawSky(state);
      drawHills(state);
      drawGround(state);
      drawPickups(state);
      drawObstacles(state);
      if (screen !== SCREEN_TITLE) drawFarmer(state);
      drawTurkey(state, state.player.invulnT > 0 && screen === SCREEN_PLAY);
      drawParticles(state);
      if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best);
      if (screen === SCREEN_TITLE) drawTitle(state, best);
      else if (screen === SCREEN_PAUSED) drawPaused();
      else if (screen === SCREEN_OVER) drawOver(state, best);
    },
  };
}
