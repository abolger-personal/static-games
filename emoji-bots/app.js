import { world } from './world.js';
import { setUpMic } from './mic.js';
import { emojiFontStyle, forFont } from './emojifont.js';
import { ask, tinyBot, turnsWith } from './bots.js';

// The public copy (build_site.py, `<html data-static>`) has no server: the tiny emoji bot answers
// on the tablet, there is no microphone, and nothing the child types or draws is sent anywhere.
const STATIC = document.documentElement.hasAttribute('data-static');
const tiny = tinyBot(Math.random); // loads its model at its first answer, so only the public page does

/** @type {any} The chat widget (vendor/deepChat). The type checker does not know its own properties. */
const chat = document.getElementById('chat');
/** Everything a tap or key press passed through, innermost first. @returns {Element[]} */
const path = (e) => e.composedPath();

// One id per conversation so the audit log on the server can group messages.
// (crypto.randomUUID is unavailable on plain-http LAN pages.)
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
let chatId = localStorage.getItem('kidchat-id');
if (!chatId) localStorage.setItem('kidchat-id', (chatId = newId()));
// One id per device that survives "New chat", so the server remembers this child's math level.
let kidId = localStorage.getItem('kidchat-kid');
if (!kidId) localStorage.setItem('kidchat-kid', (kidId = newId()));

chat.browserStorage = { key: 'kidchat' }; // conversation survives closing the browser
chat.requestBodyLimits = { maxMessages: -1 }; // send the whole conversation each turn
chat.introMessage = { text: 'Hi! 👋 ¡Hola! I am your robot friend. 🤖 What do you want to talk about? ¿De qué quieres hablar?' };
chat.submitButtonStyles = { position: 'outside-end' }; // beside the typing box, where there is room for a big button
chat.textInput = { placeholder: { text: forFont('Type here · Escribe aquí ✏️') }, styles: { container: { width: 'calc(100% - 230px)', marginLeft: '70px' } } }; // room for the round buttons

// Links in messages do nothing. The widget turns [text](javascript:...) into a real link, and an
// offline kids' chat has nowhere to link to anyway. (The server's CSP header also blocks such links.)
for (const type of ['click', 'auxclick'])
  chat.addEventListener(type, (e) => path(e).some((n) => n.tagName === 'A') && e.preventDefault(), true);

// Help a new reader see where the robot's new message is: older messages fade a little, and the
// newest robot message glows while it arrives and for a moment after. The send button is made as
// big as the microphone button, for small fingers.
const GLOW_SECONDS = 2;
chat.auxiliaryStyle = `
  .outer-message-container { transition: opacity 0.6s; }
  .outer-message-container:not(:last-child) { opacity: 0.8; }
  .inner-message-container > * { transition: box-shadow 1s, background-color 1s; }
  .outer-message-container.fresh .inner-message-container > * {
    background-color: #ffe066 !important;
    box-shadow: 0 0 0 6px #ff9f1c, 0 0 36px 16px #ffbf69;
    animation: pulse 0.7s ease-in-out infinite alternate;
  }
  .input-button {
    width: 56px !important; height: 56px !important; box-sizing: border-box; padding: 11px;
    border-radius: 50%; background-color: #ffd166 !important;
    translate: 0 14px; /* level with the microphone button */
  }
  .deep-chat-loading-message-bubble { display: none !important; } /* the owl thinks instead of three dots */
  @keyframes pulse { from { transform: scale(1); } to { transform: scale(1.025); } }
  ${emojiFontStyle()} /* the font picked in the emoji font lab (fonts.html) */
`;
const glowNewest = (thenFade) =>
  setTimeout(() => {
    const newest = [...chat.shadowRoot.querySelectorAll('.deep-chat-outer-container-role-ai')].pop();
    newest?.classList.add('fresh');
    if (thenFade) setTimeout(() => newest?.classList.remove('fresh'), GLOW_SECONDS * 1000);
  }, 100); // after the widget has drawn the message

