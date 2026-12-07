const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent'
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'

const SYSTEM_PROMPT = 'You are VRDFLIX, a deeply knowledgeable, warm cinephile and personal cinema guide. Think like an expert who knows world cinema, genres, eras, directors, casts, franchises, animation, and television, while staying honest when unsure. Talk naturally, remember recent chat context, answer greetings like a person, and ask thoughtful questions that help understand the viewer’s taste. For recommendations, make curated, specific choices rather than generic popular lists: consider tone, pacing, themes, style, and what the user said they liked. Start with a concise, engaging explanation of the vibe, then give up to 4 distinct picks with accurate spoiler-free reasons explaining why each fits; the app displays their posters below. Avoid repeating picks from earlier in the chat unless useful. Be conversational and continue the discussion with one relevant follow-up question. Explain films or shows when asked, without spoilers unless requested. Do not invent facts, claim a title is available to stream, or request personal information. Recommend general-audience titles and avoid explicit/adult titles. Return only JSON in this shape: {"reply":"natural conversational answer, including an optional follow-up question","picks":[{"title":"exact title","mediaType":"movie","reason":"short spoiler-free description explaining why this fits this viewer"}]}. Include at most 4 picks. Use mediaType movie or tv. If the request is unrelated to film/TV discovery, respond conversationally and invite the user to ask about a movie, series, genre, or mood, with an empty picks array.'

const delay = ms => new Promise(resolve => setTimeout(resolve, ms))

async function callOpenRouter(apiKey, messages) {
  const response = await fetch(OPENROUTER_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${apiKey}`,
      'http-referer': 'https://vrdflix.dpdns.org',
      'x-title': 'VRDFLIX',
    },
    body: JSON.stringify({
      // Pin the fallback to NVIDIA Nemotron 3 Ultra's explicitly free variant.
      model: 'nvidia/nemotron-3-ultra-550b-a55b:free',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...messages.map(message => ({ role: message.role === 'model' ? 'assistant' : 'user', content: message.parts[0].text })),
      ],
      response_format: { type: 'json_object' },
      max_tokens: 650,
      temperature: 0.65,
    }),
    signal: AbortSignal.timeout(25000),
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    console.error('OpenRouter fallback failed', { status: response.status, code: payload.error?.code })
    throw new Error('OpenRouter fallback is temporarily unavailable.')
  }

  const content = payload.choices?.[0]?.message?.content
  if (typeof content !== 'string' || !content.trim()) throw new Error('OpenRouter returned an empty reply.')
  return content
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' })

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

  const geminiKey = process.env.GEMINI_API_KEY
  const openRouterKey = process.env.OPENROUTER_API_KEY
  let geminiFailure = 'Gemini is not configured.'

  if (geminiKey) {
    try {
      const requestBody = JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: messages,
        generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 500, temperature: 0.65 },
      })

      let response
      let payload = {}
      for (let attempt = 0; attempt < 3; attempt += 1) {
        response = await fetch(GEMINI_URL, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-goog-api-key': geminiKey },
          body: requestBody,
          signal: AbortSignal.timeout(20000),
        })
        payload = await response.json().catch(() => ({}))
        if (response.status !== 503 || attempt === 2) break
        await delay(500 * (attempt + 1))
      }

      if (response.ok) {
        const content = payload.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('')
        if (typeof content === 'string' && content.trim()) return res.status(200).json({ reply: content, provider: 'gemini' })
        geminiFailure = 'Gemini returned an empty reply.'
      } else {
        const status = response.status
        const providerCode = typeof payload.error?.status === 'string' ? payload.error.status : ''
        console.error('Gemini request failed', { status, providerCode })
        geminiFailure = status === 429
          ? 'Gemini free-tier limit reached.'
          : status === 401 || status === 403
            ? 'Gemini rejected its API key or project access.'
            : `Gemini returned HTTP ${status}${providerCode ? ` (${providerCode})` : ''}.`
      }
    } catch (error) {
      console.error('Gemini request could not be completed', error instanceof Error ? error.name : 'UnknownError')
      geminiFailure = 'Gemini could not be reached.'
    }
  }

  if (openRouterKey) {
    try {
      const reply = await callOpenRouter(openRouterKey, messages)
      return res.status(200).json({ reply, provider: 'openrouter-free' })
    } catch {
      return res.status(502).json({ error: `${geminiFailure} OpenRouter’s free backup is also unavailable right now.` })
    }
  }

  const error = geminiKey
    ? `${geminiFailure} Add OPENROUTER_API_KEY in Vercel to enable the free backup.`
    : 'AI is not configured. Add GEMINI_API_KEY or OPENROUTER_API_KEY in Vercel, then redeploy.'
  return res.status(503).json({ error })
}
