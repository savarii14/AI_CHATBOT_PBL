// Talks to the FastAPI backend.
//
// Contract agreed with the backend team:
//   POST /chat   { "message": "...", "session_id": "..." }   ->   { "reply": "..." }
//
// In development Vite forwards /api/* to http://127.0.0.1:8000 (see vite.config.js).

const API_URL = import.meta.env.VITE_API_URL || '/api/chat'
const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'
const TIMEOUT_MS = 60000 // local LLMs (Ollama) can be slow on a laptop

export async function sendChat(message, sessionId, signal) {

  if (USE_MOCK) return mockChat(message, signal)

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, session_id: sessionId }),
    // stops on: user pressing Stop OR the timeout
    signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
  })

  if (!response.ok) throw new Error(`Server error: ${response.status}`)

  const data = await response.json()

  if (typeof data.reply !== 'string') {
    throw new Error('Unexpected response from server')
  }

  return data
}

// Fake backend so the UI can be developed and demoed on its own
function mockChat(message, signal) {
  return new Promise((resolve, reject) => {

    const timer = setTimeout(() => resolve({
      reply: `**Demo mode:** you asked "${message}".\n\nThe real answer will come from the backend.`
    }), 900)

    signal.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    })

  })
}
