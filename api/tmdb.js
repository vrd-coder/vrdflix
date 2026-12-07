export default async function handler(
  req,
  res
) {
  const path =
    req.query.path

  const apiKey =
    process.env.TMDB_API_KEY

  if (!apiKey) {
    return res.status(500).json({ error: 'TMDB_API_KEY is not configured on the server.' })
  }

  try {
    const response =
      await fetch(
        `https://api.themoviedb.org/3${path}${
          path.includes('?')
            ? '&'
            : '?'
        }api_key=${apiKey}`
      )

    const data =
      await response.json()

    res.status(200).json(data)
  } catch {
    res.status(500).json({
      error:
        'TMDB proxy failed'
    })
  }
}
