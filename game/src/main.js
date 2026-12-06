import { createWorld, startRound, tick } from './world.js';
import { dailySeed } from './random.js';
import { draw } from './render.js';
import { attach } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function getSeed() {
  const params = new URLSearchParams(window.location.search);
  const s = params.get('seed');
  if (s !== null) {
    const n = Number(s);
    if (!isNaN(n) && n > 0) return n;
  }
  return dailySeed(new Date().toISOString());
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = getSeed();

if (shot) {
  const state = stageShot(shot, seed);
  draw(ctx, state, 0);
  window.__shotReady = true;
} else {
  const state = createWorld(seed);

  const act = {
    start: (st) => startRound(st),
    help: (st) => { if (st.screen !== 'help') st.prev = st.screen; st.screen = 'help'; },
    back: (st) => { st.screen = st.prev === 'play' ? 'play' : 'title'; },
    restart: (st) => { startRound(st); }
  };

  attach(canvas, state, act);

  let last = 0;
  function loop(now) {
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; // clamp: no time lost on tab switches
    last = now;
    if (state.screen === 'play') tick(state, dt);
    if (state.pop && state.pop.t > 0) state.pop.t -= dt;
    if (state.pop && state.pop.t <= 0) state.pop = null;
    draw(ctx, state, now);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
