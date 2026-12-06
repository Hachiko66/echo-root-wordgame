import { lastLetter, canLock } from './rules.js';
import { CANVAS_W, CANVAS_H, START_SECONDS, MAX_ROOT, SCORE_X, SCORE_Y } from './config.js';

const BG = '#0b1220';
const PANEL = '#142038';
const GOLD = '#fbbf24';
const TEAL = '#5eead4';
const WHITE = '#e8f0ff';
const BTN = '#14304a';
const EDGE = '#2a4068';
const MUTE = '#8aa0c4';
const ROOTC = '#c4b5fd';
const ROOTBG = '#2a1850';
const DROP = '#fb923c';
const GOOD = '#4ade80';
const BAD = '#fb7185';
let T = 0; // frame time, for short feedback flashes
const fx = { root: '', rootT: -1e9, msg: '', msgT: -1e9 };
const FONT = '"Segoe UI", Arial, sans-serif';

export const BUTTONS = {
  play: { x: 440, y: 500, w: 180, h: 48, label: 'Play' },
  help: { x: 660, y: 500, w: 180, h: 48, label: 'How to play' },
  back: { x: 1080, y: 640, w: 160, h: 48, label: 'Back' },
  restart: { x: 540, y: 600, w: 200, h: 48, label: 'Restart' },
  skip: { x: 40, y: 660, w: 150, h: 40, label: 'Skip /' },
  hint: { x: 200, y: 660, w: 150, h: 40, label: 'Hint ?' },
  undo: { x: 360, y: 660, w: 150, h: 40, label: 'Undo Ctrl+Z' }
};

function rrect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function rect(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  rrect(ctx, x, y, w, h, 8);
  ctx.fill();
}

function panel(ctx, x, y, w, h, fill, edge) {
  rect(ctx, x, y, w, h, fill || PANEL);
  rrect(ctx, x, y, w, h, 8);
  ctx.strokeStyle = edge || EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function chip(ctx, x, y, s, fill, glow, k) {
  ctx.save();
  if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 8 + 16 * (k || 0); }
  rect(ctx, x, y, s, s, fill);
  ctx.restore();
}

function clear(ctx) {
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  g.addColorStop(0, 'rgba(94,234,212,0.05)');
  g.addColorStop(1, 'rgba(167,139,250,0.07)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
}

function text(ctx, s, x, y, size, color, align, baseline, weight) {
  ctx.font = (weight || '600') + ' ' + size + 'px ' + FONT;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = baseline || 'top';
  ctx.fillText(s, x, y);
}

function btn(ctx, b, col) {
  panel(ctx, b.x, b.y, b.w, b.h, BTN, EDGE);
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 - 9, 17, col || WHITE, 'center', 'top', '700');
}

function title(ctx, state) {
  clear(ctx);
  panel(ctx, 80, 40, 1120, 640, '#101a2e');
  text(ctx, 'ECHO ROOT', CANVAS_W / 2, 110, 72, TEAL, 'center', 'middle', '800');
  text(ctx, 'Each word starts with the last letter — and YOU choose which letter locks into the Root.',
    CANVAS_W / 2, 200, 18, TEAL, 'center', 'middle');

  const demo = 'PLANET';
  const startX = CANVAS_W / 2 - 130;
  const cy = 300;
  for (let i = 0; i < demo.length; i++) {
    const cx = startX + i * 46;
    const hot = demo[i] === 'N';
    chip(ctx, cx - 20, cy - 20, 40, hot ? GOLD : ROOTBG, hot && GOLD, 1);
    text(ctx, demo[i], cx, cy - 10, 20, hot ? '#000' : WHITE, 'center', 'top');
  }
  text(ctx, 'lock this → next words must contain N', startX + 100, cy + 40, 16, GOLD, 'center', 'top');

  btn(ctx, BUTTONS.play);
  btn(ctx, BUTTONS.help);

  const cards = [['1 · Echo', 'next word starts with', 'the last letter'],
    ['2 · You lock', 'YOU pick the letter locked', 'into the Root'],
    ['3 · Oldest drops', 'the Root holds 4 letters;', 'the oldest falls off']];
  cards.forEach((c, i) => {
    const x = 115 + i * 360;
    panel(ctx, x, 380, 330, 96, '#0f1a30');
    text(ctx, c[0], x + 165, 392, 24, GOLD, 'center', 'top', '800');
    text(ctx, c[1], x + 165, 428, 17, WHITE, 'center', 'top');
    text(ctx, c[2], x + 165, 448, 17, WHITE, 'center', 'top');
  });

  text(ctx, 'Skip / −8s · Hint ? · Undo Ctrl+Z · F1 help',
    CANVAS_W / 2, 600, 16, MUTE, 'center', 'top');
}

