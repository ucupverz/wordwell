# Wordwell

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ucupverz/wordwell/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ucupverz/wordwell/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Wordwell is a quiet, offline word-path puzzle. Turn the starting word into its target one letter at a time, alternating the letter position you change on each move. Pick a fresh route, use familiar words, and finish within the move limit. No account, install, timer, or network connection is needed.

## Run it

Open `game/index.html` directly in a modern browser, or serve this folder with any local static-file server and open `/game/`. The HTML, CSS, ES modules, word list, and puzzle catalog are all bundled in the repository. No network connection, package install, build step, or third-party assets are needed. For example, with Python installed, run `python -m http.server 8000` from the repository root and visit `http://localhost:8000/game/`.

## Controls

- Type your next word and press Enter (or use the arrow button).
- Backspace edits the input; click a word already in your chain to inspect the changed position.
- Escape toggles a real pause overlay; the input and submit button lock until you resume. Backspace focuses the input when it is not already focused.
- Use the nudge button for a puzzle hint. Sound is optional and off by default.
- Open Progress & Journey from the home screen to review locally saved wins and losses; completed routes can be copied from the result screen. History stays in this browser and can be cleared from the journal.

## Rules

1. Change exactly one letter per move and keep the word length unchanged.
2. Every word must be in Wordwell's familiar-word list or the current puzzle's route list.
3. Do not repeat a word already in the chain.
4. Change a different letter position from the previous move.
5. Reach the target within the puzzle's move limit. The daily pair is selected deterministically from the bundled puzzle catalog.

## Tests and dossier

Run the engine tests with `node --test game/src/word-engine.test.js`. To build the make.fun app dossier with the bundled kit, run `MAKEFUN_OUTPUT_DIR=out node main.ts` in a POSIX-compatible shell. The generated `out/` directory is build output and is not part of the source release.

## License

MIT. See [LICENSE](LICENSE).

## Bounty

[Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

Built for make.fun's word-game bounty.