import {
  auth
} from './firebase'

import {
  getCloudHistory,
  getCloudWatchlist,
  getCloudServers,
  getCloudSearchHistory,
  saveCloudWatchlist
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

    const localList = JSON.parse(localStorage.getItem('vrdflix_watchlist') || '[]')
    const mergedList = [...(watchlist || [])]
    for (const item of localList) if (!mergedList.some((saved: any) => saved.id === item.id && saved.mediaType === item.mediaType)) mergedList.push(item)
    localStorage.setItem('vrdflix_watchlist', JSON.stringify(mergedList))
    await saveCloudWatchlist(user.uid, mergedList)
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