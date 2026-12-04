// The code limits every game in static-games is held to. Every rule is an error: fix the code, not
// the limit. Copied from ~/Code/local_ai/kid_chatbot/eslint.config.js (itself from ~/Code/yarnstore),
// where the same rules have been in use; those projects keep their own copies for now.
// Each game is added to GAMES in the root eslint.config.js, which runs game(GAMES).
import js from '@eslint/js';
import globals from 'globals';
import importX from 'eslint-plugin-import-x';
import unicorn from 'eslint-plugin-unicorn';

export const CORRECTNESS = {
  // Real bug classes; clean today, so they guard tomorrow.
  'array-callback-return': 'error',       // a .map/.filter callback that forgets to return
  'no-constant-binary-expression': 'error',
  'no-self-compare': 'error',
  'no-template-curly-in-string': 'error', // '${x}' written in a plain quoted string
  'no-unmodified-loop-condition': 'error',
  'no-unreachable-loop': 'error',
  'no-promise-executor-return': 'error',
  'no-new-native-nonconstructor': 'error',
  'no-loop-func': 'error',                // a closure capturing the loop variable
  'no-return-assign': 'error',
  'no-unused-expressions': 'error',       // a statement that computes something and drops it
  'no-duplicate-imports': 'error',
  'default-case-last': 'error',
  'radix': 'error',
  'guard-for-in': 'error',
  'no-extend-native': 'error',
  'no-new-wrappers': 'error',
  'no-throw-literal': 'error',
  'prefer-promise-reject-errors': 'error',
  'no-await-in-loop': 'error',             // usually a serialised fetch that meant to be parallel
  'require-atomic-updates': 'error',
};

export const MODULARITY = {
  // Left out: max-lines (a big file needs a split, not a lint fix), no-magic-numbers (geometry's tuned constants).
  complexity: ['error', 12],
  'max-depth': ['error', 4],
  'max-params': ['error', 5],             // past five, an options object reads better at the call
  'consistent-return': 'error',           // a value on some paths and none on others is a bug class
  'no-nested-ternary': 'error',
  'prefer-destructuring': ['error', { object: true, array: false }],
};

export const SECURITY = {
  'no-eval': 'error',
  'no-implied-eval': 'error',
  'no-new-func': 'error',
  'no-script-url': 'error',
  'no-caller': 'error',
};

export const CLEANLINESS = {
  'no-shadow': 'error',
  'default-param-last': 'error',           // `(rng = Math.random, type)` cannot be called sanely
  'no-implicit-coercion': 'error',
  'no-sequences': 'error',
  'no-useless-concat': 'error',
  'no-useless-rename': 'error',
  'no-useless-computed-key': 'error',
  'no-object-constructor': 'error',
  'no-array-constructor': 'error',
  'prefer-object-spread': 'error',
  'prefer-rest-params': 'error',
  'prefer-spread': 'error',
  'no-multi-str': 'error',
  'symbol-description': 'error',
  'new-cap': ['error', { capIsNew: false }],
  'camelcase': ['error', { properties: 'never' }],
};

export const UNICORN = {
  // Only bug-catchers core lacks; not unicorn/recommended.
  'unicorn/no-unsafe-string-replacement': 'error',  // an unescaped `$&` in a replacement string
  'unicorn/no-invalid-remove-event-listener': 'error',
  'unicorn/no-invalid-fetch-options': 'error',
  'unicorn/no-single-promise-in-promise-methods': 'error',
  'unicorn/no-thenable': 'error',
  'unicorn/require-array-join-separator': 'error',
  'unicorn/no-magic-array-flat-depth': 'error',
  'unicorn/error-message': 'error',
  'unicorn/no-instanceof-builtins': 'error',
  'unicorn/prefer-add-event-listener': 'error',
  'unicorn/prefer-set-has': 'error',
  'unicorn/no-new-array': 'error',
  'unicorn/no-return-array-push': 'error',
  'unicorn/no-useless-spread': 'error',
  'unicorn/no-unreadable-array-destructuring': 'error',
  'unicorn/consistent-existence-index-check': 'error',
  'unicorn/no-chained-comparison': 'error',
  'unicorn/no-declarations-before-early-exit': 'error',
  'unicorn/no-late-event-control': 'error',         // stopPropagation() deferred out of the handler
};

/** The rules above, plus the plain-JavaScript basics, for a page's own scripts. */
export const BROWSER = {
  'prefer-const': 'error',
  'no-var': 'error',
  eqeqeq: ['error', 'smart'],
  'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
  'no-empty': ['error', { allowEmptyCatch: true }],
  // A TDZ read at module load blanks the page; function declarations hoist, so they're allowed.
  'no-use-before-define': ['error', { functions: false, classes: true, variables: true }],
  'max-lines-per-function': ['error', { max: 20, skipComments: true, skipBlankLines: true }],
  'prefer-template': 'error',
  'object-shorthand': 'error',
  ...MODULARITY,
  ...CORRECTNESS,
  ...SECURITY,
  ...CLEANLINESS,
  ...UNICORN,
};

/** The module graph: what per-file lint cannot see. */
export const MODULE_GRAPH = {
  plugins: { 'import-x': importX },
  settings: { 'import-x/resolver': { node: { extensions: ['.js'] } } },
  rules: {
    // A cycle can read a `const` mid-evaluation: a TDZ error and a blank page.
    'import-x/no-cycle': ['error', { maxDepth: Infinity, ignoreExternal: true }],
    // A missing named export is a SyntaxError in the browser but invisible to per-file lint.
    'import-x/named': 'error',
    'import-x/no-unresolved': 'error',
    'import-x/no-self-import': 'error',
  },
};

const BROWSER_LANGUAGE = { ecmaVersion: 2025, sourceType: 'module', globals: globals.browser };

/** What a browser game's own code must pass, for the files `files`. */
export const game = (files) => [
  { files, ...js.configs.recommended },
  { files, plugins: { unicorn }, languageOptions: BROWSER_LANGUAGE, rules: BROWSER },
  { files, ...MODULE_GRAPH },
];
