/** Canvas renderer for the arena. */
import { BOT_RADIUS, COLLISION_PAUSE } from './engine.js';

const TILE_LIGHT = '#232946';
const TILE_DARK = '#1b2038';

/** Match the canvas backing store to its CSS size and pixel ratio. */
function fitCanvas(canvas) {
  const ratio = window.devicePixelRatio || 1;
  const width = Math.round(canvas.clientWidth * ratio);
  if (canvas.width !== width || canvas.height !== width) {
    canvas.width = width;
    canvas.height = width;
  }
  return width;
}

export function renderArena(canvas, match) {
  const ctx = canvas.getContext('2d');
  const width = fitCanvas(canvas);
  const tile = width / match.size;

  for (let row = 0; row < match.size; row += 1) {
    for (let col = 0; col < match.size; col += 1) {
      ctx.fillStyle = (row + col) % 2 === 0 ? TILE_LIGHT : TILE_DARK;
      ctx.fillRect(col * tile, row * tile, tile, tile);
    }
  }

  for (const bot of match.bots) {
    if (bot.alive) drawBot(ctx, bot, tile);
  }
}

function drawBot(ctx, bot, tile) {
  const x = bot.x * tile;
  const y = bot.y * tile;
  const r = BOT_RADIUS * tile;

  ctx.save();
  ctx.globalAlpha = bot.eliminated ? bot.pause / COLLISION_PAUSE : 1;

  // Collision flash ring.
  if (bot.pause > 0) {
    ctx.beginPath();
    ctx.arc(x, y, r * (1.25 + 0.35 * (1 - bot.pause / COLLISION_PAUSE)), 0, Math.PI * 2);
    ctx.strokeStyle = bot.eliminated ? '#ff6b6b' : '#ffffff';
    ctx.lineWidth = Math.max(2, r * 0.15);
    ctx.stroke();
  }

  // Heading indicator.
  const speed = Math.hypot(bot.vx, bot.vy);
  if (speed > 0) {
    const ux = bot.vx / speed;
    const uy = bot.vy / speed;
    ctx.beginPath();
    ctx.moveTo(x + ux * r * 1.45, y + uy * r * 1.45);
    ctx.lineTo(x - uy * r * 0.45 + ux * r * 0.9, y + ux * r * 0.45 + uy * r * 0.9);
    ctx.lineTo(x + uy * r * 0.45 + ux * r * 0.9, y - ux * r * 0.45 + uy * r * 0.9);
    ctx.closePath();
    ctx.fillStyle = bot.color;
    ctx.fill();
  }

  // Body.
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = bot.color;
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, r * 0.1);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.stroke();

  // Value inside, operation below, name above.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0f1221';
  ctx.font = `800 ${Math.round(r * 1.1)}px system-ui, sans-serif`;
  ctx.fillText(String(bot.value), x, y + r * 0.05);

  const label = Math.max(10, Math.round(r * 0.6));
  ctx.font = `700 ${label}px system-ui, sans-serif`;
  ctx.fillStyle = '#e7e9f5';
  ctx.fillText(bot.operation, x, y + r + label * 0.85);
  ctx.font = `600 ${label}px system-ui, sans-serif`;
  // Keep the name readable when the bot hugs the top wall.
  const above = y - r - label * 0.75;
  ctx.fillText(bot.name, x, above - label / 2 < 0 ? y + r + label * 1.9 : above);
  ctx.restore();
}
