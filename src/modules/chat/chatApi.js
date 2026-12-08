/**
 * Assistant transport. The backend is not built yet.
 *
 * To connect the FastAPI service later, create `.env.local` with
 *   VITE_CHAT_API_URL=http://localhost:8000/chat
 * The endpoint should accept POST { message: string, history: {role, content}[] }
 * and return { reply: string }.
 */
const ENDPOINT = import.meta.env.VITE_CHAT_API_URL;

export const isConnected = Boolean(ENDPOINT);

const PLACEHOLDER_REPLY =
  "I'm not connected to my backend yet, so I can't answer that properly. " +
  "Once the FastAPI service is live I'll answer from Pranjal's CV. For now, the sections " +
  'on this page cover it, or you can email pranjalsapkota77@gmail.com.';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function askAssistant(message, history = []) {
  if (!ENDPOINT) {
    await wait(900);
    return { reply: PLACEHOLDER_REPLY, placeholder: true };
  }
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, history }),
  });
  if (!res.ok) throw new Error(`Assistant request failed (${res.status})`);
  const data = await res.json();
  return { reply: String(data.reply ?? '') };
}