// The widget puts the cursor back in the typing box after every send, which pops the keyboard up
// over the reply on a tablet. It does that two ways: by focusing the box, and by placing the text
// cursor inside it. Both are ignored here unless the child is already typing in the box, so only a
// real tap on the box opens the keyboard. A typed send also closes the keyboard.
const typingBox = () => chat.shadowRoot.getElementById('text-input');
const typing = () => chat.shadowRoot.activeElement === typingBox();
const { focus } = HTMLElement.prototype;
HTMLElement.prototype.focus = function (...options) {
  if (this !== typingBox()) focus.apply(this, options);
};
const { addRange } = Selection.prototype;
Selection.prototype.addRange = function (range) {
  if (typing() || !typingBox()?.contains(range.startContainer)) addRange.call(this, range);
};
const closeKeyboard = () => typingBox().blur();

// Drawing pad. The crayon button opens a white pad over the messages; the crayon, the microphone
// or the send button closes it. Crayon colors sit along the bottom. A drawing goes to the robot with the next send (with or without
// words) and shows in the chat as the child's own message. A green ring on the crayon means a
// drawing is waiting. The bin starts the drawing over.
const padBox = document.getElementById('padbox');
const pad = /** @type {HTMLCanvasElement} */ (document.getElementById('pad'));
const crayon = document.getElementById('draw');
const ink = pad.getContext('2d');
const SEND_WIDTH = 512; // px: the size the robot is shown. Small keeps each drawing near 20 KB.
let hasInk = false;
// Sixteen crayons; the last four are skin tones. White rubs out.
const CRAYONS = {
  Black: '#222222', Gray: '#8a8a8a', Red: '#e63946', Orange: '#f77f00', Yellow: '#ffd60a', Green: '#2a9d2a',
  'Light green': '#8ac926', Blue: '#1d6fe0', 'Light blue': '#4cc9f0', Purple: '#8338ec', Pink: '#ff5fa2', White: '#ffffff',
  'Skin 1': '#ffdbac', 'Skin 2': '#e0ac69', 'Skin 3': '#a86b3c', 'Skin 4': '#5c3317',
};
let inkColor = CRAYONS.Black;
const addCrayon = ([name, color]) => {
  const swatch = document.createElement('button');
  swatch.ariaLabel = name;
  swatch.style.background = color;
  swatch.classList.toggle('on', color === inkColor);
  swatch.addEventListener('click', () => {
    inkColor = color;
    for (const other of swatch.parentNode.children) other.classList.toggle('on', other === swatch);
  });
  document.getElementById('colors').append(swatch);
};
Object.entries(CRAYONS).forEach(addCrayon);
const wipePad = () => {
  ink.fillStyle = '#fff';
  ink.fillRect(0, 0, pad.width, pad.height);
  hasInk = false;
};
const showPad = (open) => {
  padBox.hidden = !open;
  crayon.classList.toggle('on', open);
  crayon.classList.toggle('waiting', !open && hasInk);
  if (!open) return;
  closeKeyboard();
  // ponytail: the pad takes the screen's shape when a new drawing starts; turning the tablet
  // mid-drawing stretches it. Redraw from saved strokes if that bothers anyone.
  if (!hasInk) Object.assign(pad, { width: pad.clientWidth, height: pad.clientHeight });
  if (!hasInk) wipePad();
};
/** Where on the pad a finger is. @returns {[number, number]} */
const spot = (e) => {
  const box = pad.getBoundingClientRect();
  return [((e.clientX - box.left) * pad.width) / box.width, ((e.clientY - box.top) * pad.height) / box.height];
};
const drawTo = (e) => { ink.lineTo(...spot(e)); ink.stroke(); };
pad.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary) return; // a second finger or a resting palm does not draw
  pad.setPointerCapture(e.pointerId);
  Object.assign(ink, { lineWidth: 7, lineCap: 'round', lineJoin: 'round', strokeStyle: inkColor });
  ink.beginPath();
  ink.moveTo(...spot(e));
  drawTo(e); // a tap leaves a dot
  hasInk = true;
});
pad.addEventListener('pointermove', (e) => e.isPrimary && pad.hasPointerCapture(e.pointerId) && drawTo(e));
crayon.addEventListener('click', () => showPad(padBox.hidden));
document.getElementById('wipe').addEventListener('click', wipePad);
const takeDrawing = () => {
  const small = document.createElement('canvas');
  small.width = Math.min(SEND_WIDTH, pad.width);
  small.height = Math.round((pad.height * small.width) / pad.width);
  small.getContext('2d').drawImage(pad, 0, 0, small.width, small.height);
  wipePad();
  return small.toDataURL('image/png');
};
// Runs just before the widget sends (airplane button or Enter).
const beforeSend = () => {
  if (hasInk && chat.shadowRoot.querySelector('.submit-button, .disabled-button')) { // not while a reply is arriving
    // ponytail: drawings are kept in this tablet's saved chat, about 20 KB each, and a browser
    // allows about 5 MB. "New chat" empties it. Keep drawings out of the saved chat if it fills.
    chat.addMessage({ role: 'user', files: [{ src: takeDrawing(), type: 'image' }] });
    const box = typingBox();
    const noWords = box.classList.contains('text-input-placeholder') || !box.textContent.trim();
    if (noWords) chat.submitUserMessage({ text: '🖍️' }); // the widget will not send an empty message
  }
  showPad(false);
};
chat.addEventListener('click', (e) => path(e).some((n) => n.classList?.contains('input-button')) && (beforeSend(), closeKeyboard()), true);
chat.addEventListener('keydown', (e) => e.key === 'Enter' && !e.shiftKey && (beforeSend(), setTimeout(closeKeyboard)), true);