function help(ctx, state) {
  clear(ctx);
  panel(ctx, 30, 20, 1220, 680, '#101a2e');
  text(ctx, 'How to play', CANVAS_W / 2, 48, 40, TEAL, 'center', 'top', '800');
  const cards = [['1 · Echo', 'Next word starts with', 'the last letter'],
    ['2 · You lock', 'YOU pick the letter locked', 'into the Root'],
    ['3 · Oldest drops', 'The Root holds 4 letters;', 'the oldest falls off']];
  cards.forEach((c, i) => {
    const x = 70 + i * 390;
    panel(ctx, x, 110, 360, 130, '#0f1a30');
    text(ctx, c[0], x + 180, 128, 26, GOLD, 'center', 'top', '800');
    text(ctx, c[1], x + 180, 170, 18, WHITE, 'center', 'top');
    text(ctx, c[2], x + 180, 196, 18, WHITE, 'center', 'top');
  });
  const lines = [
    'Example: TRAIN → NIGHT (N then N). After NIGHT you might lock G.',
    'Every later word must contain every letter locked in the Root.',
    'A lock that would leave no possible next word is refused.',
    'Skip / costs 8 s, adds no word, and gives a new start letter.',
    'Hint ? fills a word. Undo Ctrl+Z. F1 opens this help; Esc returns.'
  ];
  for (let i = 0; i < lines.length; i++) text(ctx, lines[i], 70, 270 + i * 42, 22, WHITE, 'left', 'top');
  text(ctx, 'Type a–z · Backspace · Enter submit/confirm · Tab cycle · / skip · ? hint · Ctrl+Z undo',
    CANVAS_W / 2, 500, 18, MUTE, 'center', 'top');
  btn(ctx, BUTTONS.back);
}

function chipRow(ctx, word, cx0, cy, size, highlight, root, used) {
  const ok = i => !root.includes(word[i]) && canLock(word, used, root, word[i]) > 0;
  let hi = highlight;
  if (!ok(hi)) hi = [...word].findIndex((_, i) => ok(i));
  for (let i = 0; i < word.length; i++) {
    const cx = cx0 + i * (size + 10);
    const hot = i === hi, dim = !ok(i);
    chip(ctx, cx - size / 2, cy - size / 2, size, hot ? GOLD : dim ? '#0f1a30' : BTN, hot ? GOLD : dim ? null : TEAL, hot ? 1 : 0.2);
    text(ctx, word[i].toUpperCase(), cx, cy - size / 2 + 15, 30, hot ? '#000' : dim ? MUTE : TEAL, 'center', 'top', '800');
  }
}

