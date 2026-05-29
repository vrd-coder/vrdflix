import {
  doc,
  getDoc,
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

export async function saveCloudWatchlist(
  uid: string,
  list: TmdbItem[]
) {
  await setDoc(
    doc(db, 'users', uid),

    {
      watchlist: list
    },

    { merge: true }
  )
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