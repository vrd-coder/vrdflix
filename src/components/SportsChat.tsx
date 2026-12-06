import { useEffect, useRef, useState, type FormEvent } from 'react'
import { onAuthStateChanged, type User } from 'firebase/auth'
import { addDoc, collection, limit, onSnapshot, orderBy, query, serverTimestamp, type Timestamp } from 'firebase/firestore'
import { LockKeyhole, MessageCircle, Send, Smile } from 'lucide-react'
import { auth, db } from '../lib/firebase'

interface ChatMessage {
  id: string
  uid: string
  displayName: string
  text: string
  country?: string
  createdAt?: Timestamp
}

interface Props {
  roomId: string
  eventName: string
  onSignIn: () => void
}

const countryCodes = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ')
const countryNames = new Intl.DisplayNames([navigator.language || 'en'], { type: 'region' })

const emojis = ['😀', '😂', '😍', '🥳', '😮', '😢', '👏', '🔥', '❤️', '⚽', '🏀', '🙌', '👍', '💯', '🤔', '😅']
const usernameColors = ['#ff6b6b', '#ffd166', '#06d6a0', '#4cc9f0', '#b8a1ff', '#ff8fab', '#a3e635', '#f4a261']

function getUsernameColor(uid: string) {
  let hash = 0
  for (const char of uid) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return usernameColors[hash % usernameColors.length]
}

function countryFlag(country?: string) {
  if (!country || !/^[A-Z]{2}$/.test(country)) return ''
  return String.fromCodePoint(...[...country].map(char => 127397 + char.charCodeAt(0)))
}

function formatMessageTime(timestamp?: Timestamp) {
  if (!timestamp) return ''
  return timestamp.toDate().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

function firestoreChatError(cause: unknown) {
  const code = (cause as { code?: string })?.code
  if (code === 'permission-denied' || code === 'unauthenticated') {
    return 'Firestore is blocking chat access. Publish the sports chat rules in Firebase Console.'
  }
  if (code === 'unavailable') return 'Chat service is offline. Check your connection and try again.'
  return 'Chat could not connect. Check the Firestore setup and try again.'
}

export default function SportsChat({ roomId, eventName, onSignIn }: Props) {
  const [user, setUser] = useState<User | null>(auth.currentUser)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [connected, setConnected] = useState(false)
  const [country, setCountry] = useState(() => auth.currentUser ? localStorage.getItem(`vrdflix_chat_country_${auth.currentUser.uid}`) || '' : '')
  const [emojiOpen, setEmojiOpen] = useState(false)
  const messagesRef = useRef<HTMLDivElement>(null)
  const latestMessageId = messages[messages.length - 1]?.id
  const connectionLabel = !user ? 'Sign in to chat' : connected ? 'connected' : error ? error.startsWith('Firestore is blocking') ? 'rules needed' : 'offline' : 'connecting'

  useEffect(() => onAuthStateChanged(auth, setUser), [])

  useEffect(() => {
    const messageList = messagesRef.current
    if (!messageList || !latestMessageId) return
    messageList.scrollTo({ top: messageList.scrollHeight, behavior: 'smooth' })
  }, [latestMessageId])

  useEffect(() => {
    setCountry(user ? localStorage.getItem(`vrdflix_chat_country_${user.uid}`) || '' : '')
  }, [user])

  const changeCountry = (value: string) => {
    setCountry(value)
    if (user) localStorage.setItem(`vrdflix_chat_country_${user.uid}`, value)
  }

  useEffect(() => {
    setMessages([])
    setError('')
    setConnected(false)
    if (!user) return
    const messagesQuery = query(
      collection(db, 'sportsChats', roomId, 'messages'),
      orderBy('createdAt', 'desc'),
      limit(60),
    )
    return onSnapshot(messagesQuery, snapshot => {
      setMessages(snapshot.docs.map(item => ({ id: item.id, ...item.data() } as ChatMessage)).reverse())
      setConnected(true)
    }, cause => { setConnected(false); setError(firestoreChatError(cause)) })
  }, [roomId, user])

  const sendMessage = async (event: FormEvent) => {
    event.preventDefault()
    const cleanText = text.trim().slice(0, 300)
    if (!cleanText || !user || sending) return
    setSending(true)
    setError('')
    try {
      await addDoc(collection(db, 'sportsChats', roomId, 'messages'), {
        uid: user.uid,
        displayName: (user.displayName || user.email?.split('@')[0] || 'Viewer').slice(0, 40),
        text: cleanText,
        country,
        createdAt: serverTimestamp(),
      })
      setText('')
    } catch (cause) {
      setError(firestoreChatError(cause))
    } finally {
      setSending(false)
    }
  }

  return (
    <aside className="sports-chat" aria-label={`Chat for ${eventName}`}>
      <div className="sports-chat-heading">
        <div><MessageCircle size={17} /><strong>Live chat</strong></div>
        <span className={`sports-chat-connection ${connected ? 'is-connected' : ''} ${error ? 'has-error' : ''}`}><i />{connectionLabel}</span>
      </div>
      {!user ? (
        <div className="sports-chat-locked">
          <LockKeyhole size={23} />
          <strong>Join the conversation</strong>
          <p>Sign in to read and send messages for this event.</p>
          <button type="button" onClick={onSignIn}>Sign in</button>
        </div>
      ) : (
        <>
          <label className="sports-chat-country">Your flag
            <select value={country} onChange={event => changeCountry(event.target.value)} aria-label="Choose the country flag shown with your messages">
              <option value="">No flag</option>
              {countryCodes.map(code => <option value={code} key={code}>{countryFlag(code)} {countryNames.of(code) || code}</option>)}
            </select>
          </label>
          <div ref={messagesRef} className="sports-chat-messages" aria-live="polite">
            {messages.length ? messages.map(message => (
              <article className="sports-chat-message" key={message.id}>
                <div className="sports-chat-message-meta"><strong style={{ color: getUsernameColor(message.uid) }}>{countryFlag(message.country)} {message.displayName}</strong><time>{formatMessageTime(message.createdAt)}</time></div>
                <p>{message.text}</p>
              </article>
            )) : connected ? <p className="sports-chat-empty">No messages yet. Say hello!</p> : !error ? <p className="sports-chat-empty">Connecting to chat…</p> : null}
          </div>
          {error && <p className="sports-chat-error" role="status">{error}</p>}
          <form className="sports-chat-form" onSubmit={sendMessage}>
            <label className="sr-only" htmlFor="sports-chat-input">Message</label>
            <textarea
              id="sports-chat-input"
              maxLength={300}
              rows={2}
              value={text}
              onChange={event => setText(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  event.currentTarget.form?.requestSubmit()
                }
              }}
              placeholder="Send a message…"
            />
            <div className="sports-chat-emoji-wrap">
              <button className="sports-chat-emoji-toggle" type="button" onClick={() => setEmojiOpen(open => !open)} aria-label="Choose an emoji" aria-expanded={emojiOpen}><Smile size={18} /></button>
              {emojiOpen && <div className="sports-chat-emoji-picker" role="group" aria-label="Emojis">{emojis.map(emoji => <button type="button" key={emoji} onClick={() => setText(value => `${value}${emoji}`)}>{emoji}</button>)}</div>}
            </div>
            <button type="submit" disabled={!connected || !text.trim() || sending} aria-label="Send message"><Send size={17} /></button>
          </form>
          <span className="sports-chat-hint">Enter to send · Shift+Enter for a new line · 300 characters max</span>
        </>
      )}
    </aside>
  )
}
