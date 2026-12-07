import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { MessageSquare, PanelLeft, Plus, Send, Sparkles, X } from 'lucide-react'
import Navbar from '../components/Navbar'
import InfoModal from '../components/InfoModal'
import { getCountryCatalog, getFullDetails, getGenreCatalog, getHomeCatalog, searchTmdb, type TmdbItem } from '../lib/tmdb'
import { useInfoModalRoute } from '../hooks/useInfoModalRoute'

type AiMessage = { id: string; role: 'user' | 'assistant'; text: string; recommendations?: TmdbItem[]; recommendationNotes?: string[] }
type AiChat = { id: string; title: string; updatedAt: number; messages: AiMessage[] }
const STORAGE_KEY = 'vrdflix_ai_chats'
const CREATOR_HANDLE = '@pinkmanonmars'
const CREATOR_INSTAGRAM_URL = 'https://www.instagram.com/pinkmanonmars/'
const CREATOR_CREDIT_LINES = [
  `I was created by ${CREATOR_HANDLE}, the person behind VRDFLIX.`,
  `The human who built VRDFLIX is ${CREATOR_HANDLE}.`,
  `My creator is ${CREATOR_HANDLE} — the maker of VRDFLIX.`,
  `Credit for creating me goes to ${CREATOR_HANDLE}, who made VRDFLIX.`,
  `I'm VRDFLIX's cinema guide, created by ${CREATOR_HANDLE}.`,
]

const genreMatches: { name: string; id: number; tvId?: number; terms: string[] }[] = [
  { name: 'horror', id: 27, tvId: 9648, terms: ['horror', 'scary', 'terrifying', 'spooky'] },
  { name: 'action', id: 28, tvId: 10759, terms: ['action', 'fight', 'adrenaline'] },
  { name: 'comedy', id: 35, terms: ['comedy', 'funny', 'laugh', 'humor'] },
  { name: 'science fiction', id: 878, tvId: 10765, terms: ['sci-fi', 'science fiction', 'space', 'aliens'] },
  { name: 'romance', id: 10749, tvId: 10766, terms: ['romance', 'romantic', 'love story'] },
  { name: 'thriller', id: 53, tvId: 9648, terms: ['thriller', 'suspense', 'mystery'] },
  { name: 'adventure', id: 12, tvId: 10759, terms: ['adventure', 'quest', 'exploration'] },
  { name: 'animation', id: 16, tvId: 16, terms: ['animation', 'animated', 'anime'] },
  { name: 'fantasy', id: 14, tvId: 10765, terms: ['fantasy', 'magic', 'magical'] },
  { name: 'crime', id: 80, terms: ['crime', 'detective', 'heist'] },
  { name: 'drama', id: 18, terms: ['drama', 'emotional', 'serious'] },
  { name: 'family', id: 10751, tvId: 10751, terms: ['family', 'kids', 'children'] },
]

function readChats(): AiChat[] {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(saved) ? saved.filter(chat => chat?.id && Array.isArray(chat.messages)).slice(0, 30) : []
  } catch {
    return []
  }
}

function makeId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function isGreeting(prompt: string) {
  return /^(hi|hello|hey|heya|hiya|yo|good morning|good afternoon|good evening)(?: there)?[!. ,]*$/i.test(prompt.trim())
}

