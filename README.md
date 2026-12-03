# ECHO ROOT

Offline canvas word game (1280x720), ECHO ROOT: you choose which letter locks into the Root.

## Twist
- Echo: each new word must start with the previous word's last letter (or with `requiredStart` after Skip).
- Root: after a successful graft, the player chooses which letter of the just-played word locks into a Root list (max 4; oldest drops). Later words must contain every locked Root letter.

## Controls (Hana R1-R3)
- Letters A-Z type into the pending word (including S and H — never bind Skip/Hint to letter keys).
- Enter submits a graft when length >= 3 and valid; then pick mode: click a letter chip, or press that letter key, or Tab cycles highlight only; Enter/click confirms the lock.
- Skip = `/` or button: costs 8 seconds, does NOT add a word to the chain, sets a new `requiredStart` letter (prefer one with continuations), may drop the oldest Root letter (soften).
- Hint = `?` or button: fills a short everyday suggestion (from HINT_PREF first).
- Undo = Ctrl+Z / button: restores prior graft state; must NOT refund Skip's 8s penalty.
- Reject locks that leave 0 continuations.

## Constraints
- 1280x720 logical canvas, letterboxed in the browser.
- No network at runtime.

## Layout
- `game/` — static game files (index.html + ES modules).
- `vendor/` — vendored make.fun library (makefun-game.ts).
- `main.ts` / `serve.ts` — copy game/ + screenshots/ to MAKEFUN_OUTPUT_DIR and write dossier.json via buildDossier; static server for local play.
- `shots.json` — the 4 screenshots (1-title, 2-help, 3-play, 4-over) at seed=7.

Game logic, dictionary (words.js) and rules are implemented in later turns.
