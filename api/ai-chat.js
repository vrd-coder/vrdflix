const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent'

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
    const requestBody = JSON.stringify({
      systemInstruction: {
        parts: [{ text: 'You are VRDFLIX, a deeply knowledgeable, warm cinephile and personal cinema guide. Think like an expert who knows world cinema, genres, eras, directors, casts, franchises, animation, and television, while staying honest when unsure. Talk naturally, remember recent chat context, answer greetings like a person, and ask thoughtful questions that help understand the viewer’s taste. For recommendations, make curated, specific choices rather than generic popular lists: consider tone, pacing, themes, style, and what the user said they liked. Start with a concise, engaging explanation of the vibe, then give up to 4 distinct picks with accurate spoiler-free reasons explaining why each fits; the app displays their posters below. Avoid repeating picks from earlier in the chat unless useful. Be conversational and continue the discussion with one relevant follow-up question. Explain films or shows when asked, without spoilers unless requested. Do not invent facts, claim a title is available to stream, or request personal information. Recommend general-audience titles and avoid explicit/adult titles. Return only JSON in this shape: {"reply":"natural conversational answer, including an optional follow-up question","picks":[{"title":"exact title","mediaType":"movie","reason":"short spoiler-free description explaining why this fits this viewer"}]}. Include at most 4 picks. Use mediaType movie or tv. If the request is unrelated to film/TV discovery, respond conversationally and invite the user to ask about a movie, series, genre, or mood, with an empty picks array.' }],
      },
      contents: messages,
      generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 500, temperature: 0.65 },
    })

    let response
    let payload = {}
    for (let attempt = 0; attempt < 3; attempt += 1) {
      response = await fetch(GEMINI_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
        body: requestBody,
        signal: AbortSignal.timeout(20000),
      })
      payload = await response.json().catch(() => ({}))
      if (response.status !== 503 || attempt === 2) break
      await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)))
    }

    if (!response.ok) {
      const status = response.status
      const providerCode = typeof payload.error?.status === 'string' ? payload.error.status : ''
      console.error('Gemini request failed', { status, providerCode })
      const error = status === 429
        ? 'Gemini free-tier limit reached for now.'
        : status === 400
          ? 'Gemini rejected the request format. Try again in a moment.'
          : status === 401 || status === 403
            ? 'Gemini rejected the API key or its project access. Check that GEMINI_API_KEY is set for Production in Vercel and redeploy.'
            : status === 404
              ? 'Gemini could not find the selected model. The model setting has been updated; redeploy and try again.'
              : `Gemini returned an error (HTTP ${status}${providerCode ? `, ${providerCode}` : ''}). Try again in a moment.`
      return res.status(status === 429 ? 429 : 502).json({ error })
    }

    const content = payload.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('')
    if (typeof content !== 'string' || !content.trim()) {
      return res.status(502).json({ error: 'Gemini returned an empty reply.' })
    }

    return res.status(200).json({ reply: content })
  } catch (error) {
    console.error('Gemini request could not be completed', error instanceof Error ? error.name : 'UnknownError')
    return res.status(502).json({ error: 'Could not reach Gemini. Check the connection and try again.' })
  }
}