function isNameQuestion(prompt: string) {
  return /\b(?:what(?:'s| is) your name|who are you)\b/i.test(prompt.trim())
}

function isCreatorQuestion(prompt: string) {
  return /\bwho\s+(?:made|created|built|developed)\s+(?:you|this\s+ai|vrdflix)\b|\bwho(?:'s|\s+is)\s+(?:your\s+)?(?:creator|maker)\b|\bwho(?:'s|\s+is)\s+behind\s+(?:you|vrdflix)\b/i.test(prompt.trim())
}

function getCreatorCredit() {
  return CREATOR_CREDIT_LINES[Math.floor(Math.random() * CREATOR_CREDIT_LINES.length)]
}

function renderMessageText(text: string) {
  return text.split(CREATOR_HANDLE).map((part, index) => part === CREATOR_HANDLE
    ? <a key={`creator-${index}`} href={CREATOR_INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">{part}</a>
    : part)
}

function isWhereFollowup(prompt: string) {
  return /^(?:where|where are they|where are the movies|where are the shows)[?!.,\s]*$/i.test(prompt.trim())
}

async function findRecommendations(prompt: string) {
  const lower = prompt.toLowerCase()
  const safePicks = (items: TmdbItem[]) => items.filter(item => item.rating !== 'R')
  const askedForRecommendations = /recommend|suggest|pick|surprise|anything|movie|film|series|show/i.test(lower)
  if (isGreeting(prompt)) {
    return {
      items: [],
      text: "Hey there! I'm your VRDFLIX cinema guide.\n\nWhether you're looking for a personalized recommendation, want to know what a movie or series is about, or need help deciding what to watch tonight, I'm here to help.\n\nWhat kind of vibe or genre are you in the mood for right now?",
    }
  }
  if (isNameQuestion(prompt)) {
    return { items: [], text: "I'm VRDFLIX, your cinema guide." }
  }
  const similarMatch = prompt.match(/(?:similar to|like|because i liked)\s+(.+?)(?:[?.!,]|$)/i)
  const titleToMatch = similarMatch?.[1]?.trim()
  if (titleToMatch) {
    const matches = await searchTmdb(titleToMatch)
    const target = safePicks(matches).find(item => item.title.toLowerCase() === titleToMatch.toLowerCase()) || safePicks(matches)[0]
    if (target) {
      const details = await getFullDetails(target.id, target.mediaType)
      const recs = safePicks(details.universe?.length ? details.universe : details.recommended?.length ? details.recommended : details.similar || [])
      if (recs.length) return { items: recs.slice(0, 4), text: `If you liked ${target.title}, these are the closest picks in the catalog.` }
    }
  }

  const indianContent = /\b(bollywood|indian|hindi)\b/i.test(lower)
  if (indianContent) {
    const wantsSeries = /\b(series|show|shows|tv)\b/.test(lower)
    const genre = genreMatches.find(match => match.terms.some(term => lower.includes(term)))
    const type = wantsSeries ? 'tv' : 'movie'
    const genreId = genre ? (wantsSeries ? genre.tvId || genre.id : genre.id) : undefined
    const items = safePicks(await getCountryCatalog('IN', type, 2, 'hi', genreId)).slice(0, 4)
    return {
      items,
      text: items.length
        ? `Here are four ${genre ? `${genre.name} ` : ''}Hindi ${wantsSeries ? 'series' : 'movies'} to check out. Open a poster to see more.`
        : 'I could not find matching Hindi titles in the catalog just now. Try again in a moment.',
      notes: items.map(item => item.overview || 'A popular Hindi-language pick from the catalog.'),
    }
  }

  const genre = genreMatches.find(match => match.terms.some(term => lower.includes(term)))
  if (genre) {
    const wantsSeries = /\b(series|show|shows|tv)\b/.test(lower)
    const items = safePicks(await getGenreCatalog(wantsSeries ? genre.tvId || genre.id : genre.id, wantsSeries ? 'tv' : 'movie', 2))
    return {
      items: items.slice(0, 4),
      text: items.length
        ? `Here are four ${genre.name} ${wantsSeries ? 'series' : 'movies'} worth starting with. Pick a poster to explore one.`
        : 'I could not load that catalog right now. Try again in a moment.',
      notes: items.slice(0, 4).map(item => item.overview || `A popular ${genre.name} ${wantsSeries ? 'series' : 'movie'} to add to your watchlist.`),
    }
  }

  const directMatches = safePicks(await searchTmdb(prompt))
  if (directMatches.length) {
    return { items: directMatches.slice(0, 4), text: 'I found these catalog matches. Open any title for details and watch options.' }
  }

  if (askedForRecommendations) {
    const catalog = await getHomeCatalog()
    return { items: safePicks(catalog.trending).slice(0, 4), text: 'Here are a few trending picks to get you started. Tell me a genre, mood, or title you liked to narrow them down.' }
  }

  return {
    items: [],
    text: 'I can recommend movies and series by genre or mood, or find titles similar to something you liked. Name a genre, a title, or just say “surprise me”.',
  }
}

async function askFreeModel(prompt: string, history: AiMessage[]) {
  const messages = [
    ...history.filter(message => message.role === 'user' || message.role === 'assistant').slice(-6).map(message => ({ role: message.role, content: message.text })),
    { role: 'user', content: prompt },
  ]
  const response = await fetch('/api/ai-chat', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ messages }),
  })
  if (!response.ok) {
    const failure = await response.json().catch(() => ({}))
    throw new Error(typeof failure.error === 'string' ? failure.error : 'Free AI is unavailable.')
  }

  const result = await response.json()
  const raw = String(result.reply || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  let parsed: { reply?: unknown; picks?: unknown }
  try {
    parsed = JSON.parse(raw)
  } catch {
    // Providers can occasionally truncate otherwise valid JSON. Keep the chat
    // useful by falling back to catalog-backed picks instead of exposing a
    // JSON.parse error to the viewer.
    const expectsRecommendations = /recommend|suggest|pick|surprise|movie|film|series|show|horror|action|comedy|thriller|bollywood|indian|hindi/i.test(prompt)
    if (expectsRecommendations) return findRecommendations(prompt)

    const replyMatch = raw.match(/"reply"\s*:\s*"((?:\\.|[^"\\])*)/)
    if (replyMatch?.[1]) {
      let recoveredReply = replyMatch[1]
      try { recoveredReply = JSON.parse(`"${recoveredReply}"`) } catch {
        recoveredReply = recoveredReply.replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t').replace(/\\"/g, '"').replace(/\\\\/g, '\\')
      }
      if (recoveredReply.trim()) return { text: recoveredReply.trim(), items: [] }
    }

    return { text: 'I had trouble formatting that reply. Try asking me again.', items: [] }
  }
  const picks = Array.isArray(parsed.picks) ? parsed.picks.slice(0, 4) : []
  const matches = await Promise.all(picks.map(async (pick: any) => {
    const title = typeof pick?.title === 'string' ? pick.title.trim() : ''
    const mediaType = pick?.mediaType === 'tv' ? 'tv' : 'movie'
    if (!title) return null
    const items = await searchTmdb(title)
    const safeItems = items.filter(item => item.rating !== 'R' && item.mediaType === mediaType)
    const item = safeItems.find(item => item.title.toLowerCase() === title.toLowerCase()) || safeItems[0] || null
    return item ? { item, note: typeof pick?.reason === 'string' ? pick.reason.trim() : '' } : null
  }))

  const resolved = matches.filter((match): match is { item: TmdbItem; note: string } => Boolean(match))
  const expectsRecommendations = /recommend|suggest|pick|surprise|movie|film|series|show|horror|action|comedy|thriller|bollywood|indian|hindi/i.test(prompt)
  if (expectsRecommendations && resolved.length === 0) return findRecommendations(prompt)

  return {
    text: typeof parsed.reply === 'string' && parsed.reply.trim() ? parsed.reply.trim() : 'I could not find a matching title in the catalog. Try another title or genre.',
    items: resolved.map(match => match.item),
    notes: resolved.map(match => match.note || match.item.overview || ''),
  }
}

