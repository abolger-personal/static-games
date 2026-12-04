// Talk instead of typing. Tap the microphone, talk, tap again: the words appear in the typing box
// for the child to read (and fix) before sending. The recording goes to the family Mac only.
const LISTEN_SECONDS = 20;

const showOn = (mic, emoji, on = false) => { mic.textContent = emoji; mic.classList.toggle('on', on); };

/** Put words in the chat widget's typing box, as if typed. */
const putInTypingBox = (chat, words) => {
  const box = chat.shadowRoot.getElementById('text-input');
  box.classList.remove('text-input-placeholder');
  box.textContent = words;
  box.dispatchEvent(new Event('input', { bubbles: true }));
};

/** Record until `stop` is called or LISTEN_SECONDS pass, then turn it into text on the Mac. */
async function listen(mic, chat, keep) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const parts = [];
  const recorder = keep(new MediaRecorder(stream));
  recorder.addEventListener('dataavailable', (e) => { parts.push(e.data); });
  const stopped = new Promise((done) => { recorder.addEventListener('stop', done); });
  recorder.start();
  showOn(mic, '⏹️', true);
  const limit = setTimeout(() => recorder.stop(), LISTEN_SECONDS * 1000);
  await stopped;
  clearTimeout(limit);
  stream.getTracks().forEach((track) => track.stop());
  showOn(mic, '⏳');
  const heard = await fetch('/hear', { method: 'POST', body: new Blob(parts, { type: recorder.mimeType }) });
  const words = heard.ok ? await heard.text() : '';
  if (words) putInTypingBox(chat, words);
  return words;
}

/** Make `mic` a talk button for `chat`. It shows only where the browser allows the microphone
 * (HTTPS). `beforeListening` runs on each tap first. */
export function setUpMic(mic, chat, beforeListening = () => {}) {
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return;
  let recorder;
  const keep = (r) => (recorder = r);
  mic.hidden = false;
  mic.addEventListener('click', () => {
    beforeListening();
    if (recorder?.state === 'recording') return recorder.stop();
    return listen(mic, chat, keep)
      .catch(() => '')
      .then((words) => {
        showOn(mic, words ? '🎤' : '🤷'); // shrug: did not hear anything, or the microphone is blocked
        setTimeout(() => showOn(mic, '🎤'), 2000);
      });
  });
}
