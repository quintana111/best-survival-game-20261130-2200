// Emberwild boot: one canvas, one loop. With ?shot=day|dusk|night|dawn in the
// URL the game stages that scene deterministically and draws a single frame
// (that is how the screenshots are taken); without it, it plays live.
import { CANVAS } from './config.js';
import { createWorld, step } from './world.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { createInput } from './input.js';
import { playEvent, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
canvas.width = CANVAS.width;
canvas.height = CANVAS.height;
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;

function announce(text) {
  if (status) status.textContent = text;
}

if (shot) {
  // Screenshot mode: a fixed scene, one frame, no loop, no audio.
  const { world, screen } = stageShot(shot, seed);
  render(ctx, world, screen);
  announce(`Emberwild screenshot scene: ${shot}`);
} else {
  // Live mode: title, play, game over, restart.
  const world = createWorld((Date.now() % 2147483647) | 0);
  const input = createInput(canvas);
  let screen = 'title';
  let last = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (screen === 'title') {
      if (input.takePressed('enter') || input.takeClick()) {
        world.started = true;
        screen = 'play';
        unlockAudio();
        announce('Emberwild started. Gather wood and stone, build a campfire before dark.');
      }
    } else if (screen === 'play') {
      if (input.takePressed('p')) {
        world.paused = !world.paused;
        announce(world.paused ? 'Paused.' : 'Resumed.');
      }
      if (!world.paused) {
        const move = input.move();
        const mouse = input.mouse();
        const cam = { x: 0, y: 0 };
        // Aim in world coordinates: the camera follows the player.
        const camX = Math.max(0, Math.min(1600 - CANVAS.width, world.player.x - CANVAS.width / 2));
        const camY = Math.max(0, Math.min(1000 - CANVAS.height, world.player.y - CANVAS.height / 2));
        cam.x = camX;
        cam.y = camY;
        const events = step(world, dt, {
          mx: move.mx,
          my: move.my,
          use: input.takeClick() || input.takePressed(' '),
          eat: input.takePressed('e'),
          craftFire: input.takePressed('1'),
          craftWall: input.takePressed('2'),
          aimX: mouse.x + cam.x,
          aimY: mouse.y + cam.y,
        });
        void events;
        for (const e of world.events) playEvent(e);
        if (world.over) {
          screen = 'over';
          announce(`Game over. You survived ${world.day - 1} days with a score of ${world.score}. Press R to try again.`);
        }
      }
    } else if (screen === 'over') {
      if (input.takePressed('r')) {
        const fresh = createWorld((Date.now() % 2147483647) | 0);
        Object.assign(world, fresh);
        world.started = true;
        screen = 'play';
      }
    }
    render(ctx, world, screen);
    requestAnimationFrame(frame);
  }
  render(ctx, world, 'title');
  requestAnimationFrame(frame);
}