function play(ctx, state) {
  clear(ctx);
  if (state.msg !== fx.msg) { fx.msg = state.msg; fx.msgT = T; }
  if (state.root.join('') !== fx.root) { fx.root = state.root.join(''); fx.rootT = T; }
  panel(ctx, 12, 8, 1256, 50, PANEL);
  text(ctx, 'ECHO ROOT', 1250, 15, 26, TEAL, 'right', 'top', '800');

  const frac = Math.max(0, Math.min(1, state.timeLeft / START_SECONDS));
  rect(ctx, 20, 20, 300, 16, BG);
  rect(ctx, 20, 20, 300 * frac, 16, frac <= 0.15 ? BAD : frac <= 0.4 ? GOLD : TEAL);
  text(ctx, 'Time ' + Math.max(0, Math.ceil(state.timeLeft)) + 's', 330, 16, 16, WHITE, 'left', 'top');
  text(ctx, 'Score ' + state.score, 560, 14, 26, WHITE, 'left', 'top', '800');
  text(ctx, 'Best ' + state.best, 720, 18, 20, MUTE, 'left', 'top');
  text(ctx, 'Chain ' + state.chain.length, 880, 18, 20, MUTE, 'left', 'top');

  const chain = state.chain.slice(-6);
  for (let i = 0; i < chain.length; i++) {
    const y = 70 + i * 46;
    const newest = i === chain.length - 1;
    panel(ctx, 40, y, 500, 38, newest ? '#1a3358' : '#0f1a30', newest ? TEAL : EDGE);
    text(ctx, chain[i].toUpperCase(), 56, y + 8, 18, newest ? WHITE : '#7cc4f0', 'left', 'top', '700');
    if (newest) {
      text(ctx, lastLetter(chain[i]).toUpperCase(), 516, y + 8, 18, GOLD, 'left', 'top', '800');
    }
  }

  let nextLetter = null;
  if (state.mode === 'pick' && state.pickWord) {
    nextLetter = lastLetter(state.pickWord);
  } else if (state.requiredStart) {
    nextLetter = state.requiredStart;
  } else if (state.chain.length > 0) {
    nextLetter = lastLetter(state.chain[state.chain.length - 1]);
  }
  if (nextLetter) {
    const skipped = fx.msg.startsWith('skip') && T - fx.msgT < 900;
    panel(ctx, 40, 360, 250, 96, PANEL, skipped ? DROP : EDGE);
    text(ctx, 'NEXT STARTS WITH', 56, 372, 14, MUTE, 'left', 'top', '700');
    text(ctx, nextLetter.toUpperCase(), 165, 392, 54, GOLD, 'center', 'top', '800');
  }

  if (state.mode !== 'pick') {
    text(ctx, 'YOUR WORD', 560, 382, 14, MUTE, 'left', 'top', '700');
    panel(ctx, 560, 400, 420, 56, PANEL, TEAL);
    text(ctx, state.pending, 575, 415, 24, WHITE, 'left', 'top');
    if (Math.floor(Date.now() / 500) % 2 === 0) {
      ctx.fillStyle = TEAL;
      const cw = ctx.measureText(state.pending).width;
      ctx.fillRect(575 + cw + 2, 412, 2, 30);
    }
  }

  panel(ctx, 1026, 150, 214, 120, PANEL);
  text(ctx, 'ROOT (max 4)', 1040, 164, 18, ROOTC, 'left', 'top', '800');
  text(ctx, 'oldest drops first', 1040, 246, 13, MUTE, 'left', 'top');
  for (let i = 0; i < MAX_ROOT; i++) {
    const cx = 1060 + i * 48;
    const cy = 220;
    const k = i === state.root.length - 1 ? 1 - Math.min(1, (T - fx.rootT) / 700) : 0.1;
    chip(ctx, cx - 20, cy - 20, 40, state.root[i] ? ROOTBG : '#0f1a30', state.root[i] && ROOTC, k);
    if (state.root[i]) text(ctx, state.root[i].toUpperCase(), cx, cy - 12, 24, ROOTC, 'center', 'top', '800');
  }

  if (state.mode === 'pick' && state.pickWord) {
    const w = state.pickWord;
    const size = 60;
    const totalW = w.length * (size + 10);
    const x0 = 780 - totalW / 2 + size / 2;
    chipRow(ctx, w, x0, 300, size, state.pickIndex, state.root, state.used);
    text(ctx, 'Choose a letter to lock into the Root — click or type it, Enter confirms',
      780, 360, 16, WHITE, 'center', 'top');
  }

  if (state.msg) {
    const mc = /^skip/.test(state.msg) ? DROP : /^(undo|hint)/.test(state.msg) ? TEAL : BAD;
    text(ctx, state.msg, 770, 470, 20, mc, 'center', 'top', '700');
  }

  if (state.pop) {
    const rise = (1 - state.pop.t) * 40;
    ctx.globalAlpha = Math.max(0, Math.min(1, state.pop.t));
    text(ctx, state.pop.text, SCORE_X, SCORE_Y - rise, 30, GOOD, 'center', 'middle', '800');
    ctx.globalAlpha = 1;
  }

  panel(ctx, 40, 500, 1200, 136, '#0f1a30');
  [['ECHO', TEAL, 'Start with the last letter', 'of the previous word'],
    ['ROOT', ROOTC, 'Contain every locked letter', 'Max 4 — the oldest drops'],
    ['SKIP / HINT / UNDO', DROP, 'Skip costs 8 s, adds no word', 'and gives a new start letter']].forEach((c, i) => {
    text(ctx, c[0], 70 + i * 400, 520, 22, c[1], 'left', 'top', '800');
    text(ctx, c[2], 70 + i * 400, 560, 17, WHITE, 'left', 'top');
    text(ctx, c[3], 70 + i * 400, 584, 17, MUTE, 'left', 'top');
  });

  btn(ctx, BUTTONS.skip, DROP);
  btn(ctx, BUTTONS.hint, TEAL);
  btn(ctx, BUTTONS.undo, MUTE);
}

