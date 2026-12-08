/**
 * Assistant drawer UI. Rendering uses textContent only (no HTML injection).
 */
import { askAssistant, isConnected } from './chatApi.js';

const GREETING = isConnected
  ? "Hi, I'm Pranjal's portfolio assistant. Ask me about his projects, skills or experience."
  : "Hi, I'm Pranjal's portfolio assistant. I'm in preview: soon I'll answer questions about his projects, skills and experience straight from his CV.";

export function initChat() {
  const root = document.querySelector('[data-chat]');
  if (!root) return;
  const log = root.querySelector('[data-chat-log]');
  const form = root.querySelector('[data-chat-form]');
  const input = form.querySelector('input');
  const send = form.querySelector('button');
  const suggest = root.querySelector('[data-chat-suggest]');
  const history = [];
  let opener = null;
  let pending = false;
  root.inert = true;

  function bubble(role, text) {
    const el = document.createElement('div');
    el.className = `msg msg--${role}`;
    if (role === 'bot') {
      const who = document.createElement('span');
      who.className = 'msg__who label';
      who.textContent = 'Assistant';
      el.append(who);
    }
    const body = document.createElement('span');
    body.textContent = text;
    el.append(body);
    log.append(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }

  function typing() {
    const el = document.createElement('div');
    el.className = 'msg msg--bot';
    el.setAttribute('aria-label', 'Assistant is typing');
    const dots = document.createElement('span');
    dots.className = 'typing';
    dots.innerHTML = '<i></i><i></i><i></i>';
    el.append(dots);
    log.append(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }

  async function ask(text) {
    const message = text.trim();
    if (!message || pending) return;
    pending = true;
    send.disabled = true;
    input.value = '';
    suggest.hidden = true;
    bubble('user', message);
    history.push({ role: 'user', content: message });
    const dots = typing();
    try {
      const { reply } = await askAssistant(message, history.slice(-10));
      dots.remove();
      bubble('bot', reply);
      history.push({ role: 'assistant', content: reply });
    } catch (err) {
      dots.remove();
      bubble('note', 'Something went wrong reaching the assistant. Please try again in a moment.');
      console.error(err);
    } finally {
      pending = false;
      send.disabled = false;
      input.focus();
    }
  }

  function open(trigger) {
    opener = trigger || document.activeElement;
    if (!log.childElementCount) bubble('bot', GREETING);
    root.inert = false;
    root.classList.add('is-open');
    document.documentElement.classList.add('chat-open');
    setTimeout(() => input.focus({ preventScroll: true }), 80);
  }

  function close() {
    root.classList.remove('is-open');
    root.inert = true;
    document.documentElement.classList.remove('chat-open');
    opener?.focus?.({ preventScroll: true });
  }

  document.querySelectorAll('[data-chat-open]').forEach((b) => b.addEventListener('click', () => open(b)));
  root.querySelectorAll('[data-chat-close]').forEach((b) => b.addEventListener('click', close));
  form.addEventListener('submit', (e) => { e.preventDefault(); ask(input.value); });
  suggest.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => ask(b.textContent)));

  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    const f = [...root.querySelectorAll('button:not([disabled]), input')].filter((el) => !el.closest('[hidden]'));
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
}
