import { lastLetter } from './rules.js';
import { CANVAS_W, CANVAS_H, START_SECONDS, MAX_ROOT, SCORE_X, SCORE_Y } from './config.js';

const BG = '#10131c';
const PANEL = '#1a2030';
const GOLD = '#f4d35e';
const TEAL = '#7ee0c3';
const WHITE = '#ffffff';
const BTN = '#2a3040';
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

function rect(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

function text(ctx, s, x, y, size, color, align, baseline) {
  ctx.font = size + 'px ' + FONT;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = baseline || 'top';
  ctx.fillText(s, x, y);
}

function btn(ctx, b) {
  rect(ctx, b.x, b.y, b.w, b.h, BTN);
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 - 8, 16, WHITE, 'center', 'top');
}

function title(ctx, state) {
  rect(ctx, 0, 0, CANVAS_W, CANVAS_H, BG);
  text(ctx, 'ECHO ROOT', CANVAS_W / 2, 110, 72, WHITE, 'center', 'middle');
  text(ctx, 'Each word starts with the last letter — and YOU choose which letter locks into the Root.',
    CANVAS_W / 2, 200, 18, TEAL, 'center', 'middle');

  const demo = 'PLANET';
  const startX = CANVAS_W / 2 - 130;
  const cy = 300;
  for (let i = 0; i < demo.length; i++) {
    const cx = startX + i * 46;
    const hot = demo[i] === 'N';
    rect(ctx, cx - 20, cy - 20, 40, 40, hot ? GOLD : BTN);
    text(ctx, demo[i], cx, cy - 10, 20, hot ? '#000' : WHITE, 'center', 'top');
  }
  text(ctx, 'lock this → next words must contain N', startX + 100, cy + 40, 16, GOLD, 'center', 'top');

  btn(ctx, BUTTONS.play);
  btn(ctx, BUTTONS.help);

  text(ctx, 'Echo: start with the last letter · Root: lock 1 letter per word (max 4) · Skip / −8s · Hint ? · Undo Ctrl+Z',
    40, 690, 14, WHITE, 'left', 'top');
}

function help(ctx, state) {
  rect(ctx, 0, 0, CANVAS_W, CANVAS_H, BG);
  text(ctx, 'How to play', CANVAS_W / 2, 40, 30, WHITE, 'center', 'top');

  const rules = [
    '1. Echo: every word must start with the last letter of the previous one.',
    '   Example: TRAIN → NIGHT (N then N).',
    '2. Root: after each word you choose one letter to lock into the Root.',
    '   Locked letters must appear in every later word.',
    '3. Example: lock G → the next word must contain G.',
    '4. The Root holds at most 4 letters; the oldest drops when a 5th is added.',
    '5. Skip / costs 8 s, adds no word, and gives you a new start letter.',
    '6. A lock that would leave no possible next word is refused.'
  ];
  for (let i = 0; i < rules.length; i++) {
    text(ctx, rules[i], 60, 100 + i * 34, 16, WHITE, 'left', 'top');
  }
  text(ctx, 'Controls: type a–z, Backspace, Enter to submit/confirm, Tab to cycle, / skip, ? hint, Ctrl+Z undo, F1 help',
    60, 540, 14, WHITE, 'left', 'top');
  btn(ctx, BUTTONS.back);
}

function chipRow(ctx, word, cx0, cy, size, highlight) {
  for (let i = 0; i < word.length; i++) {
    const cx = cx0 + i * (size + 10);
    const hot = i === highlight;
    rect(ctx, cx - size / 2, cy - size / 2, size, size, hot ? GOLD : BTN);
    text(ctx, word[i], cx, cy - size / 2 + 8, 22, hot ? '#000' : WHITE, 'center', 'top');
  }
}

