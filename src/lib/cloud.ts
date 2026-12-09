import {
  doc,
  getDoc,
  runTransaction,
  setDoc
} from 'firebase/firestore'

import { db } from './firebase'

import type {
  TmdbItem
} from './tmdb'

import type {
  WatchProgress
} from './storage'

/* ─────────────────────────────
   WATCHLIST
───────────────────────────── */

function compactWatchlist(list: TmdbItem[]): TmdbItem[] {
  return list.map(item => Object.fromEntries(Object.entries({
    id: item.id,
    title: item.title,
    poster: item.poster,
    backdrop: item.backdrop,
    year: item.year,
    releaseDate: item.releaseDate,
    releaseRegion: item.releaseRegion,
    rating: item.rating,
    meta: item.meta,
    mediaType: item.mediaType,
    overview: item.overview,
    originalLanguage: item.originalLanguage,
    originCountry: item.originCountry,
    nextAirAt: item.nextAirAt,
    genres: item.genres,
  }).filter(([, value]) => value !== undefined)) as TmdbItem)
}

function uniqueWatchlist(items: TmdbItem[]): TmdbItem[] {
  const unique = new Map<string, TmdbItem>()
  for (const item of items) {
    if (!item?.id || !item.mediaType) continue
    unique.set(`${item.mediaType}-${item.id}`, item)
  }
  return [...unique.values()]
}

export async function saveCloudWatchlist(
  uid: string,
  list: TmdbItem[]
) {
  await setDoc(
    doc(db, 'users', uid),

    {
      watchlist: compactWatchlist(uniqueWatchlist(list))
    },

    { merge: true }
  )
}

/** Merge locally saved titles into the signed-in account without losing cloud titles. */
export async function mergeCloudWatchlist(uid: string, localList: TmdbItem[]): Promise<TmdbItem[]> {
  const userDoc = doc(db, 'users', uid)
  return runTransaction(db, async transaction => {
    const snapshot = await transaction.get(userDoc)
    const cloudList = (snapshot.data()?.watchlist || []) as TmdbItem[]
    const merged = uniqueWatchlist([...cloudList, ...localList])
    transaction.set(userDoc, { watchlist: compactWatchlist(merged) }, { merge: true })
    return merged
  })
}

/** Apply one add/remove against the latest cloud list, so concurrent devices don't overwrite each other. */
export async function syncCloudWatchlistToggle(uid: string, item: TmdbItem, adding: boolean): Promise<void> {
  const userDoc = doc(db, 'users', uid)
  await runTransaction(db, async transaction => {
    const snapshot = await transaction.get(userDoc)
    const current = uniqueWatchlist((snapshot.data()?.watchlist || []) as TmdbItem[])
    const key = `${item.mediaType}-${item.id}`
    const next = current.filter(saved => `${saved.mediaType}-${saved.id}` !== key)
    if (adding) next.unshift(item)
    transaction.set(userDoc, { watchlist: compactWatchlist(next) }, { merge: true })
  })
}

export async function getCloudWatchlist(
  uid: string
): Promise<TmdbItem[]> {
  const snap = await getDoc(
    doc(db, 'users', uid)
  )

  return (
    snap.data()?.watchlist || []
  )
}

/* ─────────────────────────────
   WATCH HISTORY
───────────────────────────── */

export async function saveCloudHistory(
  uid: string,
  history: WatchProgress[]
) {
  await setDoc(
    doc(db, 'users', uid),

    {
      history
    },

    { merge: true }
  )
}

export async function getCloudHistory(
  uid: string
): Promise<
  WatchProgress[]
> {
  const snap = await getDoc(
    doc(db, 'users', uid)
  )

  return (
    snap.data()?.history || []
  )
}

export async function clearCloudHistory(
  uid: string
) {
  await setDoc(
    doc(db, 'users', uid),

    {
      history: []
    },

    { merge: true }
  )
}

/* ─────────────────────────────
   SERVERS
───────────────────────────── */

export async function saveCloudServers(
  uid: string,

  servers: Record<
    string,
    string
  >
) {
  await setDoc(
    doc(db, 'users', uid),

    {
      servers
    },

    { merge: true }
  )
}

export async function getCloudServers(
  uid: string
): Promise<
  Record<string, string>
> {
  const snap = await getDoc(
    doc(db, 'users', uid)
  )

  return (
    snap.data()?.servers ||
    {}
  )
}

/* ─────────────────────────────
   SEARCH HISTORY
───────────────────────────── */

export async function saveCloudSearchHistory(
  uid: string,
  searches: string[]
) {
  await setDoc(
    doc(db, 'users', uid),

    {
      searches
    },

    { merge: true }
  )
}

export async function getCloudSearchHistory(
  uid: string
): Promise<string[]> {
  const snap = await getDoc(
    doc(db, 'users', uid)
  )

  return (
    snap.data()?.searches ||
    []
  )
}
