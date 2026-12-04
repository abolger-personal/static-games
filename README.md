# Static games

Small games that run entirely in the browser, served by GitHub Pages from this repo's root:
`https://abolger-personal.github.io/static-games/<game>/`. The front page (`index.html`) lists them.

## Rules for every game

- **Nothing leaves the player's browser.** No analytics, no logging, no fonts or scripts from
  other sites. Each page carries a `Content-Security-Policy` `<meta>` tag that allows only this
  site (`default-src 'self'`).
- **Text from a player or a bot is shown as text**, never inserted as HTML.
- **Every file a game needs is in its own folder**, with the licences of anything it borrows.
- **A game's 🆕 button erases everything that game saved** in the browser (conversations,
  drawings, names, settings, ids) and nothing any other game saved. A game keeps nothing "for
  next time" that 🆕 leaves behind. All games here share one browser storage (the
  `abolger-personal.github.io` address), so each game uses keys no other game uses (a new game
  starts them with its folder name) and 🆕 removes only those. Each game's build checks that every key it saves is on its 🆕 list.
- **Every game has a parent card**: a 👪 button that opens, only after a 2-second hold, the game's
  own `<dialog id="parent-card">` saying what the game does, what its AI can say, what it saves and
  how to erase it, linking the about page, changelog, licences and source. The button, the hold
  and the look are shared (`shared/parent-card.js`, `shared/parent-card.css`); every sentence on
  a card must be true of its game.

## Layout

| Path | What |
|---|---|
| `index.html` | The list of games |
| `about.html` | What the games are for, where saves live (this browser only), copyright |
| `shared/eslint-rules.js` | The code limits every game is held to |
| `shared/parent-card.js`, `.css` | The parent card's 👪 button, its hold-to-open gate and its look |
| `eslint.config.js` | Runs those limits on each game in `GAMES` |
| `owl-tomaton/` | 🦉⚙️ Owl-tomaton. Built by `~/Code/local_ai/kid_chatbot/build_site.py`: edit it there, not here |

## Publishing a game

1. **Build** it from its source repo (for Owl-tomaton: `.venv/bin/python build_site.py` in
   `kid_chatbot`, after `./check.sh` passes). The build's own checks cover the name in the tab,
   the changelog heading, the front-page link, old names, the 🆕 list and the security tag.
2. **Changelog**: a new `## <version> (<date>)` entry in the game's `CHANGELOG.md`, written for
   players and parents.
3. **Play it locally before it goes public**: `python3 -m http.server 8765 --bind 0.0.0.0` in this
   folder, then open `http://<this computer's address>:8765/<game>/` on a tablet on the home
   Wi-Fi (`ipconfig getifaddr en0` gives the address). Check by eye:
   - [ ] The browser tab shows the game's name and emoji, not a working title.
   - [ ] The front page (`/`) lists the game with the same name, and its link opens it.
   - [ ] The about page still describes the games correctly.
   - [ ] Play a minute: it answers, the main toy works, and nothing is cut off on a small screen.
   - [ ] 🆕 starts completely fresh (the name you gave, the conversation, everything), and the
     game reloads without errors.
   - [ ] No microphone or anything else that would need a server.
   - [ ] 👪: a tap says "Hold for grown-ups"; a 2-second hold opens the card; every sentence on
     it is still true of the game (new features, new saved things, what the AI can say).
4. `npm run lint` here, then commit and push. GitHub Pages publishes in about a minute; open the
   live address once to see the new version is there.

## Checks

`npm install` once, then `npm run lint`. A new game's folder goes in `GAMES` in `eslint.config.js`.