export default function AiModePage() {
  const [chats, setChats] = useState<AiChat[]>(readChats)
  const [activeChatId, setActiveChatId] = useState<string | null>(() => readChats()[0]?.id || null)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const { info, openInfo, closeInfo } = useInfoModalRoute()
  const activeChat = useMemo(() => chats.find(chat => chat.id === activeChatId) || null, [activeChatId, chats])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(chats.slice(0, 30)))
  }, [chats])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [activeChat?.messages.length, loading])

  useEffect(() => {
    inputRef.current?.focus()
  }, [activeChatId])

  const startNewChat = () => {
    setActiveChatId(null)
    setInput('')
    setSidebarOpen(false)
  }

  const openRecommendation = (item: TmdbItem) => {
    if (item.mediaType === 'tv' && item.originalLanguage === 'ja' && item.genres?.includes('Animation')) {
      window.open(`https://www.enma.lol/search?keyword=${encodeURIComponent(item.title)}`, '_blank', 'noopener,noreferrer')
      return
    }
    openInfo(item)
  }

  const deleteChat = (id: string) => {
    setChats(current => current.filter(chat => chat.id !== id))
    if (activeChatId === id) setActiveChatId(null)
  }

  const sendMessage = async (event?: FormEvent) => {
    event?.preventDefault()
    const prompt = input.trim()
    if (!prompt || loading) return

    const chatId = activeChatId || makeId()
    const userMessage: AiMessage = { id: makeId(), role: 'user', text: prompt }
    setActiveChatId(chatId)
    setInput('')
    setLoading(true)
    setChats(current => {
      const existing = current.find(chat => chat.id === chatId)
      if (existing) return current.map(chat => chat.id === chatId
        ? { ...chat, updatedAt: Date.now(), messages: [...chat.messages, userMessage] }
        : chat)
      return [{ id: chatId, title: prompt.length > 34 ? `${prompt.slice(0, 34).trim()}…` : prompt, updatedAt: Date.now(), messages: [userMessage] }, ...current].slice(0, 30)
    })

    try {
      let result
      if (isGreeting(prompt)) {
        result = await findRecommendations(prompt)
      } else if (isCreatorQuestion(prompt)) {
        result = { items: [], text: getCreatorCredit() }
      } else if (isNameQuestion(prompt)) {
        result = { items: [], text: "I'm VRDFLIX, your cinema guide." }
      } else if (isWhereFollowup(prompt)) {
        const previousUserPrompt = activeChat?.messages.slice().reverse().find(message => message.role === 'user')?.text || ''
        const previousAssistant = activeChat?.messages.slice().reverse().find(message => message.role === 'assistant')
        const previousAskedForPicks = /recommend|suggest|pick|movie|film|series|show|horror|action|comedy|thriller|bollywood|indian|hindi/i.test(previousUserPrompt)
        if (previousAskedForPicks && previousAssistant && !previousAssistant.recommendations?.length) {
          result = await findRecommendations(previousUserPrompt)
          if (result.items.length) result.text = `Sorry, those didn’t show up earlier. ${result.text}`
        } else {
          result = { items: [], text: 'The poster cards appear below the recommendation message. Scroll down in the chat to see them.' }
        }
      } else {
        try {
          result = await askFreeModel(prompt, activeChat?.messages || [])
        } catch (error) {
          const message = error instanceof Error ? error.message : ''
          if (/not configured/i.test(message)) {
            result = await findRecommendations(prompt)
            result = {
              ...result,
              text: `${result.text}\n\nThe full cinephile chat is not connected yet. Add GEMINI_API_KEY in Vercel → Project Settings → Environment Variables and redeploy to enable it. Keep the key private; don’t paste it into chat.`,
            }
          } else {
          result = await findRecommendations(prompt)
            result = { ...result, text: `${message || 'AI chat is temporarily unavailable.'} ${result.text}` }
          }
        }
      }
      const assistantMessage: AiMessage = { id: makeId(), role: 'assistant', text: result.text, recommendations: result.items, recommendationNotes: result.notes }
      setChats(current => current.map(chat => chat.id === chatId
        ? { ...chat, updatedAt: Date.now(), messages: [...chat.messages, assistantMessage] }
        : chat))
    } catch {
      const assistantMessage: AiMessage = { id: makeId(), role: 'assistant', text: 'I could not reach the catalog just now. Check your connection and try again.' }
      setChats(current => current.map(chat => chat.id === chatId
        ? { ...chat, updatedAt: Date.now(), messages: [...chat.messages, assistantMessage] }
        : chat))
    } finally {
      setLoading(false)
    }
  }

  const onInputKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void sendMessage()
    }
  }

  return (
    <div className="ai-mode-page">
      <Navbar onInfo={openInfo} />
      <main className="ai-mode-layout">
        {sidebarOpen && <button type="button" className="ai-sidebar-backdrop" aria-label="Close chat history" onClick={() => setSidebarOpen(false)} />}
        <aside className={`ai-history-sidebar ${sidebarOpen ? 'is-open' : ''}`}>
          <button type="button" className="ai-new-chat" onClick={startNewChat}><Plus size={18} /> New Chat</button>
          <div className="ai-history-heading">Chat history</div>
          <div className="ai-history-list">
            {chats.map(chat => (
              <button type="button" key={chat.id} className={`ai-history-item ${chat.id === activeChatId ? 'is-active' : ''}`} onClick={() => { setActiveChatId(chat.id); setSidebarOpen(false) }}>
                <MessageSquare size={15} />
                <span>{chat.title}</span>
                <span className="ai-history-delete" role="button" tabIndex={0} aria-label={`Delete ${chat.title}`} onClick={event => { event.stopPropagation(); deleteChat(chat.id) }} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); deleteChat(chat.id) } }}><X size={14} /></span>
              </button>
            ))}
          </div>
          <div className="ai-sidebar-profile"><span className="ai-avatar">V</span><span>VRDFLIX</span></div>
        </aside>

        <section className="ai-chat-panel">
          <header className="ai-chat-header">
            <button type="button" className="ai-sidebar-toggle" onClick={() => setSidebarOpen(true)} aria-label="Open chat history"><PanelLeft size={19} /></button>
            <span className="ai-brand">VRDFLIX</span>
            <span className="ai-header-divider" />
            <span className="ai-mode-label"><i /> AI MODE</span>
          </header>

          <div className="ai-conversation" ref={scrollRef}>
            {!activeChat?.messages.length ? (
              <div className="ai-welcome">
                <div className="ai-welcome-icon"><Sparkles size={22} /></div>
                <p className="ai-mode-label"><i /> VRDFLIX DISCOVERY</p>
                <h1>What are you in the mood for?</h1>
                <p>Tell me a genre, a vibe, or a title you liked. I’ll find movie and series picks from the catalog.</p>
                <div className="ai-suggestions">
                  {['Top horror movies', 'Funny series for tonight', 'Something similar to Wednesday', 'Surprise me'].map(suggestion => (
                    <button type="button" key={suggestion} onClick={() => { setInput(suggestion); inputRef.current?.focus() }}>{suggestion}</button>
                  ))}
                </div>
              </div>
            ) : activeChat.messages.map(message => (
              <article className={`ai-message ${message.role}`} key={message.id}>
                {message.role === 'assistant' && <span className="ai-message-mark"><Sparkles size={15} /></span>}
                <div className="ai-message-content">
                  <p className="ai-message-text">{message.role === 'assistant' ? renderMessageText(message.text) : message.text}</p>
                  {message.recommendations?.length ? (
                    <ul className="ai-pick-explanations">
                      {message.recommendations.map((item, index) => (
                        <li key={`${item.mediaType}-${item.id}-note`}><strong>{item.title}</strong>{message.recommendationNotes?.[index] ? ` — ${message.recommendationNotes[index]}` : ''}</li>
                      ))}
                    </ul>
                  ) : null}
                  {message.recommendations?.length ? (
                    <div className="ai-recommendation-row">
                      {message.recommendations.map(item => (
                        <button type="button" key={`${item.mediaType}-${item.id}`} className="ai-recommendation-card" onClick={() => openRecommendation(item)}>
                          <span className="ai-recommendation-poster"><img src={item.poster} alt="" loading="lazy" /></span>
                          <strong>{item.title}</strong>
                          <span className="ai-recommendation-meta">{item.year || '—'} · {item.mediaType === 'tv' ? 'SERIES' : 'MOVIE'}{item.meta ? ` · ${item.meta.replace('★ ', '★ ')}` : ''}</span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              </article>
            ))}
            {loading && <div className="ai-thinking"><span /><span /><span /> Finding catalog picks…</div>}
          </div>

          <div className="ai-composer-wrap">
            <form className="ai-composer" onSubmit={sendMessage}>
              <textarea ref={inputRef} value={input} onChange={event => setInput(event.target.value)} onKeyDown={onInputKeyDown} rows={1} maxLength={500} placeholder="Ask VRDFLIX for a movie or series..." aria-label="Ask for movie and series recommendations" />
              <button type="submit" disabled={!input.trim() || loading} aria-label="Send message"><Send size={18} /></button>
            </form>
            <p className="ai-disclaimer">WHEN ENABLED, PROMPTS GO TO GEMINI. AVOID PERSONAL INFO. CHECK RATINGS AND AVAILABILITY.</p>
          </div>
        </section>
      </main>
      {info && <InfoModal id={info.id} type={info.type} onClose={closeInfo} />}
    </div>
  )
}