function over(ctx, state) {
  clear(ctx);
  panel(ctx, 240, 50, 800, 620, '#101a2e');
  text(ctx, 'TIME!', CANVAS_W / 2, 150, 64, GOLD, 'center', 'middle', '800');
  text(ctx, 'Score ' + state.score, CANVAS_W / 2, 250, 40, WHITE, 'center', 'middle', '800');
  text(ctx, 'Best — ' + state.best, CANVAS_W / 2, 300, 24, GOLD, 'center', 'middle');
  text(ctx, 'Chain ' + state.chain.length, CANVAS_W / 2, 350, 22, TEAL, 'center', 'middle', '700');
  let longest = '';
  for (const w of state.chain) if (w.length > longest.length) longest = w;
  text(ctx, 'Longest word ' + longest.toUpperCase(), CANVAS_W / 2, 390, 20, TEAL, 'center', 'middle');
  text(ctx, state.chain.join(' → ').toUpperCase(), CANVAS_W / 2, 450, 20, '#7cc4f0', 'center', 'middle', '700');
  text(ctx, 'Root ' + state.root.join(' ').toUpperCase(), CANVAS_W / 2, 500, 24, ROOTC, 'center', 'middle', '800');
  btn(ctx, BUTTONS.restart);
}

export function draw(ctx, state, now) {
  T = now || 0;
  if (state.screen === 'title') title(ctx, state);
  else if (state.screen === 'help') help(ctx, state);
  else if (state.screen === 'play') play(ctx, state);
  else if (state.screen === 'over') over(ctx, state);
}

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function hitTest(state, x, y) {
  if (state.screen === 'title') {
    if (inRect(x, y, BUTTONS.play)) return 'play';
    if (inRect(x, y, BUTTONS.help)) return 'help';
    return null;
  }
  if (state.screen === 'help') {
    if (inRect(x, y, BUTTONS.back)) return 'back';
    return null;
  }
  if (state.screen === 'over') {
    if (inRect(x, y, BUTTONS.restart)) return 'restart';
    return null;
  }
  if (inRect(x, y, BUTTONS.skip)) return 'skip';
  if (inRect(x, y, BUTTONS.hint)) return 'hint';
  if (inRect(x, y, BUTTONS.undo)) return 'undo';
  if (state.mode === 'pick' && state.pickWord) {
    const w = state.pickWord;
    const size = 60;
    const totalW = w.length * (size + 10);
    const x0 = 780 - totalW / 2 + size / 2;
    for (let i = 0; i < w.length; i++) {
      const cx = x0 + i * (size + 10);
      if (x >= cx - size / 2 && x <= cx + size / 2 && y >= 300 - size / 2 && y <= 300 + size / 2) {
        return { chip: i };
      }
    }
  }
  return null;
}