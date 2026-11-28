// The screenshot scenes behind ?shot=title|play|oven|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (jump the fence, hay and oven; slide under the swinging knife; chase the
// corn arc when it is safe), so the frame is what a short game really looks like and
// the same seed always gives the same frame.
import { FIELD, PLAYER, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 4;
const PLAY_SECONDS = 19;
const OVEN_SECONDS = 16;
const END_LIMIT_SECONDS = 300;
const SAMPLE = 1 / 30;

/** The next obstacle the turkey is about to meet, if any is close ahead. */
function nextObstacle(state) {
  let found = null;
  for (const obstacle of state.obstacles) {
    if (obstacle.x + obstacle.width < PLAYER.x - 10) continue;
    if (found === null || obstacle.x < found.x) found = obstacle;
  }
  return found;
}

/**
 * Steer one step. Every obstacle close ahead is considered, not just the nearest:
 * a knife anywhere in range means slide, and any fence, hay bale or oven in range
 * means jump. The jump is timed, not distanced: it starts when the obstacle is
 * `jumpTta` seconds away, so the jump's apex lands over the obstacle whatever the
 * run speed is. Where two obstacles want different moves, the one that arrives
 * first wins: sliding for a knife behind a fence would run the turkey into it.
 * A short `jumpTta` is a hurried player, and gets caught.
 */
function autopilot(state, jumpTta) {
  let best = null;
  for (const obstacle of state.obstacles) {
    if (obstacle.x + obstacle.width < PLAYER.x - 10) continue;
    // A swinging knife's blade wanders ±14 px: steer by where the blade is, not
    // where its rope hangs, and keep sliding until it has cleared the tail.
    const edge = obstacle.kind === 'knife' ? obstacle.x + Math.sin(obstacle.swing) * 14 : obstacle.x;
    const gap = edge - (PLAYER.x + PLAYER.width);
    const tta = gap / state.speed;
    let action = null;
    if (obstacle.kind === 'knife') {
      if (tta < 0.9 && gap > -125) action = 'slide';
    } else if (state.player.grounded && tta < jumpTta + (obstacle.kind === 'oven' ? 0.07 : 0) && tta > 0.07) {
      action = 'jump';
    }
    if (action !== null && (best === null || tta < best.tta)) best = { tta, action };
  }
  if (best === null) return { jump: false, slide: false };
  return best.action === 'slide' ? { jump: false, slide: true } : { jump: true, slide: false };
}

/**
 * Set `world` to the named scene (title, play, oven or end; any other name is title)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'oven' && name !== 'end') {
    world.state.phase = 'title';
    for (let index = 0; index < TITLE_SECONDS / STEP; index += 1) {
      world.step(STEP, false, false, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  world.start();
  if (name === 'play') {
    for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) {
      const move = autopilot(world.state, 0.38);
      world.step(STEP, move.jump, move.slide, false);
      if (world.state.phase !== 'play') break;
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'oven') {
    // Run until the turkey is mid-jump right over an oven, or riding on one's roof.
    for (let index = 0; index < OVEN_SECONDS / STEP; index += 1) {
      const move = autopilot(world.state, 0.38);
      world.step(STEP, move.jump, move.slide, false);
      if (world.state.phase !== 'play') break;
      const oven = world.state.obstacles.find(
        (o) => o.kind === 'oven' && o.x + o.width > PLAYER.x && o.x < PLAYER.x + PLAYER.width,
      );
      if (oven && (!world.state.player.grounded || world.state.player.onTop === oven)) break;
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  // The end scene: a hurried pilot that reacts late, so the farmer catches the turkey.
  for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
    const move = autopilot(world.state, 0.16);
    const events = world.step(STEP, move.jump, false, false);
    if (events & EVENT_OVER) break;
  }
  return { screen: SCREEN_OVER, best: world.state.score };
}
