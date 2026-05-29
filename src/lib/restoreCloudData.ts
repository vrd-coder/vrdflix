import {
  auth
} from './firebase'

import {
  getCloudHistory,
  getCloudWatchlist,
  getCloudServers,
  getCloudSearchHistory
} from './cloud'

export async function restoreCloudData() {
  const user =
    auth.currentUser

  if (!user) return

  try {
    const [
      history,
      watchlist,
      servers,
      searches
    ] = await Promise.all([
      getCloudHistory(
        user.uid
      ),

      getCloudWatchlist(
        user.uid
      ),

      getCloudServers(
        user.uid
      ),

      getCloudSearchHistory(
        user.uid
      )
    ])

    localStorage.setItem(
      'vrdflix_history',

      JSON.stringify(
        history || []
      )
    )

    localStorage.setItem(
      'vrdflix_watchlist',

      JSON.stringify(
        watchlist || []
      )
    )

    localStorage.setItem(
      'vrdflix_searches',

      JSON.stringify(
        searches || []
      )
    )

    Object.entries(
      servers || {}
    ).forEach(
      ([key, value]) => {
        localStorage.setItem(
          key,
          String(value)
        )
      }
    )
  } catch (err) {
    console.error(err)
  }
}