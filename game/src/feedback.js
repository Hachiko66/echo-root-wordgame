export function setMsg(state, text, kind) {
  state.msg = text;
  state.msg_kind = kind;
  state.msg_timer = state.timeLeft;
}

// Fade out messages when timeLeft reaches 0
export function tick_msg(state) {
  if (state.msg_timer > 0) state.msg_timer--;
  if (state.msg_timer === 0) state.msg = '';
}