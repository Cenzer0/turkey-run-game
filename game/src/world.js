// The world: a side-scrolling farm the turkey runs through. The turkey stays near
// x=230 while obstacles, pickups and scenery scroll left at the run speed. Fixed 1/60 s
// steps; every step returns an event bitmask the loop turns into sound and screens.
import {
  FIELD,
  GRAVITY,
  JUMP_VELOCITY,
  LIVES,
  METRES_PER_PX,
  OBSTACLE,
  PICKUP,
  PLAYER,
  POOL_SIZE,
  SPEED,
  STEP,
  THREAT,
  WIN_DISTANCE_M,
} from './config.js';
import { pick, range } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_JUMP = 1;
export const EVENT_CORN = 2;
export const EVENT_FEATHER = 4;
export const EVENT_HIT = 8;
export const EVENT_OVER = 16;
export const EVENT_WIN = 32;

const PHASE_TITLE = 'title';
const PHASE_PLAY = 'play';
const PHASE_CAUGHT = 'caught';
const PHASE_ESCAPED = 'escaped';

const PATTERNS = ['fence', 'hay', 'oven', 'knife', 'fence-fence', 'hay-oven', 'knife-fence'];

/** Fresh state for a run. Scenery is seeded so the same seed draws the same farm. */
function freshState(random) {
  const clouds = [];
  for (let i = 0; i < 7; i += 1) {
    clouds.push({ x: random() * FIELD.width, y: 40 + random() * 130, scale: 0.6 + random() * 0.9, speed: 8 + random() * 14 });
  }
  const trees = [];
  for (let i = 0; i < 12; i += 1) {
    trees.push({ x: random() * 2600, size: 0.7 + random() * 0.7 });
  }
  const barns = [];
  for (let i = 0; i < 4; i += 1) barns.push({ x: 900 + i * 2600 + random() * 500 });
  return {
    time: 0,
    distancePx: 0,
    distanceM: 0,
    score: 0,
    bonus: 0,
    lives: LIVES,
    threat: 0,
    speed: SPEED.start,
    phase: PHASE_TITLE,
    player: { feetY: FIELD.groundY, vy: 0, grounded: true, sliding: false, slideT: 0, invulnT: 0, runCycle: 0, onTop: null },
    obstacles: [],
    pickups: [],
    particles: [],
    clouds,
    trees,
    barns,
    nextSpawnPx: 700,
    nextFeatherM: 240,
    spawnGap: 0,
  };
}