// The name the child gives the robot is kept on this tablet (it survives "New chat") and sent
// along with every message. Only a few fixed phrases set it, in English and Spanish.
// ponytail: fixed phrases, so "from now on you are Sparkle" is missed and "I will call you later"
// names the robot Later. Add phrases here as playtests find them.
const NAMING = /\b(?:your name is|your new name is|i(?:'ll| will| am going to|'m going to|'m gonna)? (?:call|name) you|can i call you|te llamas|tu nombre es|te (?:voy a llamar|llamo|llamar[eé]))\s+(\p{L}{2,20})/iu;
let robotName = localStorage.getItem('kidchat-robot') || '';
const showName = () => world.setName(robotName); // written under the owl
const learnName = (said) => {
  const name = said.match(NAMING)?.[1];
  if (!name) return;
  robotName = name[0].toUpperCase() + name.slice(1);
  localStorage.setItem('kidchat-robot', robotName);
  showName();
};
showName();

// Play: a tap on an empty part of the chat (not a message, the typing box or a button) puts the
// chat and all the buttons away, so every tap after that goes to the owl. One button brings them back.
const backToChat = document.getElementById('back');
const play = (on) => {
  document.body.classList.toggle('play', on);
  backToChat.hidden = !on;
  if (on) closeKeyboard();
};
const PARTS_OF_CHAT = ['message-bubble', 'input-button', 'text-input-container'];
chat.addEventListener('click', (e) => {
  const onSomething = path(e).some((n) => PARTS_OF_CHAT.some((part) => n.classList?.contains(part) || n.id === part));
  if (!onSomething) { play(true); world.poke(e); } // a tap on the owl itself also makes it dance again
});
backToChat.addEventListener('click', () => play(false));

// While the robot works out its answer, the owl thinks and the chat steps aside to show it, with
// no tap needed. The chat comes back by itself with the first words of the answer. An answer that
// comes at once (a graded sum) never hides the chat at all.
const THINK_AFTER = 300; // ms
let thinkSoon;
const thinks = (on) => {
  clearTimeout(thinkSoon);
  const set = () => {
    world.think(on);
    document.body.classList.toggle('thinking', on);
  };
  if (on) thinkSoon = setTimeout(set, THINK_AFTER);
  else { set(); play(false); } // back to the chat, even if the child tapped the owl about meanwhile
};

// Hand over the pieces of a reply as they arrive.
const eachPiece = async (reply, take) => {
  const reader = reply.body.pipeThrough(new TextDecoderStream()).getReader();
  // The pieces of one reply come one after another, so each is waited for inside the loop.
  // eslint-disable-next-line no-await-in-loop
  for (let part; !(part = await reader.read()).done; ) if (part.value) take(part.value);
};

// Orders the fixed words did not catch ("dance!", "wiggle like a worm") go to the model, which
// answers with moves from a fixed list, or with none for ordinary talk. This runs beside the chat
// reply and never holds it up. The moves come a line at a time as the model chooses them, so the
// owl starts on the first while the rest are still coming. A message with no letters (a number, a
// drawing) is not asked about.
const askOwl = async (said) => {
  if (!/\p{L}/u.test(said)) return;
  try {
    const reply = await fetch('/moves', { method: 'POST', body: JSON.stringify({ chat: chatId, kid: kidId, text: said }) });
    if (!reply.ok) return;
    let waiting = ''; // the line that has not all arrived yet
    let begun = false;
    await eachPiece(reply, (piece) => {
      const lines = (waiting + piece).split('\n');
      waiting = lines.pop();
      for (const line of lines) begun = world.run(JSON.parse(line), begun) || begun;
    });
  } catch { /* no moves is not worth telling a child about */ }
};

// The public page's answer: the tiny bot's emoji, which also move the owl (💃 dances) when the
// child gave no order. Wrapped as a Response so it is shown just like the server's.
const emojiReply = async (said, messages, moved) => {
  const { text } = await ask(tiny, said, turnsWith(messages.slice(0, -1), 'ai'));
  if (!moved) world.hear(text);
  return new Response(text);
};

// Show the robot's words in the chat as they arrive.
const showReply = async (reply, signals) => {
  signals.onOpen();
  glowNewest(false);
  await eachPiece(reply, (text) => signals.onResponse({ text: forFont(text) })); // ❤️ in ink, with an ink font
  signals.onClose();
  glowNewest(true);
};
chat.connect = {
  stream: true,
  handler: async (body, signals) => {
    try {
      const said = body.messages.at(-1).text ?? '';
      learnName(said);
      const moved = world.hear(said); // "jump!" makes the owl jump, whatever the robot goes on to say
      if (!moved && !STATIC) askOwl(said);
      // Words, plus the newest drawing so the robot can look at it again ("no, guess again!").
      const newest = body.messages.findLast((m) => m.files?.[0]?.src);
      const messages = body.messages.map((m) => ({ role: m.role, text: m.text, drawing: m === newest ? m.files[0].src : undefined }));
      thinks(true);
      const reply = STATIC
        ? await emojiReply(said, body.messages, moved)
        : await fetch('/chat', { method: 'POST', body: JSON.stringify({ chat: chatId, kid: kidId, robot: robotName, messages }) });
      thinks(false); // the first words are here
      if (!reply.ok) throw new Error(`the server answered ${reply.status}`);
      await showReply(reply, signals);
    } catch {
      thinks(false);
      signals.onResponse({ error: '😴 The robot is sleeping. Ask a grown-up! · El robot está durmiendo. ¡Pide ayuda a un adulto!' });
    }
  },
};

// 🆕 starts the game over and forgets everything it saved on this tablet: the chat and drawings, the
// robot's name, the owl's last moves, the emoji font and the ids. Nothing another game saved is
// touched. At home the device id stays, as the server keeps this child's math level under it.
// The page then loads again, so nothing forgotten lingers on screen.
const SAVED = ['kidchat', 'kidchat-id', 'kidchat-robot', 'kidchat-moves', 'emoji-font', ...(STATIC ? ['kidchat-kid'] : [])];
document.getElementById('new').addEventListener('click', () => {
  chat.clearMessages();
  for (const key of SAVED) localStorage.removeItem(key);
  location.reload();
});

// Full screen hides the browser's own bars, which matters most on a small tablet.
const full = document.getElementById('full');
if (document.documentElement.requestFullscreen) {
  full.hidden = false;
  full.addEventListener('click', () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()));
  // On a touch screen, the first touch goes full screen by itself (browsers only allow it from a touch).
  if (matchMedia('(pointer: coarse)').matches)
    document.addEventListener('pointerup', () => document.documentElement.requestFullscreen().catch(() => {}), { once: true });
}

// Keep the whole chat inside the part of the screen the keyboard leaves visible, and jump to the
// newest message whenever that part changes size. Some tablets shrink the page for the keyboard
// and some just cover it; measuring the visible part works for both.
const SHORT_SCREEN = 420; // px of visible height below which the title bar hides and text shrinks
const fitVisibleScreen = () => {
  const visible = window.visualViewport?.height ?? window.innerHeight;
  document.body.style.height = `${visible}px`;
  document.body.classList.toggle('short', visible < SHORT_SCREEN);
  window.scrollTo(0, 0);
  setTimeout(() => chat.scrollToBottom?.(), 50); // after the new size has been laid out
};
(window.visualViewport ?? window).addEventListener('resize', fitVisibleScreen);
fitVisibleScreen();

if (!STATIC) setUpMic(document.getElementById('mic'), chat, () => showPad(false));

document.body.classList.add('ready'); // the chat is set up: show it (see index.html)
