// Emberwild renderer: everything the player sees, drawn on one canvas.
// The HUD is canvas-drawn too, so a screenshot shows exactly what a player
// sees — health and hunger, the day clock, the inventory and the toasts.
import { CANVAS, COLORS, DAY_LENGTH, FIRE, PHASES, PLAYER, WALL, WORLD } from './config.js';
import { cameraFor, darkness, dayFraction, phaseOf } from './world.js';

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 12, 8, 0.72)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, Math.max(0, (w - 4) * Math.min(1, Math.max(0, frac))), h - 4, (h - 4) / 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 10, y + h / 2 + 0.5);
  ctx.restore();
}

function drawGround(ctx, world, cam) {
  ctx.fillStyle = COLORS.grass;
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  // Mown patches and dirt clearings, fixed by world position.
  for (let gx = 0; gx < WORLD.width; gx += 160) {
    for (let gy = 0; gy < WORLD.height; gy += 160) {
      const hash = ((gx * 31 + gy * 17) % 5 + 5) % 5;
      if (hash === 0) {
        ctx.fillStyle = COLORS.grassDark;
        ctx.fillRect(gx - cam.x, gy - cam.y, 160, 160);
      } else if (hash === 4) {
        ctx.fillStyle = COLORS.grassLight;
        ctx.fillRect(gx - cam.x, gy - cam.y, 160, 160);
      }
    }
  }
  // The pond, deep in the middle and bright at its rim.
  const pond = world.pond;
  ctx.fillStyle = COLORS.pondDeep;
  ctx.beginPath();
  ctx.ellipse(pond.x - cam.x, pond.y - cam.y, pond.rx, pond.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.pond;
  ctx.beginPath();
  ctx.ellipse(pond.x - cam.x, pond.y - cam.y, pond.rx - 14, pond.ry - 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(pond.x - cam.x, pond.y - cam.y, pond.rx - 34, pond.ry - 24, 0, 0.3, 2.2);
  ctx.stroke();
  // Grass tufts and wildflowers.
  for (const t of world.tufts) {
    const x = t.x - cam.x;
    const y = t.y - cam.y;
    if (x < -20 || x > CANVAS.width + 20 || y < -20 || y > CANVAS.height + 20) continue;
    ctx.strokeStyle = t.kind === 'flower' ? '#3f7a2e' : '#4c8a3a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 3, y - 8);
    ctx.moveTo(x + 2, y);
    ctx.lineTo(x + 4, y - 9);
    ctx.stroke();
  }
  for (const f of world.flowers) {
    const x = f.x - cam.x;
    const y = f.y - cam.y;
    if (x < -10 || x > CANVAS.width + 10 || y < -10 || y > CANVAS.height + 10) continue;
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTrees(ctx, world, cam) {
  for (const t of world.trees) {
    const x = t.x - cam.x + (t.shake > 0 ? Math.sin(world.time * 40) * 3 : 0);
    const y = t.y - cam.y;
    if (x < -60 || x > CANVAS.width + 60 || y < -80 || y > CANVAS.height + 60) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(x, y + 8, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.trunk;
    ctx.fillRect(x - 4, y - 6, 8, 16);
    if (t.kind === 'pine') {
      ctx.fillStyle = COLORS.pineDark;
      ctx.beginPath();
      ctx.moveTo(x, y - 58);
      ctx.lineTo(x - 24, y - 6);
      ctx.lineTo(x + 24, y - 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = COLORS.pine;
      ctx.beginPath();
      ctx.moveTo(x, y - 48);
      ctx.lineTo(x - 19, y - 6);
      ctx.lineTo(x + 19, y - 6);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = COLORS.oakDark;
      ctx.beginPath();
      ctx.arc(x, y - 26, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLORS.oak;
      ctx.beginPath();
      ctx.arc(x - 8, y - 30, 16, 0, Math.PI * 2);
      ctx.arc(x + 10, y - 32, 15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.arc(x - 8, y - 34, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRocksAndBushes(ctx, world, cam) {
  for (const r of world.rocks) {
    const x = r.x - cam.x;
    const y = r.y - cam.y;
    if (x < -40 || x > CANVAS.width + 40 || y < -40 || y > CANVAS.height + 40) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(x, y + 8, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.rockDark;
    ctx.beginPath();
    ctx.moveTo(x - 16, y + 6);
    ctx.lineTo(x - 10, y - 12);
    ctx.lineTo(x + 8, y - 14);
    ctx.lineTo(x + 17, y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLORS.rock;
    ctx.beginPath();
    ctx.moveTo(x - 12, y + 4);
    ctx.lineTo(x - 8, y - 9);
    ctx.lineTo(x + 7, y - 11);
    ctx.lineTo(x + 13, y + 2);
    ctx.closePath();
    ctx.fill();
  }
  for (const b of world.bushes) {
    const x = b.x - cam.x;
    const y = b.y - cam.y;
    if (x < -40 || x > CANVAS.width + 40 || y < -40 || y > CANVAS.height + 40) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3d7030';
    ctx.beginPath();
    ctx.arc(x, y - 4, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4c8a3a';
    ctx.beginPath();
    ctx.arc(x - 6, y - 8, 10, 0, Math.PI * 2);
    ctx.arc(x + 7, y - 9, 9, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < b.berries; i += 1) {
      const a = (i / 3) * Math.PI * 2 + 0.6;
      ctx.fillStyle = COLORS.berry;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 9, y - 6 + Math.sin(a) * 6, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWalls(ctx, world, cam) {
  for (const w of world.walls) {
    const x = w.x - cam.x;
    const y = w.y - cam.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(w.angle);
    ctx.fillStyle = w.hp < 15 ? '#8a5a34' : '#a4763f';
    for (let i = -2; i <= 2; i += 1) {
      const px = i * 13;
      ctx.beginPath();
      ctx.moveTo(px - 5, 8);
      ctx.lineTo(px - 5, -10);
      ctx.lineTo(px, -20);
      ctx.lineTo(px + 5, -10);
      ctx.lineTo(px + 5, 8);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawFires(ctx, world, cam, time) {
  for (const f of world.fires) {
    const x = f.x - cam.x;
    const y = f.y - cam.y;
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(x, y + 10, 26, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Stone ring.
    ctx.fillStyle = COLORS.rockDark;
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 20, y + Math.sin(a) * 12, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Logs.
    ctx.strokeStyle = COLORS.trunk;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x - 12, y + 6);
    ctx.lineTo(x + 12, y - 2);
    ctx.moveTo(x + 12, y + 6);
    ctx.lineTo(x - 12, y - 2);
    ctx.stroke();
    // Flame: three flickering tongues.
    const flick = Math.sin(time * 9 + f.x) * 3;
    for (const [size, color] of [[26, COLORS.fireEdge], [18, COLORS.fireMid], [10, COLORS.fireCore]]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x - size * 0.45, y + 4);
      ctx.quadraticCurveTo(x - size * 0.5, y - size * 0.7, x + flick * 0.4, y - size - flick);
      ctx.quadraticCurveTo(x + size * 0.5, y - size * 0.7, x + size * 0.45, y + 4);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawWolves(ctx, world, cam) {
  for (const w of world.wolves) {
    const x = w.x - cam.x;
    const y = w.y - cam.y;
    if (x < -60 || x > CANVAS.width + 60 || y < -60 || y > CANVAS.height + 60) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y + 10, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    const dir = w.x >= world.player.x ? -1 : 1;
    ctx.fillStyle = COLORS.wolfDark;
    ctx.beginPath();
    ctx.ellipse(x - dir * 16, y - 2, 10, 5, 0.3 * dir, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.wolf;
    ctx.beginPath();
    ctx.ellipse(x, y - 2, 18, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + dir * 16, y - 8, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + dir * 12, y - 15);
    ctx.lineTo(x + dir * 9, y - 24);
    ctx.lineTo(x + dir * 17, y - 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff4a3d';
    ctx.beginPath();
    ctx.arc(x + dir * 19, y - 10, 2.2, 0, Math.PI * 2);
    ctx.fill();
    // Wound marks show a wolf already hit once.
    if (w.hp < 2) {
      ctx.strokeStyle = '#c93a4e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 6, y - 8);
      ctx.lineTo(x + 2, y + 2);
      ctx.stroke();
    }
  }
}

function drawPlayer(ctx, world, cam) {
  const p = world.player;
  const x = p.x - cam.x;
  const y = p.y - cam.y;
  const bob = p.moving ? Math.sin(world.time * 12) * 2 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(x, y + 12, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = COLORS.playerCloak;
  ctx.beginPath();
  ctx.moveTo(x, y - 22 + bob);
  ctx.lineTo(x - 13, y + 10);
  ctx.lineTo(x + 13, y + 10);
  ctx.closePath();
  ctx.fill();
  // Hood and face.
  ctx.fillStyle = COLORS.playerHood;
  ctx.beginPath();
  ctx.arc(x, y - 20 + bob, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c89a';
  ctx.beginPath();
  ctx.arc(x + p.fx * 3, y - 19 + bob, 5.5, 0, Math.PI * 2);
  ctx.fill();
  // Axe, swung while gathering.
  const swing = Math.max(0, 1 - (world.time - p.swingAt) / PLAYER.swingCooldown);
  const axeAngle = Math.atan2(p.fy, p.fx) - 1.1 + swing * 1.9;
  ctx.save();
  ctx.translate(x, y - 6 + bob);
  ctx.rotate(axeAngle);
  ctx.strokeStyle = '#6b4a2e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(20, 0);
  ctx.stroke();
  ctx.fillStyle = '#c9c9d4';
  ctx.beginPath();
  ctx.moveTo(20, -7);
  ctx.lineTo(28, 0);
  ctx.lineTo(20, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, world, cam) {
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x - cam.x, pt.y - cam.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const f of world.floats) {
    ctx.globalAlpha = Math.min(1, f.life);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x - cam.x, f.y - cam.y);
  }
  ctx.globalAlpha = 1;
}

function drawLighting(ctx, world, cam) {
  const dark = darkness(world);
  if (dark <= 0.01 && world.fires.length === 0) return;
  ctx.save();
  ctx.fillStyle = `rgba(10, 16, 48, ${dark * 0.72})`;
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  // Campfire glow punches a warm hole in the dark.
  ctx.globalCompositeOperation = 'lighter';
  for (const f of world.fires) {
    const x = f.x - cam.x;
    const y = f.y - cam.y;
    const r = FIRE.lightRadius * (1 + Math.sin(world.time * 7 + f.x) * 0.04);
    const g = ctx.createRadialGradient(x, y, 10, x, y, r);
    g.addColorStop(0, 'rgba(255, 190, 80, 0.55)');
    g.addColorStop(0.5, 'rgba(255, 140, 40, 0.22)');
    g.addColorStop(1, 'rgba(255, 120, 30, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Fireflies drift after dusk.
  if (dark > 0.3) {
    ctx.fillStyle = '#ffe98a';
    for (let i = 0; i < 14; i += 1) {
      const fx = ((i * 197 + world.time * 12) % (WORLD.width + 100)) - 50 - cam.x;
      const fy = 120 + ((i * 131) % 420) + Math.sin(world.time * 1.4 + i) * 14 - cam.y;
      if (fx < 0 || fx > CANVAS.width || fy < 0 || fy > CANVAS.height) continue;
      ctx.globalAlpha = 0.4 + 0.4 * Math.sin(world.time * 3 + i * 2);
      ctx.beginPath();
      ctx.arc(fx, fy, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawHud(ctx, world) {
  const p = world.player;
  ctx.save();
  // Top-left: health and hunger.
  bar(ctx, 18, 16, 230, 22, p.health / PLAYER.maxHealth, '#d94a3e', `♥ ${Math.ceil(p.health)}`);
  bar(ctx, 18, 44, 230, 22, p.hunger / PLAYER.maxHunger, '#e8862e', `Hunger ${Math.ceil(p.hunger)}`);
  // Top-center: day and the sun/moon dial. The label sits above the dial
  // arc so the two never print on top of each other.
  const f = dayFraction(world);
  const phase = phaseOf(world);
  ctx.fillStyle = 'rgba(8, 12, 8, 0.72)';
  ctx.beginPath();
  ctx.roundRect(CANVAS.width / 2 - 130, 16, 260, 62, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Day ${world.day} — ${phase === 'day' ? '☀ Day' : phase === 'dusk' ? '🌇 Dusk' : phase === 'night' ? '☾ Night' : '🌅 Dawn'}`, CANVAS.width / 2, 36);
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(CANVAS.width / 2, 66, 13, Math.PI, 0);
  ctx.stroke();
  const dialA = Math.PI + f * Math.PI;
  const dx = CANVAS.width / 2 + Math.cos(dialA) * 13;
  const dy = 66 + Math.sin(dialA) * 13;
  ctx.fillStyle = phase === 'night' || phase === 'dusk' ? '#dfe6ff' : '#ffd23e';
  ctx.beginPath();
  ctx.arc(dx, dy, 5, 0, Math.PI * 2);
  ctx.fill();
  // Top-right: score.
  ctx.fillStyle = 'rgba(8, 12, 8, 0.72)';
  ctx.beginPath();
  ctx.roundRect(CANVAS.width - 168, 16, 150, 50, 12);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Score ${world.score}`, CANVAS.width - 93, 36);
  ctx.fillStyle = '#fff';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`Days ${world.day - 1} · Kills ${world.kills}`, CANVAS.width - 93, 56);
  // Bottom: inventory slots.
  const slots = [
    ['🪵 Wood', world.inv.wood, '#8a6b46'],
    ['🪨 Stone', world.inv.stone, '#9a9aa2'],
    ['🫐 Berry', world.inv.berry, '#c93a4e'],
    ['🍖 Meat', world.inv.meat, '#e8862e'],
  ];
  const slotW = 118;
  const totalW = slots.length * slotW + (slots.length - 1) * 10;
  let sx = (CANVAS.width - totalW) / 2;
  for (const [label, count, color] of slots) {
    ctx.fillStyle = 'rgba(8, 12, 8, 0.78)';
    ctx.beginPath();
    ctx.roundRect(sx, CANVAS.height - 58, slotW, 42, 10);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(sx + 18, CANVAS.height - 37, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${label.split(' ')[1]} ${count}`, sx + 32, CANVAS.height - 36);
    sx += slotW + 10;
  }
  // Craft hints, bottom-right. Short words only: emoji glyphs do not render
  // in every headless browser, so the costs are spelled out in plain text.
  ctx.fillStyle = 'rgba(8, 12, 8, 0.66)';
  ctx.beginPath();
  ctx.roundRect(CANVAS.width - 312, CANVAS.height - 104, 294, 36, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('1 Fire: 6 wood + 4 stone · 2 Wall: 5 wood · E: Eat', CANVAS.width - 165, CANVAS.height - 81);
  // Toasts, centre-top.
  ctx.textAlign = 'center';
  let ty = 84;
  for (const t of world.toasts) {
    ctx.globalAlpha = Math.min(1, t.life);
    ctx.fillStyle = 'rgba(8, 12, 8, 0.78)';
    const w = ctx.measureText(t.text).width + 28;
    ctx.beginPath();
    ctx.roundRect(CANVAS.width / 2 - w / 2, ty, w, 30, 9);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(t.text, CANVAS.width / 2, ty + 20);
    ty += 38;
  }
  ctx.globalAlpha = 1;
  // Low-health warning.
  if (p.health < 30 && !world.over) {
    ctx.fillStyle = `rgba(217, 40, 30, ${0.1 + 0.06 * Math.sin(world.time * 6)})`;
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  }
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 10, 6, 0.55)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('EMBERWILD', CANVAS.width / 2, 250);
  ctx.fillStyle = '#fff';
  ctx.font = '26px system-ui, sans-serif';
  ctx.fillText('Survive the Hollow Night', CANVAS.width / 2, 296);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#d8e8c8';
  ctx.fillText('Gather wood and stone by day. Build a campfire before dark.', CANVAS.width / 2, 352);
  ctx.fillText('Wolves hunt at night — firelight is the only safe place.', CANVAS.width / 2, 380);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('WASD move · Click / Space chop & gather · 1 campfire · 2 wall · E eat · P pause', CANVAS.width / 2, 440);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillText('Click or press Enter to begin', CANVAS.width / 2, 510);
  ctx.restore();
}

function drawGameOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 4, 4, 0.72)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6a5e';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText('THE HOLLOW NIGHT CLAIMS YOU', CANVAS.width / 2, 300);
  ctx.fillStyle = '#fff';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(`You survived ${world.day - 1} ${world.day - 1 === 1 ? 'day' : 'days'} · ${world.kills} wolves slain · Score ${world.score}`, CANVAS.width / 2, 352);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Press R to try again', CANVAS.width / 2, 420);
  ctx.restore();
}

/** Draw one frame. `screen` is title, play or over. */
export function render(ctx, world, screen) {
  const cam = cameraFor(world);
  ctx.clearRect(0, 0, CANVAS.width, CANVAS.height);
  drawGround(ctx, world, cam);
  drawRocksAndBushes(ctx, world, cam);
  drawTrees(ctx, world, cam);
  drawWalls(ctx, world, cam);
  drawFires(ctx, world, cam, world.time);
  drawWolves(ctx, world, cam);
  drawPlayer(ctx, world, cam);
  drawParticles(ctx, world, cam);
  drawLighting(ctx, world, cam);
  if (screen === 'play') drawHud(ctx, world);
  if (screen === 'title') drawTitle(ctx, world);
  if (screen === 'over') {
    drawHud(ctx, world);
    drawGameOver(ctx, world);
  }
}
