import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

type MediaType = 'movie' | 'tv'
type InfoTarget = { id: number; type: MediaType }
type InfoItem = { id: number; mediaType?: MediaType; type?: MediaType }

export function useInfoModalRoute() {
  const [searchParams, setSearchParams] = useSearchParams()

  const info = useMemo<InfoTarget | null>(() => {
    const match = /^(movie|tv):(\d+)$/.exec(searchParams.get('info') || '')
    if (!match) return null
    const id = Number(match[2])
    return Number.isSafeInteger(id) && id > 0 ? { id, type: match[1] as MediaType } : null
  }, [searchParams])

  const openInfo = useCallback((item: InfoItem) => {
    const type = item.mediaType || item.type
    if (!type) return
    const next = new URLSearchParams(searchParams)
    next.set('info', `${type}:${item.id}`)
    setSearchParams(next)
  }, [searchParams, setSearchParams])

  const closeInfo = useCallback(() => {
    if (!searchParams.has('info')) return
    const next = new URLSearchParams(searchParams)
    next.delete('info')
    setSearchParams(next, { replace: true })
  }, [searchParams, setSearchParams])

  return { info, openInfo, closeInfo }
}
