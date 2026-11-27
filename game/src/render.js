// Every pixel of Turkey Run, drawn in code: the autumn farmyard, the barn, the kitchen,
// the turkey, the farmer, the oven and the knives, the HUD and the menus. Nothing is
// loaded from a file, so the game plays with the network off.
import { FARMER, PALETTE, PLAYER, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN, VIEW } from './config.js';
import { farmerAlert } from './farmer.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const scaleX = canvas.width / VIEW.width;
  const scaleY = canvas.height / VIEW.height;

  function drawFloor(stage) {
    if (stage.floor === 'farmyard') {
      ctx.fillStyle = PALETTE.grass;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.fillStyle = PALETTE.grassDark;
      for (let i = 0; i < 40; i += 1) {
        const x = (i * 173) % VIEW.width;
        const y = (i * 97) % VIEW.height;
        ellipse(ctx, x, y, 26, 10);
      }
      // A dirt path from the start to the exit gate.
      ctx.fillStyle = PALETTE.dirt;
      ctx.fillRect(0, 330, VIEW.width, 60);
      ctx.fillStyle = '#a06a33';
      for (let i = 0; i < 24; i += 1) ellipse(ctx, 40 + i * 54, 360 + ((i * 37) % 20) - 10, 14, 5);
      // Autumn leaves scattered about.
      const leaves = ['#d35400', '#e67e22', '#c0392b', '#f39c12'];
      for (let i = 0; i < 26; i += 1) {
        ctx.fillStyle = leaves[i % leaves.length];
        const x = (i * 211 + 60) % VIEW.width;
        const y = (i * 131 + 40) % VIEW.height;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate((i * 0.7) % 3);
        ctx.fillRect(-6, -3, 12, 6);
        ctx.restore();
      }
    } else if (stage.floor === 'barn') {
      ctx.fillStyle = '#a97a45';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.fillStyle = '#96683a';
      for (let y = 0; y < VIEW.height; y += 72) ctx.fillRect(0, y, VIEW.width, 6);
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      for (let x = 0; x < VIEW.width; x += 160) ctx.fillRect(x, 0, 4, VIEW.height);
      // Straw on the floor.
      ctx.strokeStyle = '#d9b96a';
      ctx.lineWidth = 2;
      for (let i = 0; i < 30; i += 1) {
        const x = (i * 149 + 30) % VIEW.width;
        const y = (i * 113 + 70) % VIEW.height;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 14, y + 4);
        ctx.stroke();
      }
    } else {
      // Kitchen: chequered tiles, a counter along the top, a rug by the oven.
      for (let y = 0; y < VIEW.height; y += 72) {
        for (let x = 0; x < VIEW.width; x += 72) {
          ctx.fillStyle = ((x + y) / 72) % 2 === 0 ? PALETTE.tile : PALETTE.tileDark;
          ctx.fillRect(x, y, 72, 72);
        }
      }
      ctx.fillStyle = '#8a6b4a';
      ctx.fillRect(0, 0, VIEW.width, 34);
      ctx.fillStyle = '#6e5238';
      ctx.fillRect(0, 34, VIEW.width, 8);
      ctx.fillStyle = '#b03a2e';
      rr(ctx, 500, 560, 220, 110, 14);
      ctx.fill();
      ctx.fillStyle = '#d98880';
      rr(ctx, 516, 576, 188, 78, 10);
      ctx.fill();
    }
  }

  function drawFence(o) {
    ctx.fillStyle = PALETTE.wood;
    const horizontal = o.w > o.h;
    const n = Math.max(2, Math.floor((horizontal ? o.w : o.h) / 44));
    for (let i = 0; i <= n; i += 1) {
      const px = horizontal ? o.x + (i * o.w) / n - 4 : o.x + o.w / 2 - 4;
      const py = horizontal ? o.y + o.h / 2 - 12 : o.y + (i * o.h) / n - 4;
      ctx.fillRect(px, py, horizontal ? 8 : 8, horizontal ? 24 : 8);
      if (!horizontal) ctx.fillRect(px, py, 8, 8);
    }
    ctx.fillStyle = PALETTE.woodLight;
    if (horizontal) {
      ctx.fillRect(o.x, o.y + 2, o.w, 5);
      ctx.fillRect(o.x, o.y + o.h - 7, o.w, 5);
    } else {
      ctx.fillRect(o.x + 2, o.y, 5, o.h);
      ctx.fillRect(o.x + o.w - 7, o.y, 5, o.h);
    }
  }

  function drawHay(o) {
    ctx.fillStyle = PALETTE.hayDark;
    rr(ctx, o.x, o.y, o.w, o.h, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.hay;
    rr(ctx, o.x + 4, o.y + 4, o.w - 8, o.h - 8, 10);
    ctx.fill();
    ctx.strokeStyle = '#a67c1e';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      const y = o.y + 12 + i * 11;
      ctx.beginPath();
      ctx.moveTo(o.x + 10, y);
      ctx.lineTo(o.x + o.w - 10, y + 4);
      ctx.stroke();
    }
  }

  function drawCrate(o) {
    ctx.fillStyle = '#a9743f';
    ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.strokeStyle = '#7a4a21';
    ctx.lineWidth = 4;
    ctx.strokeRect(o.x + 3, o.y + 3, o.w - 6, o.h - 6);
    ctx.beginPath();
    ctx.moveTo(o.x, o.y);
    ctx.lineTo(o.x + o.w, o.y + o.h);
    ctx.moveTo(o.x + o.w, o.y);
    ctx.lineTo(o.x, o.y + o.h);
    ctx.stroke();
  }

  function drawOven(o, time) {
    const glow = 0.55 + 0.35 * Math.sin(time * 5);
    ctx.fillStyle = PALETTE.oven;
    rr(ctx, o.x, o.y, o.w, o.h, 10);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 122, 26, ${glow})`;
    rr(ctx, o.x + 16, o.y + 26, o.w - 32, o.h - 52, 8);
    ctx.fill();
    ctx.fillStyle = '#2b2826';
    rr(ctx, o.x + 26, o.y + 36, o.w - 52, o.h - 72, 6);
    ctx.fill();
    // The glow spills onto the floor: step in and you roast.
    ctx.fillStyle = `rgba(255, 122, 26, ${0.16 + 0.1 * Math.sin(time * 5)})`;
    ctx.fillRect(o.x - 26, o.y - 14, 26, o.h + 28);
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OVEN', o.x + o.w / 2, o.y + 20);
    ctx.fillStyle = '#ffb37a';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('HOT!', o.x + o.w / 2, o.y + o.h - 8);
  }

  function drawExit(exit, time) {
    const pulse = 0.7 + 0.3 * Math.sin(time * 4);
    ctx.fillStyle = `rgba(78, 122, 46, ${0.35 + 0.25 * pulse})`;
    ctx.fillRect(exit.x - 14, exit.y - 10, exit.w + 14, exit.h + 20);
    ctx.fillStyle = '#3d6b22';
    ctx.fillRect(exit.x, exit.y, 10, exit.h);
    ctx.fillStyle = '#5da32e';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(exit.x + 34, exit.y + exit.h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('EXIT → WOODS', 0, 5);
    ctx.restore();
    // A little arrow beckoning the turkey on.
    ctx.fillStyle = '#fff3d6';
    const ax = exit.x - 34 + Math.sin(time * 4) * 5;
    ctx.beginPath();
    ctx.moveTo(ax, exit.y + exit.h / 2 - 12);
    ctx.lineTo(ax + 18, exit.y + exit.h / 2);
    ctx.lineTo(ax, exit.y + exit.h / 2 + 12);
    ctx.closePath();
    ctx.fill();
  }

  function drawCorn(c, time) {
    const bob = Math.sin(c.bob + time) * 3;
    ctx.save();
    ctx.translate(c.x, c.y + bob);
    ctx.fillStyle = '#ffd23e';
    ellipse(ctx, 0, 0, 11, 15);
    ctx.fillStyle = '#f39c12';
    for (let i = -2; i <= 2; i += 1) {
      ctx.fillRect(i * 4 - 1, -11, 2, 22);
    }
    ctx.fillStyle = '#4e7a2e';
    ctx.beginPath();
    ctx.moveTo(-4, -14);
    ctx.lineTo(0, -24);
    ctx.lineTo(4, -14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawFeather(f, time) {
    const bob = Math.sin(time * 2 + f.x) * 4;
    ctx.save();
    ctx.translate(f.x, f.y + bob);
    ctx.rotate(Math.sin(time * 1.5) * 0.2);
    ctx.fillStyle = '#fff3d6';
    ellipse(ctx, 0, 0, 8, 16);
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(0, 16);
    ctx.stroke();
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.arc(0, -18, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawKnife(x, y, angle, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#dfe6e9';
    ctx.beginPath();
    ctx.moveTo(16, -4);
    ctx.lineTo(-14, -4);
    ctx.lineTo(-20, 0);
    ctx.lineTo(-14, 4);
    ctx.lineTo(16, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5a3418';
    ctx.fillRect(-26, -5, 12, 10);
    ctx.restore();
  }

  /** The turkey: a plump brown bird with a fan tail, red wattle and worried eyes. */
  function drawTurkey(t, hidden, time) {
    ctx.save();
    ctx.translate(t.x, t.y);
    if (hidden) ctx.globalAlpha = 0.45;
    const bob = t.moving ? Math.sin(time * 14) * 2 : Math.sin(time * 3) * 1;
    // Tail fan.
    ctx.fillStyle = '#7a4a21';
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.rotate((i * 0.42) - (t.dir > 0 ? 0 : 0));
      ellipse(ctx, -t.dir * 16, -6, 7, 18);
      ctx.restore();
    }
    ctx.fillStyle = '#a06a33';
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.rotate(i * 0.42);
      ellipse(ctx, -t.dir * 13, -4, 5, 14);
      ctx.restore();
    }
    // Legs.
    ctx.strokeStyle = '#e67e22';
    ctx.lineWidth = 3;
    const step = t.moving ? Math.sin(time * 16) * 5 : 0;
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(-6 + step, 20);
    ctx.moveTo(6, 12);
    ctx.lineTo(6 - step, 20);
    ctx.stroke();
    // Body.
    ctx.fillStyle = '#8a5a2b';
    ellipse(ctx, 0, 0 + bob, 22, 17);
    ctx.fillStyle = '#a9743f';
    ellipse(ctx, 2, 2 + bob, 17, 12);
    // Wing.
    ctx.fillStyle = '#6e4420';
    ellipse(ctx, -t.dir * 4, 2 + bob, 11, 7);
    // Head.
    ctx.fillStyle = '#8a5a2b';
    ellipse(ctx, t.dir * 16, -16 + bob, 10, 10);
    ctx.fillStyle = '#c0392b';
    ellipse(ctx, t.dir * 20, -6 + bob, 4, 7);
    // Beak + eye.
    ctx.fillStyle = '#f39c12';
    ctx.beginPath();
    ctx.moveTo(t.dir * 22, -18 + bob);
    ctx.lineTo(t.dir * 32, -14 + bob);
    ctx.lineTo(t.dir * 22, -11 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(t.dir * 18, -19 + bob, 2.4, 0, Math.PI * 2);
    ctx.fill();
    // A dash leaves a little feather puff.
    if (t.dashLeft > 0) {
      ctx.fillStyle = 'rgba(255,243,214,0.8)';
      ellipse(ctx, -t.dir * 24, 0, 8, 5);
    }
    ctx.restore();
  }

  /** The farmer: overalls, straw hat, beard, and a very determined walk. */
  function drawFarmer(f, time) {
    ctx.save();
    ctx.translate(f.x, f.y);
    const walk = f.state === 'patrol' ? Math.sin(time * 6) * 3 : Math.sin(time * 12) * 4;
    // Legs.
    ctx.strokeStyle = '#2e4053';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-7, 8);
    ctx.lineTo(-7 + walk, 24);
    ctx.moveTo(7, 8);
    ctx.lineTo(7 - walk, 24);
    ctx.stroke();
    // Body: blue overalls over a red checked shirt.
    ctx.fillStyle = '#c0392b';
    rr(ctx, -18, -12, 36, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#2e5fa3';
    rr(ctx, -15, -2, 30, 18, 6);
    ctx.fill();
    ctx.fillStyle = '#f4d03f';
    ctx.fillRect(-15, -2, 30, 4);
    // Arms.
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-16, -6);
    ctx.lineTo(-24, 6 + walk * 0.5);
    ctx.moveTo(16, -6);
    ctx.lineTo(24, 6 - walk * 0.5);
    ctx.stroke();
    // Head + beard + hat.
    ctx.fillStyle = '#f5c99b';
    ellipse(ctx, 0, -22, 12, 12);
    ctx.fillStyle = '#e8e8e8';
    ellipse(ctx, 0, -13, 11, 7);
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(f.dir * 5, -25, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8b64c';
    ellipse(ctx, 0, -30, 17, 5);
    ctx.fillRect(-10, -42, 20, 12);
    // The carving knife in his hand while he hunts.
    if (f.state === 'chase' || f.state === 'corner' || f.throwAnim > 0) {
      drawKnife(26, 8, f.throwAnim > 0 ? -0.9 : 0.5, 1.1);
    }
    // Alert marks: "!" when chasing, "?" while searching, "Zzz" while catching his breath.
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    if (f.state === 'chase' || f.state === 'corner') {
      ctx.fillStyle = '#c0392b';
      ctx.fillText('!', 0, -52 - Math.sin(time * 8) * 3);
    } else if (f.state === 'search') {
      ctx.fillStyle = '#fff3d6';
      ctx.fillText('?', 0, -52);
    } else if (f.state === 'breath') {
      ctx.fillStyle = '#aed6f1';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText('huff…', 26, -46);
    }
    ctx.restore();
  }

  function drawHud(world, screen) {
    const alert = farmerAlert(world.farmer);
    ctx.fillStyle = 'rgba(40, 20, 8, 0.82)';
    rr(ctx, 12, 10, VIEW.width - 24, 54, 12);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(`SCORE ${Math.round(world.score)}`, 28, 38);
    // Distance: a progress bar to the exit, with the stage on it.
    const barX = 260;
    const barW = 380;
    const prog = Math.min(1, (world.stageIndex * 120 + world.bestDistance) / 360);
    ctx.fillStyle = '#3d2b16';
    rr(ctx, barX, 24, barW, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#5da32e';
    rr(ctx, barX, 24, barW * prog, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(`${world.stage.name} · ${Math.round(world.distance)}m`, barX, 54);
    // Lives as hearts.
    for (let i = 0; i < PLAYER.lives; i += 1) {
      const hx = 700 + i * 34;
      ctx.fillStyle = i < world.lives ? '#e74c3c' : 'rgba(255,255,255,0.25)';
      ctx.font = '22px system-ui, sans-serif';
      ctx.fillText('♥', hx, 38);
    }
    // Combo.
    if (world.combo > 1) {
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText(`COMBO ×${world.combo}`, 820, 38);
    }
    // Farmer alert meter.
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('FARMER', 1000, 28);
    ctx.fillStyle = '#3d2b16';
    rr(ctx, 1000, 36, 180, 12, 6);
    ctx.fill();
    ctx.fillStyle = alert > 0.8 ? '#c0392b' : alert > 0.4 ? '#e67e22' : '#5da32e';
    rr(ctx, 1000, 36, 180 * alert, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(world.farmer.state === 'corner' ? 'CORNERED!' : world.farmer.state === 'chase' ? 'SPOTTED!' : world.farmer.state === 'search' ? 'SEARCHING…' : world.farmer.state === 'breath' ? 'HE’S WINDED!' : 'CALM', 1000, 58);
    ctx.fillStyle = 'rgba(255,243,214,0.75)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('WASD/arrows or click to move · SHIFT dash · P pause · M mute', VIEW.width - 28, 96);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    if (screen === SCREEN_PLAY && world.turkeyHidden) {
      ctx.fillStyle = 'rgba(78, 122, 46, 0.9)';
      rr(ctx, VIEW.width / 2 - 150, 78, 300, 30, 15);
      ctx.fill();
      ctx.fillStyle = '#fff3d6';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HIDDEN IN THE HAY — he can’t see you', VIEW.width / 2, 98);
      ctx.textAlign = 'left';
    }
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(40, 20, 8, 0.88)';
    rr(ctx, x, y, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = '#e8b64c';
    ctx.lineWidth = 3;
    rr(ctx, x, y, w, h, 18);
    ctx.stroke();
  }

  function drawTitle(world, best) {
    ctx.fillStyle = 'rgba(60, 30, 5, 0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(290, 92, 700, 536);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8b64c';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('TURKEY RUN', VIEW.width / 2, 180);
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('Escape Thanksgiving!', VIEW.width / 2, 222);
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillStyle = '#f7c873';
    ctx.fillText('The farmer wants you for dinner. Run the farmyard,', VIEW.width / 2, 262);
    ctx.fillText('sneak through the barn, and slip past the kitchen oven', VIEW.width / 2, 288);
    ctx.fillText('to reach the woods — alive.', VIEW.width / 2, 314);
    // A big turkey posing under the title.
    ctx.save();
    ctx.translate(VIEW.width / 2, 400);
    ctx.scale(2.1, 2.1);
    drawTurkey({ x: 0, y: 0, dir: 1, moving: false, dashLeft: 0 }, false, 1.2);
    ctx.restore();
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText('WASD / arrows or CLICK to run · SHIFT to dash', VIEW.width / 2, 486);
    ctx.fillText('Hide in the hay · Eat corn for combos · Grab a feather to lose him', VIEW.width / 2, 514);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('Press SPACE or CLICK to start', VIEW.width / 2, 560);
    if (best > 0) {
      ctx.fillStyle = '#fff3d6';
      ctx.font = '16px system-ui, sans-serif';
      ctx.fillText(`Best score: ${best}`, VIEW.width / 2, 596);
    }
    ctx.textAlign = 'left';
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(40, 20, 8, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(440, 280, 400, 160);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillText('PAUSED', VIEW.width / 2, 340);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Press P or click to keep running', VIEW.width / 2, 386);
    ctx.textAlign = 'left';
  }

  function drawStats(world, y) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(`Score ${Math.round(world.score)}   ·   Distance ${Math.round(world.distance)}m   ·   Time ${Math.round(world.time)}s`, VIEW.width / 2, y);
    ctx.textAlign = 'left';
  }

  function drawOver(world) {
    ctx.fillStyle = 'rgba(60, 10, 5, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(330, 150, 620, 420);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e74c3c';
    ctx.font = 'bold 58px system-ui, sans-serif';
    ctx.fillText('CAUGHT!', VIEW.width / 2, 230);
    ctx.fillStyle = '#fff3d6';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('The farmer got you — dinner is served.', VIEW.width / 2, 272);
    ctx.fillText('He was faster than you thought, wasn’t he?', VIEW.width / 2, 300);
    // The farmer, triumphant, holding a (very worried) turkey.
    ctx.save();
    ctx.translate(VIEW.width / 2, 400);
    ctx.scale(1.6, 1.6);
    drawFarmer({ x: 0, y: 0, dir: 1, state: 'patrol', throwAnim: 0 }, 1.5);
    drawTurkey({ x: 34, y: 6, dir: -1, moving: false, dashLeft: 0 }, false, 1.5);
    ctx.restore();
    drawStats(world, 500);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('Press SPACE or CLICK to run again', VIEW.width / 2, 540);
    ctx.textAlign = 'left';
  }

  function drawWin(world) {
    ctx.fillStyle = 'rgba(20, 50, 10, 0.5)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(330, 150, 620, 420);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#5da32e';
    ctx.font = 'bold 58px system-ui, sans-serif';
    ctx.fillText('ESCAPED!', VIEW.width / 2, 230);
    ctx.fillStyle = '#fff3d6';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('You slipped past the oven, out the gate,', VIEW.width / 2, 272);
    ctx.fillText('and into the woods. No dinner tonight!', VIEW.width / 2, 300);
    ctx.save();
    ctx.translate(VIEW.width / 2, 400);
    ctx.scale(2.1, 2.1);
    drawTurkey({ x: 0, y: 0, dir: 1, moving: true, dashLeft: 0 }, false, 1.8);
    ctx.restore();
    drawStats(world, 500);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('Press SPACE or CLICK to run again', VIEW.width / 2, 540);
    ctx.textAlign = 'left';
  }

  return {
    draw(world, screen, best) {
      const time = world.time;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      if (world.shake > 0) {
        ctx.translate((Math.random() - 0.5) * world.shake * 14, (Math.random() - 0.5) * world.shake * 14);
      }
      ctx.scale(scaleX, scaleY);
      drawFloor(world.stage);
      for (const o of world.obstacles) {
        if (o.kind === 'fence') drawFence(o);
        else if (o.kind === 'hay') drawHay(o);
        else if (o.kind === 'crate') drawCrate(o);
        else if (o.kind === 'oven') drawOven(o, time);
      }
      drawExit(world.exit, time);
      for (const c of world.corns) if (!c.taken) drawCorn(c, time);
      for (const f of world.feathers) if (!f.taken) drawFeather(f, time);
      for (const fk of world.floorKnives) drawKnife(fk.x, fk.y, fk.angle, 1.15);
      for (const k of world.knives) drawKnife(k.x, k.y, k.angle, 1);
      // Particles under the characters.
      for (const p of world.particles) {
        ctx.globalAlpha = Math.max(0, p.life * 2);
        ctx.fillStyle = p.color;
        ellipse(ctx, p.x, p.y, 4, 4);
      }
      ctx.globalAlpha = 1;
      drawFarmer(world.farmer, time);
      // The turkey hides under the hay it stands in: draw the hay again over it.
      drawTurkey(world.turkey, world.turkeyHidden, time);
      if (world.turkeyHidden) {
        for (const o of world.obstacles) {
          if (o.kind === 'hay' && world.turkey.x > o.x && world.turkey.x < o.x + o.w && world.turkey.y > o.y && world.turkey.y < o.y + o.h) {
            ctx.globalAlpha = 0.55;
            drawHay(o);
            ctx.globalAlpha = 1;
          }
        }
      }
      if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(world, screen);
      if (screen === SCREEN_TITLE) drawTitle(world, best);
      else if (screen === SCREEN_PAUSED) drawPaused();
      else if (screen === SCREEN_OVER) drawOver(world);
      else if (screen === SCREEN_WIN) drawWin(world);
      // A red flash on being spotted or hit.
      if (world.flash > 0) {
        ctx.fillStyle = `rgba(192, 57, 43, ${Math.min(0.28, world.flash)})`;
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      }
      ctx.restore();
    },
  };
}
