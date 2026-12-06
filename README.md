# ECHO ROOT

A lightweight offline word game where each word must start with the last letter of the previous word, and you choose which letter locks into a Root (max 4 letters, oldest drops). Simple controls, fast feedback, and a fun way to test word association.

## How to Play

- **Start**: Click **Play** on the title screen.
- **Word**: Type a word (a–z only). The word must start with the last letter of the previous word.
- **Lock**: After submitting a word, choose a letter from the word to lock into the Root. The Root holds up to 4 letters; if you add a 5th, the oldest drops.
- **Skip**: Press `/` to skip. You lose 8 seconds and get a new start letter, but no word is added to the chain.
- **Hint**: Press `?` to get a hint word from a curated list of everyday words (no stop-words, no junk).
- **Undo**: Press `Ctrl+Z` to undo. Time left is preserved (no 8‑second refund).
- **Pick Mode**: After a word is submitted, large letter chips appear. Click or type a letter from the word to lock into the Root. Press `Enter` to confirm.
- **End**: When time runs out, the game ends showing your score, best, chain length, and longest word. Press **Restart** to play again.

## Controls

- `a–z` → type letter (S and H are normal letters)
- `Backspace` → delete last letter
- `Enter` → submit word (type mode) or confirm lock (pick mode)
- `Tab` → cycle through pick‑mode letters (prevents default behavior)
- `/` → skip (costs 8 s)
- `?` → hint (uses HINT_PREF)
- `Ctrl+Z` → undo
- `F1` → help
- `Enter`/`Space` on title → start game
- `Enter` on over → restart
- `Esc` on help → back to title
- Pointer clicks on Play, How to play, Back, Skip, Hint, Undo, Restart, and pick‑mode chips (client‑side hit testing)

## Run Commands

```bash
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts
node tests/rules.test.mjs
```

## Screenshots

Screenshots are generated automatically via `tools/shots.mjs` and saved as PNG files in the `screenshots/` folder. They are verified to be 1280×720 pixels and ≤ 262 KB in size.

```