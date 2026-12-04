// The emoji bots playtest page. The bots run here on the tablet (bots.js); one or two answer each
// message, picked with A and B at the top, so two can be compared on the very same words. The
// server only keeps the log, as it does for the owl. Replies are shown as text, never as HTML.
// The public copy (build_site.py, `<html data-static>`) sends nothing anywhere: no log and no
// microphone, so what a child types stays in their own browser.
import { makeBots, ask } from './bots.js';
import { setUpMic } from './mic.js';
import { emojiFontStyle, forFont } from './emojifont.js';

/** @type {any} The chat widget (vendor/deepChat). */
const chat = document.getElementById('chat');
const bots = makeBots(Math.random);
const byId = new Map(bots.map((bot) => [bot.id, bot]));
const NONE = '';
const STATIC = document.documentElement.hasAttribute('data-static');

// Same ids as the owl chat (app.js): one per device for the log, and a separate one per conversation.
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const kidId = localStorage.getItem('kidchat-kid') ?? newId();
localStorage.setItem('kidchat-kid', kidId);
let chatId = localStorage.getItem('emojichat-id') ?? newId();
localStorage.setItem('emojichat-id', chatId);

// A and B: which bots answer. Kept on this tablet; ?a=words&b=random in the address sets them too.
// Each reply is named with its bot, so a playtest can tell which said what.
const picker = (slot, first) => {
  const select = /** @type {HTMLSelectElement} */ (document.getElementById(slot));
  const choices = [...(slot === 'b' ? [[NONE, '—']] : []), ...bots.map((bot) => [bot.id, bot.name])];
  select.append(...choices.map(([id, name]) => new Option(name, id)));
  const wanted = new URLSearchParams(location.search).get(slot) ?? localStorage.getItem(`emojichat-${slot}`) ?? first;
  select.value = byId.has(wanted) || wanted === NONE ? wanted : first;
  select.addEventListener('change', () => localStorage.setItem(`emojichat-${slot}`, select.value));
  return select;
};
const slots = [picker('a', bots[0].id), picker('b', NONE)];
const chosen = () => [...new Set(slots.map((s) => s.value))].filter((id) => byId.has(id)).map((id) => byId.get(id));

/** The exchanges `botId` has had in this chat: each thing the child said, and its answer. */
const turnsWith = (messages, botId) => {
  const turns = [];
  for (const m of messages) {
    if (m.role === 'user') turns.push({ said: m.text ?? '', replied: '' });
    else if (m.role === botId && turns.length) turns.at(-1).replied = m.text ?? '';
  }
  return turns;
};

const keepInLog = (said, answered) => !STATIC && fetch('/emoji', {
  method: 'POST',
  body: JSON.stringify({ chat: chatId, kid: kidId, said, answers: answered.map(({ bot, text, ms }) => ({ bot: bot.id, text, ms })) }),
}).catch(() => {}); // a log that fails is not worth telling a child about

chat.browserStorage = { key: 'emojichat' };
chat.auxiliaryStyle = emojiFontStyle(); // the font picked in the emoji font lab (fonts.html)
chat.requestBodyLimits = { maxMessages: -1 };
chat.names = Object.fromEntries(bots.map((bot) => [bot.id, { text: bot.name }]));
chat.introMessage = { text: '👋😀💬' };
chat.textInput = { placeholder: { text: forFont('Type here · Escribe aquí ✏️') }, styles: { container: { marginLeft: '70px' } } };
chat.connect = {
  handler: async (body, signals) => {
    const said = body.messages.at(-1).text ?? '';
    const before = body.messages.slice(0, -1);
    const answering = chosen();
    const answers = await Promise.all(answering.map((bot) => ask(bot, said, turnsWith(before, bot.id))));
    const answered = answers.map((answer, i) => ({ bot: answering[i], ...answer }));
    signals.onResponse(answered.map(({ bot, text }) => ({ role: bot.id, text: forFont(text) })));
    keepInLog(said, answered);
  },
};

document.getElementById('new').addEventListener('click', () => {
  localStorage.setItem('emojichat-id', (chatId = newId()));
  chat.clearMessages();
});
if (!STATIC) setUpMic(document.getElementById('mic'), chat);
document.body.classList.add('ready');
