# Static games

Small games that run entirely in the browser, served by GitHub Pages from this repo's root:
`https://abolger-personal.github.io/static-games/<game>/`. The front page (`index.html`) lists them.

## Rules for every game

- **Nothing leaves the player's browser.** No analytics, no logging, no fonts or scripts from
  other sites. Each page carries a `Content-Security-Policy` `<meta>` tag that allows only this
  site (`default-src 'self'`).
- **Text from a player or a bot is shown as text**, never inserted as HTML.
- **Every file a game needs is in its own folder**, with the licences of anything it borrows.

## Layout

| Path | What |
|---|---|
| `index.html` | The list of games |
| `shared/eslint-rules.js` | The code limits every game is held to |
| `eslint.config.js` | Runs those limits on each game in `GAMES` |
| `emoji-bots/` | Emoji Bots. Built by `~/Code/local_ai/kid_chatbot/build_site.py`: edit it there, not here |

## Checks

`npm install` once, then `npm run lint`. A new game's folder goes in `GAMES` in `eslint.config.js`.
