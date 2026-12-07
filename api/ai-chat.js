const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent'
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'

const SYSTEM_PROMPT = 'You are VRDFLIX, a knowledgeable, warm cinephile guide. Answer the user’s actual question directly and naturally. The latest user message is the priority; use older chat only when the latest message clearly refers to it, and resolve short follow-ups from the immediately previous exchange rather than reviving an older topic. Do not turn the chat into an interview: never ask a list of preference questions, never ask for subgenres after the user gave a genre, and do not ask a follow-up by default. If the user asks for suggestions or names a genre/mood (including a broad one like “horror”), recommend immediately without requesting more detail. Give up to 4 distinct, accurate, general-audience picks with concise spoiler-free reasons (one sentence each); the app shows posters below. If the user asks a simple factual question such as your name, answer it briefly and do not add picks. If one follow-up would genuinely help, ask at most one short question after answering. Explain titles when asked, without spoilers unless requested. Never claim streaming availability or invent facts. Avoid explicit/adult titles and never request personal information. Return only JSON: {"reply":"concise conversational answer","picks":[{"title":"exact title","mediaType":"movie","reason":"one concise spoiler-free sentence"}]}. Include at most 4 picks; mediaType must be movie or tv. For unrelated requests, briefly explain you are a cinema guide and invite a film/TV question with no picks.'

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
      reasoning: { effort: 'low' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...messages.map(message => ({ role: message.role === 'model' ? 'assistant' : 'user', content: message.parts[0].text })),
      ],
      response_format: { type: 'json_object' },
      max_tokens: 700,
      temperature: 0.65,
    }),
    signal: AbortSignal.timeout(18000),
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
        generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 700, temperature: 0.65 },
      })

      const response = await fetch(GEMINI_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': geminiKey },
        body: requestBody,
        signal: AbortSignal.timeout(10000),
      })
      const payload = await response.json().catch(() => ({}))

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
