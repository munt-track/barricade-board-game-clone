# barricade-board-game-clone

**Hedge Dash** is an original two-player board game. A fox and a badger race across a garden, and each turn you either step or plant a hedge in your rival's way. Play the computer, a friend on the same screen, or a friend online.

Open `index.html` in a browser to play. Online tables use Claude artifact storage, so they only work on the Claude page.

- `index.html`: the page, art and game modes
- `engine.js`: the rules and computer player
- `sim.js`: rules checks and computer matches, `node sim.js hard-medium`
- `ui-test.js`: browser test of every mode, needs Playwright
- `rockfall/`: an earlier dice race game about climbers and boulders
