const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.7-flash:generateContent'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' })

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) return res.status(503).json({ error: 'Gemini is not configured yet.' })

  const input = Array.isArray(req.body?.messages) ? req.body.messages : []
  const messages = input
    .filter(message => message && (message.role === 'user' || message.role === 'assistant') && typeof message.content === 'string')
    .slice(-10)
    .map(message => ({
      role: message.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: message.content.slice(0, 600) }],
    }))

  if (!messages.length || messages[messages.length - 1].role !== 'user') {
    return res.status(400).json({ error: 'Send a movie or series question first.' })
  }

  try {
    const response = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: 'You are VRDFLIX, a friendly movie and TV discovery assistant. Recommend films or series based on genres, moods, and titles the user likes. Keep the reply concise and useful. Do not claim a title is available to stream. Never request personal information. Recommend general-audience titles and avoid explicit/adult titles. Return only JSON in this shape: {"reply":"one or two helpful sentences","picks":[{"title":"exact title","mediaType":"movie"}]}. Include at most 4 picks. Use mediaType movie or tv. If the request is unrelated to film/TV discovery, politely ask for a genre, mood, or title instead and return an empty picks array.' }],
        },
        contents: messages,
        generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 500, temperature: 0.65 },
      }),
      signal: AbortSignal.timeout(25000),
    })

    const payload = await response.json().catch(() => ({}))
    if (!response.ok) {
      return res.status(response.status === 429 ? 429 : 502).json({
        error: response.status === 429 ? 'Gemini free-tier limit reached for now.' : 'Gemini could not answer right now.',
      })
    }

    const content = payload.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('')
    if (typeof content !== 'string' || !content.trim()) {
      return res.status(502).json({ error: 'Gemini returned an empty reply.' })
    }

    return res.status(200).json({ reply: content })
  } catch {
    return res.status(502).json({ error: 'Gemini could not be reached.' })
  }
}
