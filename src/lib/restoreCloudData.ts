import {
  auth
} from './firebase'

import {
  getCloudHistory,
  getCloudServers,
  getCloudSearchHistory,
  mergeCloudWatchlist
} from './cloud'

export async function restoreCloudData() {
  const user =
    auth.currentUser

  if (!user) return

  try {
    const [
      history,
      servers,
      searches
    ] = await Promise.all([
      getCloudHistory(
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

    const localList = JSON.parse(localStorage.getItem('vrdflix_watchlist') || '[]')
    const mergedList = await mergeCloudWatchlist(user.uid, localList)
    localStorage.setItem('vrdflix_watchlist', JSON.stringify(mergedList))
    window.dispatchEvent(new Event('storage'))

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
