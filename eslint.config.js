// Lint for every game here. The rules live in shared/eslint-rules.js; add each new game's folder
// to GAMES. Games built in another project (BUILT) are checked there, against the same rules.
import { game } from './shared/eslint-rules.js';

const GAMES = ['shared/**/*.js'];
const BUILT = ['owl-tomaton/**']; // built by ~/Code/local_ai/kid_chatbot/build_site.py

export default [
  ...game(GAMES),
  { ignores: ['node_modules/**', '**/vendor/**', ...BUILT] },
];
