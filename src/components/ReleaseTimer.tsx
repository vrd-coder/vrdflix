import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { getPosterAccent } from '../lib/posterAccent'

interface Props { title: string; releaseDate?: string; nextAirAt?: number; poster?: string; compact?: boolean; onComplete?: () => void; hidden?: boolean }

function releaseTimestamp({ title, releaseDate, nextAirAt }: Props) {
  const normalized = title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
  if (normalized.includes('doomsday')) return Date.parse('2026-12-17T00:00:00+05:30')
  if (/\bdune\b.*\b(3|three)\b/.test(normalized)) return Date.parse('2026-12-18T00:00:00+05:30')
  if (nextAirAt && nextAirAt > Date.now()) return nextAirAt
  return releaseDate ? Date.parse(`${releaseDate}T00:00:00+05:30`) : NaN
}

export default function ReleaseTimer(props: Props) {
  const { title, poster, compact = false } = props
  const target = releaseTimestamp(props)
  const [now, setNow] = useState(() => Date.now())
  const [accent, setAccent] = useState('#e50914')
  const completionFired = useRef(false)
  const normalized = title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
  const specialClass = normalized.includes('doomsday') ? 'doomsday-countdown' : /\bdune\b.*\b(3|three)\b/.test(normalized) ? 'dune-countdown' : ''

  useEffect(() => {
    let active = true
    if (Number.isFinite(target) && target > Date.now() && poster) getPosterAccent(poster, title).then(color => { if (active) setAccent(color) })
    return () => { active = false }
  }, [poster, title, target])

  useEffect(() => {
    if (!Number.isFinite(target) || target <= Date.now()) return
    const timer = window.setInterval(() => {
      const current = Date.now()
      setNow(current)
      if (current >= target) {
        window.clearInterval(timer)
        if (!completionFired.current) {
          completionFired.current = true
          props.onComplete?.()
        }
      }
    }, 1000)
    return () => window.clearInterval(timer)
  }, [target, props.onComplete])

  if (!Number.isFinite(target) || target <= now) return null
  const remaining = target - now
  const days = Math.floor(remaining / 86_400_000)
  const hours = Math.floor((remaining % 86_400_000) / 3_600_000)
  const minutes = Math.floor((remaining % 3_600_000) / 60_000)
  const seconds = Math.floor((remaining % 60_000) / 1000)
  const style = { '--timer-accent': accent } as CSSProperties

  if (compact) return <div className={`poster-release-timer ${specialClass}${props.hidden ? ' is-hidden' : ''}`} style={style} aria-label={`Releases in ${days} days, ${hours} hours, ${minutes} minutes`}>
    <span>RELEASES IN</span><strong>{days > 0 ? `${days}d ` : ''}{String(hours).padStart(2, '0')}:{String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}</strong>
  </div>

  return <div className={`release-countdown ${specialClass}`} style={style} aria-live="off">
    <span className="release-countdown-label">Releases in</span>
    <strong>{days}d {hours}h {minutes}m {seconds}s</strong>
    <span className="release-countdown-zone">IST</span>
  </div>
}
