import { typeLetter, backspace, submit, cyclePick, confirmLock, skip, hint, undo } from './world.js';
import { hitTest } from './render.js';

function toLogical(canvas, ev) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (ev.clientX - rect.left) * scaleX,
    y: (ev.clientY - rect.top) * scaleY
  };
}

function dispatch(state, act, kind) {
  if (kind === 'play') act.start(state);
  else if (kind === 'help') act.help(state);
  else if (kind === 'back') act.back(state);
  else if (kind === 'restart') act.restart(state);
  else if (kind === 'skip') skip(state);
  else if (kind === 'hint') hint(state);
  else if (kind === 'undo') undo(state);
}

export function attach(canvas, state, act) {
  const onKey = (ev) => {
    const key = ev.key;

    // Ctrl+Z undo (must not interfere with letters)
    if (ev.ctrlKey && key.toLowerCase() === 'z') {
      ev.preventDefault();
      undo(state);
      return;
    }

    // F1 -> help (on play screen)
    if (key === 'F1') {
      ev.preventDefault();
      act.help(state);
      return;
    }

    // Backspace
    if (key === 'Backspace') {
      ev.preventDefault();
      backspace(state);
      return;
    }

    // Tab -> cyclePick (highlight only, preventDefault)
    if (key === 'Tab') {
      ev.preventDefault();
      cyclePick(state);
      return;
    }

    // '/' -> skip, '?' -> hint
    if (key === '/') {
      ev.preventDefault();
      skip(state);
      return;
    }
    if (key === '?') {
      ev.preventDefault();
      hint(state);
      return;
    }

    // Screen transitions
    if (state.screen === 'title') {
      if (key === 'Enter' || key === ' ') {
        ev.preventDefault();
        act.start(state);
      }
      return;
    }
    if (state.screen === 'help') {
      if (key === 'Escape') {
        ev.preventDefault();
        act.back(state);
      }
      return;
    }
    if (state.screen === 'over') {
      if (key === 'Enter' || key === ' ') {
        ev.preventDefault();
        act.restart(state);
      }
      return;
    }

    // Play screen
    if (/^[a-zA-Z]$/.test(key)) {
      const ch = key.toLowerCase();
      if (state.mode === 'pick') {
        if (state.pickWord && state.pickWord.includes(ch)) {
          // set highlight to first index of ch
          const idx = state.pickWord.indexOf(ch);
          state.pickIndex = idx;
        }
        return;
      }
      if (/^[a-z]$/.test(ch)) {
        typeLetter(state, ch);
      }
      return;
    }

    if (key === 'Enter') {
      ev.preventDefault();
      if (state.mode === 'pick') {
        const letter = state.pickWord[state.pickIndex];
        confirmLock(state, letter);
      } else {
        submit(state);
      }
      return;
    }
  };

  window.addEventListener('keydown', onKey);

  const onPointer = (ev) => {
    const p = toLogical(canvas, ev);
    const hit = hitTest(state, p.x, p.y);
    if (hit === null) return;
    if (typeof hit === 'string') {
      dispatch(state, act, hit);
      return;
    }
    if (hit.chip !== undefined) {
      const letter = state.pickWord[hit.chip];
      confirmLock(state, letter);
    }
  };

  canvas.addEventListener('pointerdown', onPointer);
}
