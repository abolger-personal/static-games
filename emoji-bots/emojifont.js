// Emoji fonts served from this computer (fonts/, see fonts/LICENSES.md), so emoji look the same on
// every tablet and nothing is fetched from the internet. Every tablet uses HOUSE_FONT unless the
// lab (fonts.html) picked another on that tablet. Only emoji change: letters keep their own font,
// because each emoji font covers only the emoji part of Unicode (`unicode-range`).
export const FONTS = [
  { id: 'system', name: "This tablet's own", licence: '' },
  { id: 'noto-ink', name: 'Noto Emoji (ink)', file: 'NotoEmoji.ttf', mono: true, licence: 'Google · SIL Open Font License' },
  { id: 'openmoji-ink', name: 'OpenMoji (ink)', file: 'OpenMoji-black-glyf.woff2', mono: true, licence: 'OpenMoji · CC BY-SA 4.0' },
  { id: 'openmoji', name: 'OpenMoji', file: 'OpenMoji-color-glyf_colr_0.woff2', licence: 'OpenMoji · CC BY-SA 4.0' },
  { id: 'twemoji', name: 'Twemoji', file: 'TwemojiMozilla.ttf', licence: 'Twitter and contributors · CC BY 4.0' },
  { id: 'noto-color', name: 'Noto Color Emoji', file: 'NotoColorEmoji-COLRv1.ttf', licence: 'Google · SIL Open Font License' },
];
const EMOJI_RANGE = 'U+00A9, U+00AE, U+203C-3299, U+FE0F, U+200D, U+20E3, U+1F000-1FAFF, U+E0020-E007F';
const KEY = 'emoji-font';
export const HOUSE_FONT = 'noto-ink'; // what every tablet shows; 'system' for each tablet's own emoji

const graphemes = new Intl.Segmenter();
const PLAIN = new Set(FONTS.filter((f) => f.mono).map((f) => f.id));

/** Text made ready for font `id`. An ink font loses each emoji's colour mark (U+FE0F), which
 * would otherwise make the browser draw that emoji from the device's own colour font, whatever the
 * page asks for (❤️ ☀️ ✈️). Joined emoji keep it (🏴‍☠️): an ink font only knows them with it. */
export const forFont = (text, id = pickedFont()) => (PLAIN.has(id)
  ? [...graphemes.segment(text)].map(({ segment }) => (segment.includes('\u200D') ? segment : segment.replaceAll('\uFE0F', ''))).join('')
  : text);

/** The CSS font-family that puts font `id` first for emoji. */
export const family = (id) => (FONTS.some((f) => f.id === id && f.file) ? `'emoji-${id}', system-ui, sans-serif` : 'system-ui, sans-serif');

/** Declare the fonts on the page (each downloads only when something uses it). */
export function addFontFaces() {
  const faces = FONTS.filter((f) => f.file).map((f) =>
    `@font-face { font-family: 'emoji-${f.id}'; src: url('fonts/${f.file}'); unicode-range: ${EMOJI_RANGE}; font-weight: 100 900; font-display: swap; }`);
  const style = document.createElement('style');
  style.textContent = faces.join('\n');
  document.head.append(style);
}

/** The font picked in the lab on this tablet, or else HOUSE_FONT. */
export function pickedFont() {
  try {
    return localStorage.getItem(KEY) ?? HOUSE_FONT;
  } catch {
    return HOUSE_FONT;
  }
}
export const pickFont = (id) => localStorage.setItem(KEY, id);

/** Emoji in the picked font on the page (its buttons too) and, from the CSS this returns, inside
 * the chat widget. The faces are declared on the page: one declared inside the widget is not loaded. */
export function emojiFontStyle() {
  addFontFaces();
  const style = document.createElement('style');
  style.textContent = `html, button, input, select { font-family: ${family(pickedFont())}; }`;
  document.head.append(style);
  return `* { font-family: ${family(pickedFont())} !important; }`;
}
