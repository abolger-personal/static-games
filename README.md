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

## Layout

| Path | What |
|---|---|
| `index.html` | The list of games |
| `about.html` | What the games are for, where saves live (this browser only), copyright |
| `shared/eslint-rules.js` | The code limits every game is held to |
| `eslint.config.js` | Runs those limits on each game in `GAMES` |
| `emoji-bots/` | Emoji Bots. Built by `~/Code/local_ai/kid_chatbot/build_site.py`: edit it there, not here |

## Checks

`npm install` once, then `npm run lint`. A new game's folder goes in `GAMES` in `eslint.config.js`.
