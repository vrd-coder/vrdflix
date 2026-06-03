
/* ─────────────────────────────
   AUTH
───────────────────────────── */

export interface User {
  name: string
  email: string
  avatar: string

  bio?: string
  profilePhoto?: string
  joinedAt?: number
}

export function getUser(): User | null {
  try {
    return JSON.parse(
      localStorage.getItem(
        'vrdflix_user'
      ) || 'null'
    )
  } catch {
    return null
  }
}

export function setUser(
  u: User
) {
  localStorage.setItem(
    'vrdflix_user',
    JSON.stringify(u)
  )

  window.dispatchEvent(
    new Event('storage')
  )
}

/* 🔥 FIXED */

export function clearUser() {
  localStorage.removeItem(
    'vrdflix_user'
  )

  window.dispatchEvent(
    new Event('storage')
  )
}

/* ─────────────────────────────
   IMPORTS
───────────────────────────── */

import type {
  TmdbItem
} from './tmdb'

import {
  auth
} from './firebase'

import {
  saveCloudWatchlist,
  saveCloudHistory
} from './cloud'

/* ─────────────────────────────
   WATCHLIST
───────────────────────────── */

export function getWatchlist(): TmdbItem[] {
  try {
    return JSON.parse(
      localStorage.getItem(
        'vrdflix_watchlist'
      ) || '[]'
    )
  } catch {
    return []
  }
}

export async function toggleWatchlist(
  item: TmdbItem
): Promise<boolean> {
  const list =
    getWatchlist()

  const idx =
    list.findIndex(
      i =>
        i.id === item.id &&
        i.mediaType ===
          item.mediaType
    )

  /* REMOVE */

  if (idx >= 0) {
    list.splice(idx, 1)

    localStorage.setItem(
      'vrdflix_watchlist',
      JSON.stringify(list)
    )

    window.dispatchEvent(
      new Event('storage')
    )

    if (
      auth.currentUser
    ) {
      await saveCloudWatchlist(
        auth.currentUser.uid,
        list
      )
    }

    return false
  }

  /* ADD */

  list.unshift(item)

  localStorage.setItem(
    'vrdflix_watchlist',
    JSON.stringify(list)
  )

  window.dispatchEvent(
    new Event('storage')
  )

  if (
    auth.currentUser
  ) {
    await saveCloudWatchlist(
      auth.currentUser.uid,
      list
    )
  }

  return true
}

export function isInWatchlist(
  id: number,
  type: string
): boolean {
  return getWatchlist().some(
    i =>
      i.id === id &&
      i.mediaType === type
  )
}

/* ─────────────────────────────
   CONTINUE WATCHING
───────────────────────────── */

export interface WatchProgress {
  id: number

  mediaType:
    | 'movie'
    | 'tv'

  title: string

  poster: string

  backdrop: string

  progress: number

  timestamp: number

  duration: number

  season?: number

  episode?: number
}

export function getWatchHistory(): WatchProgress[] {
  try {
    const deleted =
      getDeletedHistoryKeys()

    return JSON.parse(
      localStorage.getItem(
        'vrdflix_history'
      ) || '[]'
    ).filter(
      (item: WatchProgress) =>
        !deleted.has(
          historyKey(item)
        ) &&
        !isTinyFallbackProgress(item)
    )
  } catch {
    return []
  }
}

function historyKey(
  item: Pick<
    WatchProgress,
    'id' | 'mediaType'
  >
) {
  return `${item.mediaType}-${item.id}`
}

function getDeletedHistoryKeys() {
  try {
    return new Set<string>(
      JSON.parse(
        localStorage.getItem(
          'vrdflix_history_deleted'
        ) || '[]'
      )
    )
  } catch {
    return new Set<string>()
  }
}

export function markHistoryDeleted(
  item: Pick<
    WatchProgress,
    'id' | 'mediaType'
  >
) {
  const deleted =
    getDeletedHistoryKeys()

  deleted.add(
    historyKey(item)
  )

  localStorage.setItem(
    'vrdflix_history_deleted',
    JSON.stringify([...deleted])
  )
}

function clearHistoryDeleted(
  item: Pick<
    WatchProgress,
    'id' | 'mediaType'
  >
) {
  const deleted =
    getDeletedHistoryKeys()

  deleted.delete(
    historyKey(item)
  )

  localStorage.setItem(
    'vrdflix_history_deleted',
    JSON.stringify([...deleted])
  )
}

function isTinyFallbackProgress(
  item: WatchProgress
) {
  return (
    (item.timestamp || 0) < 20 &&
    (item.progress || 0) <= 2
  )
}

export function saveProgress(
  p: WatchProgress
) {
  const existing =
    getWatchHistory().find(
      i =>
        i.id === p.id &&
        i.mediaType ===
          p.mediaType
    )

  if (
    !existing &&
    isTinyFallbackProgress(p)
  ) {
    return
  }

  clearHistoryDeleted(p)

  const list =
    getWatchHistory().filter(
      i =>
        !(
          i.id === p.id &&
          i.mediaType ===
            p.mediaType
        )
    )

  list.unshift(p)

  const final =
    list.slice(0, 20)

  localStorage.setItem(
    'vrdflix_history',
    JSON.stringify(final)
  )

  window.dispatchEvent(
    new Event('storage')
  )

  if (
    auth.currentUser
  ) {
    saveCloudHistory(
      auth.currentUser.uid,
      final
    )
  }
}

export function getProgress(
  id: number,
  type: string
): WatchProgress | null {
  return (
    getWatchHistory().find(
      i =>
        i.id === id &&
        i.mediaType === type
    ) || null
  )
}

/* ─────────────────────────────
   NOTIFICATIONS
───────────────────────────── */

export interface Notification {
  id: string

  title: string

  message: string

  time: number

  read: boolean

  poster?: string
}

export function getNotifications(): Notification[] {
  try {
    return JSON.parse(
      localStorage.getItem(
        'vrdflix_notifications'
      ) || '[]'
    )
  } catch {
    return []
  }
}

export function addNotification(
  n: Omit<
    Notification,
    'id' |
    'time' |
    'read'
  >
) {
  const list =
    getNotifications()

  list.unshift({
    ...n,

    id:
      Date.now().toString(),

    time:
      Date.now(),

    read: false
  })

  localStorage.setItem(
    'vrdflix_notifications',
    JSON.stringify(
      list.slice(0, 20)
    )
  )

  window.dispatchEvent(
    new Event('storage')
  )
}

export function markAllRead() {
  const list =
    getNotifications().map(
      n => ({
        ...n,
        read: true
      })
    )

  localStorage.setItem(
    'vrdflix_notifications',
    JSON.stringify(list)
  )

  window.dispatchEvent(
    new Event('storage')
  )
}

export function getUnreadCount(): number {
  return getNotifications().filter(
    n => !n.read
  ).length
}

/* ─────────────────────────────
   SETTINGS
───────────────────────────── */

export interface AppSettings {
  playerAdShield: boolean
}

const DEFAULT_SETTINGS: AppSettings = {
  playerAdShield: false
}

export function getSettings(): AppSettings {
  try {
    return {
      ...DEFAULT_SETTINGS,
      ...JSON.parse(
        localStorage.getItem(
          'vrdflix_settings'
        ) || '{}'
      )
    }
  } catch {
    return DEFAULT_SETTINGS
  }
}

export function saveSettings(
  settings: AppSettings
) {
  localStorage.setItem(
    'vrdflix_settings',
    JSON.stringify(settings)
  )

  window.dispatchEvent(
    new Event('storage')
  )
}