export function createWorld(random) {
  let state = freshState(random);

  function reset() {
    state = freshState(random);
  }

  function speedFor(distanceM) {
    return Math.min(SPEED.max, SPEED.start + distanceM * SPEED.perMetre);
  }

  function spawnObstacle(x, kind) {
    const def = OBSTACLE[kind];
    state.obstacles.push({
      kind,
      x,
      width: def.width,
      height: kind === 'knife' ? FIELD.groundY - def.ropeTop : def.height,
      top: kind === 'knife' ? def.ropeTop : FIELD.groundY - def.height,
      swing: 0,
      swingSpeed: 1.6 + random() * 1.2,
      passed: false,
    });
  }

  function spawnCornArc(x, baseY) {
    for (let i = 0; i < 4; i += 1) {
      state.pickups.push({ kind: 'corn', x: x + i * 44, y: baseY - Math.sin((i / 3) * Math.PI) * 70, taken: false });
    }
  }

  function spawnPattern() {
    const pattern = pick(random, PATTERNS);
    const x = FIELD.width + 80;
    if (pattern === 'fence') spawnObstacle(x, 'fence');
    else if (pattern === 'hay') spawnObstacle(x, 'hay');
    else if (pattern === 'oven') spawnObstacle(x, 'oven');
    else if (pattern === 'knife') spawnObstacle(x, 'knife');
    else if (pattern === 'fence-fence') {
      spawnObstacle(x, 'fence');
      spawnObstacle(x + 300, 'fence');
    } else if (pattern === 'hay-oven') {
      spawnObstacle(x, 'hay');
      spawnObstacle(x + 340, 'oven');
    } else {
      spawnObstacle(x, 'knife');
      spawnObstacle(x + 380, 'fence');
    }
    // Corn tempts the player over (or under) the obstacle.
    const roll = random();
    if (roll < 0.45) spawnCornArc(x + 10, FIELD.groundY - 130);
    else if (roll < 0.6) spawnCornArc(x + 10, FIELD.groundY - 60);
    if (state.distanceM >= state.nextFeatherM) {
      state.pickups.push({ kind: 'feather', x: x + 420, y: FIELD.groundY - 220, taken: false });
      state.nextFeatherM += 220 + random() * 160;
    }
  }

  function burst(x, y, colour, count) {
    for (let i = 0; i < count; i += 1) {
      if (state.particles.length >= POOL_SIZE) return;
      state.particles.push({
        x,
        y,
        vx: range(random, -140, 140),
        vy: range(random, -260, -40),
        life: 0.5 + random() * 0.5,
        age: 0,
        colour,
        size: 3 + random() * 5,
      });
    }
  }

  function playerBox() {
    const height = state.player.sliding ? PLAYER.slideHeight : PLAYER.height;
    return { x: PLAYER.x, y: state.player.feetY - height, width: PLAYER.width, height };
  }

  function hitObstacle(obstacle) {
    const box = playerBox();
    const sway = obstacle.kind === 'knife' ? Math.sin(obstacle.swing) * 14 : 0;
    const x = obstacle.x + sway;
    const top = obstacle.kind === 'knife' ? OBSTACLE.knife.bladeBottom - 90 : obstacle.top;
    const bottom = obstacle.kind === 'knife' ? OBSTACLE.knife.bladeBottom : FIELD.groundY;
    return box.x < x + obstacle.width && box.x + box.width > x && box.y < bottom && box.y + box.height > top;
  }

  /**
   * Advance the world one fixed step. `jump` and `slide` are this step's input.
   * In attract mode the turkey runs on its own and nothing can hurt it.
   */
  function step(dt, jump, slide, attract) {
    let events = EVENT_NONE;
    state.time += dt;
    const player = state.player;
    state.speed = speedFor(state.distanceM);
    const dx = state.speed * dt;
    state.distancePx += dx;
    state.distanceM = state.distancePx * METRES_PER_PX;

    // Scenery scrolls at three depths: clouds drift, hills crawl, fence posts match speed.
    for (const cloud of state.clouds) {
      cloud.x -= (cloud.speed + state.speed * 0.05) * dt;
      if (cloud.x < -160) {
        cloud.x = FIELD.width + 40;
        cloud.y = 40 + random() * 130;
      }
    }

    // Jump, slide and gravity. On the title screen the turkey runs on its own:
    // it hops the fences and ovens and ducks the knives, so the backdrop stays alive.
    // A fence, hay bale or oven is also a platform: a turkey that comes down on
    // one's top lands on it and rides it until it scrolls out from under its feet,
    // instead of taking a hit for landing short. The carving knife is no platform:
    // it hangs at head height and always hurts.
    const prevFeetY = player.feetY;
    if (attract) {
      let best = null;
      for (const obstacle of state.obstacles) {
        if (obstacle.x + obstacle.width < PLAYER.x - 10) continue;
        const edge = obstacle.kind === 'knife' ? obstacle.x + Math.sin(obstacle.swing) * 14 : obstacle.x;
        const gap = edge - (PLAYER.x + PLAYER.width);
        const tta = gap / state.speed;
        let action = null;
        if (obstacle.kind === 'knife') {
          if (tta < 0.9 && gap > -125) action = 'slide';
        } else if (player.grounded && tta < 0.38 && tta > 0.07) {
          action = 'jump';
        }
        if (action !== null && (best === null || tta < best.tta)) best = { tta, action };
      }
      if (best !== null) {
        if (best.action === 'slide') {
          slide = true;
          jump = false;
        } else {
          jump = true;
        }
      }
    }
    player.sliding = slide && player.grounded;
    if (player.sliding) player.slideT += dt;
    else player.slideT = 0;
    if (jump && player.grounded) {
      player.vy = JUMP_VELOCITY;
      player.grounded = false;
      player.onTop = null;
      events |= EVENT_JUMP;
    }
    if (!player.grounded) {
      player.vy += GRAVITY * dt;
      player.feetY += player.vy * dt;
      if (player.vy >= 0) {
        for (const obstacle of state.obstacles) {
          if (obstacle.kind === 'knife') continue;
          const top = obstacle.top;
          if (
            prevFeetY <= top + 1 &&
            player.feetY >= top &&
            PLAYER.x + PLAYER.width > obstacle.x + 4 &&
            PLAYER.x < obstacle.x + obstacle.width - 4
          ) {
            player.feetY = top;
            player.vy = 0;
            player.grounded = true;
            player.onTop = obstacle;
            break;
          }
        }
      }
      if (player.feetY >= FIELD.groundY) {
        player.feetY = FIELD.groundY;
        player.vy = 0;
        player.grounded = true;
        player.onTop = null;
      }
    } else if (player.onTop) {
      // Riding a platform: stay on its top while it is still under the turkey.
      const obstacle = player.onTop;
      if (PLAYER.x + PLAYER.width > obstacle.x + 4 && PLAYER.x < obstacle.x + obstacle.width - 4) {
        player.feetY = obstacle.top;
      } else {
        player.grounded = false;
        player.vy = 0;
        player.onTop = null;
      }
    }
    if (player.grounded) player.runCycle += dt * state.speed * 0.055;
    if (player.invulnT > 0) player.invulnT -= dt;

    // Spawn ahead, recycle behind.
    if (state.distancePx + FIELD.width > state.nextSpawnPx) {
      spawnPattern();
      const gap = range(random, 380, 640) * (1 + state.distanceM / 2400);
      state.nextSpawnPx = state.distancePx + FIELD.width + gap;
    }
    for (const obstacle of state.obstacles) {
      obstacle.x -= dx;
      obstacle.swing += obstacle.swingSpeed * dt;
      if (!obstacle.passed && obstacle.x + obstacle.width < PLAYER.x) {
        obstacle.passed = true;
        state.bonus += 5;
      }
    }
    state.obstacles = state.obstacles.filter((o) => o.x + o.width > -160);
    for (const pickup of state.pickups) {
      pickup.x -= dx;
      pickup.y += Math.sin(state.time * 3 + pickup.x * 0.01) * 0.3;
    }
    state.pickups = state.pickups.filter((p) => !p.taken && p.x > -60);

    // Pickups: corn and golden feathers.
    const box = playerBox();
    for (const pickup of state.pickups) {
      if (pickup.taken) continue;
      const size = PICKUP.cornSize;
      if (box.x < pickup.x + size && box.x + box.width > pickup.x - size && box.y < pickup.y + size && box.y + box.height > pickup.y - size) {
        pickup.taken = true;
        if (pickup.kind === 'corn') {
          state.bonus += PICKUP.cornPoints;
          events |= EVENT_CORN;
          burst(pickup.x, pickup.y, '#f2c94c', 8);
        } else {
          state.bonus += PICKUP.featherPoints;
          events |= EVENT_FEATHER;
          burst(pickup.x, pickup.y, '#ffd94d', 14);
        }
      }
    }

    // Hits: one obstacle costs a life and lets the farmer close in.
    if (!attract && player.invulnT <= 0) {
      for (const obstacle of state.obstacles) {
        if (hitObstacle(obstacle)) {
          state.lives -= 1;
          state.threat = Math.min(THREAT.caughtAt, state.threat + THREAT.perHit);
          player.invulnT = PLAYER.invulnerableSeconds;
          events |= EVENT_HIT;
          burst(PLAYER.x + 40, player.feetY - 40, '#8a5230', 16);
          break;
        }
      }
    }
    if (state.threat > 0 && state.phase === PHASE_PLAY) {
      state.threat = Math.max(0, state.threat - THREAT.decayPerSecond * dt);
    }

    // Particles fall and fade.
    for (const particle of state.particles) {
      particle.age += dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 500 * dt;
    }
    state.particles = state.particles.filter((p) => p.age < p.life);

    // Caught or escaped.
    if (!attract && state.phase === PHASE_PLAY) {
      if (state.lives <= 0 || state.threat >= THREAT.caughtAt) {
        state.phase = PHASE_CAUGHT;
        events |= EVENT_OVER;
      } else if (state.distanceM >= WIN_DISTANCE_M) {
        state.phase = PHASE_ESCAPED;
        state.bonus += 500;
        events |= EVENT_WIN | EVENT_OVER;
      }
    }
    // The score is distance plus everything collected and cleared: recomputed here
    // so a bonus is never wiped out by the next step's distance update.
    state.score = Math.floor(state.distanceM) + state.bonus;
    return events;
  }

  return {
    // A getter: reset() swaps the state object, and the renderer must always see
    // the current one, never the object this world started with.
    get state() {
      return state;
    },
    reset,
    step,
    start() {
      state.phase = PHASE_PLAY;
    },
    phases: { PHASE_TITLE, PHASE_PLAY, PHASE_CAUGHT, PHASE_ESCAPED },
    events: { EVENT_NONE, EVENT_JUMP, EVENT_CORN, EVENT_FEATHER, EVENT_HIT, EVENT_OVER, EVENT_WIN },
  };
}
