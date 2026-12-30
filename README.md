# barricade-board-game-clone

**Bulwark** is an original two-player strategy game. Each turn you step your piece or set a wall, racing to reach the far side first. Play the computer at four levels, a friend on the same screen, or a friend online.

It has clocks, move notation, move review, takebacks, draw offers, resignation, rematches, a rating against the computer, saved games and post-game analysis.

Open `index.html` in a browser to play. Online tables use Claude artifact storage, so they only work on the Claude page.

- `index.html`: the page, art and game modes
- `engine.js`: the rules, notation, computer player and move judging
- `sim.js`: rules checks and computer matches, `node sim.js hard-medium`
- `ui-test.js`: browser test of every mode, needs Playwright
- `rockfall/`: an earlier dice race game about climbers and boulders
