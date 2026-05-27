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
): Promise<WatchProgress[]> {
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