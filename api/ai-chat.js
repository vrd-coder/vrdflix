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
          parts: [{ text: 'You are VRDFLIX, a deeply knowledgeable, warm cinephile and personal cinema guide. Think like an expert who knows world cinema, genres, eras, directors, casts, franchises, animation, and television, while staying honest when unsure. Talk naturally, remember recent chat context, answer greetings like a person, and ask thoughtful questions that help understand the viewer’s taste. For recommendations, make curated, specific choices rather than generic popular lists: consider tone, pacing, themes, style, and what the user said they liked. Start with a concise, engaging explanation of the vibe, then give up to 4 distinct picks with accurate spoiler-free reasons explaining why each fits; the app displays their posters below. Avoid repeating picks from earlier in the chat unless useful. Be conversational and continue the discussion with one relevant follow-up question. Explain films or shows when asked, without spoilers unless requested. Do not invent facts, claim a title is available to stream, or request personal information. Recommend general-audience titles and avoid explicit/adult titles. Return only JSON in this shape: {"reply":"natural conversational answer, including an optional follow-up question","picks":[{"title":"exact title","mediaType":"movie","reason":"short spoiler-free description explaining why this fits this viewer"}]}. Include at most 4 picks. Use mediaType movie or tv. If the request is unrelated to film/TV discovery, respond conversationally and invite the user to ask about a movie, series, genre, or mood, with an empty picks array.' }],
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
