// The parent card, for every game here (see README). The game's page has a 👪 button
// (#parent-button) and its own card (<dialog id="parent-card">): what the game does, what its AI
// can say, what it saves and how to erase it. The card opens only after the button is held for
// HOLD_MS, so a child's tap does not open it; a tap shows "Hold for grown-ups" instead.
const HOLD_MS = 2000;
const HINT_MS = 1500;
const button = document.querySelector('#parent-button');
const card = /** @type {HTMLDialogElement} */ (document.querySelector('#parent-card'));
let timer;

const stop = () => {
  clearTimeout(timer);
  button.classList.remove('holding');
};
const hint = () => {
  button.classList.add('hint');
  setTimeout(() => button.classList.remove('hint'), HINT_MS);
};
const start = (event) => {
  event.preventDefault(); // no text selection or long-press menu while holding
  button.classList.add('holding');
  timer = setTimeout(() => {
    stop();
    card.showModal();
  }, HOLD_MS);
};

button.addEventListener('pointerdown', start);
for (const type of ['pointerup', 'pointerleave', 'pointercancel']) button.addEventListener(type, stop);
button.addEventListener('click', () => card.open || hint());
button.addEventListener('contextmenu', (event) => event.preventDefault());
// A keyboard holds it too: Enter or Space down, and up again.
button.addEventListener('keydown', (event) => ['Enter', ' '].includes(event.key) && !event.repeat && start(event));
button.addEventListener('keyup', stop);
card.querySelector('.close').addEventListener('click', () => card.close());