function play(ctx, state) {
  rect(ctx, 0, 0, CANVAS_W, CANVAS_H, BG);

  const frac = Math.max(0, Math.min(1, state.timeLeft / START_SECONDS));
  rect(ctx, 20, 20, 300, 16, PANEL);
  rect(ctx, 20, 20, 300 * frac, 16, GOLD);
  text(ctx, 'Time ' + Math.max(0, Math.ceil(state.timeLeft)) + 's', 330, 16, 16, WHITE, 'left', 'top');
  text(ctx, 'Score ' + state.score, 560, 16, 18, WHITE, 'left', 'top');
  text(ctx, 'Best ' + state.best, 720, 16, 18, WHITE, 'left', 'top');

  const chain = state.chain.slice(-6);
  for (let i = 0; i < chain.length; i++) {
    const y = 70 + i * 46;
    const newest = i === chain.length - 1;
    rect(ctx, 40, y, 500, 38, newest ? PANEL : '#151a26');
    text(ctx, chain[i], 52, y + 8, 18, WHITE, 'left', 'top');
    if (newest) {
      text(ctx, lastLetter(chain[i]), 520, y + 8, 18, TEAL, 'left', 'top');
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
    text(ctx, 'NEXT: ' + nextLetter, 40, 380, 40, TEAL, 'left', 'top');
  }

  rect(ctx, 560, 400, 420, 56, PANEL);
  text(ctx, state.pending, 575, 415, 24, WHITE, 'left', 'top');
  if (Math.floor(Date.now() / 500) % 2 === 0) {
    ctx.fillStyle = TEAL;
    const cw = ctx.measureText(state.pending).width;
    ctx.fillRect(575 + cw + 2, 412, 2, 30);
  }

  text(ctx, 'ROOT', 1040, 180, 20, GOLD, 'left', 'top');
  for (let i = 0; i < MAX_ROOT; i++) {
    const cx = 1060 + i * 48;
    const cy = 220;
    rect(ctx, cx - 20, cy - 20, 40, 40, state.root[i] ? GOLD : PANEL);
    if (state.root[i]) text(ctx, state.root[i], cx, cy - 10, 20, '#000', 'center', 'top');
  }

  if (state.mode === 'pick' && state.pickWord) {
    const w = state.pickWord;
    const size = 60;
    const totalW = w.length * (size + 10);
    const x0 = 780 - totalW / 2 + size / 2;
    chipRow(ctx, w, x0, 300, size, state.pickIndex);
    text(ctx, 'Choose a letter to lock into the Root — click or type it, Enter confirms',
      780, 360, 16, WHITE, 'center', 'top');
  }

  if (state.msg) {
    text(ctx, state.msg, 770, 470, 16, '#ffd', 'center', 'top');
  }

  if (state.pop) {
    const rise = (1 - state.pop.t) * 40;
    ctx.globalAlpha = Math.max(0, Math.min(1, state.pop.t));
    text(ctx, state.pop.text, SCORE_X, SCORE_Y - rise, 28, GOLD, 'center', 'middle');
    ctx.globalAlpha = 1;
  }

  btn(ctx, BUTTONS.skip);
  btn(ctx, BUTTONS.hint);
  btn(ctx, BUTTONS.undo);
}

function over(ctx, state) {
  rect(ctx, 0, 0, CANVAS_W, CANVAS_H, BG);
  text(ctx, 'TIME!', CANVAS_W / 2, 150, 60, WHITE, 'center', 'middle');
  text(ctx, 'Score ' + state.score, CANVAS_W / 2, 250, 26, WHITE, 'center', 'middle');
  text(ctx, 'Best — ' + state.best, CANVAS_W / 2, 300, 24, GOLD, 'center', 'middle');
  text(ctx, 'Chain length ' + state.chain.length, CANVAS_W / 2, 350, 20, TEAL, 'center', 'middle');
  let longest = '';
  for (const w of state.chain) if (w.length > longest.length) longest = w;
  text(ctx, 'Longest word ' + longest, CANVAS_W / 2, 390, 20, TEAL, 'center', 'middle');
  btn(ctx, BUTTONS.restart);
}

export function draw(ctx, state, now) {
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