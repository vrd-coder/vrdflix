import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { CalendarDays, Film, MapPin, UserRound } from 'lucide-react'
import PosterImage from '../components/PosterImage'
import Footer from '../components/Footer'
import InfoModal from '../components/InfoModal'
import Navbar from '../components/Navbar'
import { useInfoModalRoute } from '../hooks/useInfoModalRoute'
import { getPersonDetails } from '../lib/tmdb'
import type { TmdbPerson } from '../lib/tmdb'

const formatBirthday = (date?: string) => {
  if (!date) return ''
  const parsed = new Date(`${date}T00:00:00`)
  return Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
}

export default function PersonPage() {
  const { id } = useParams()
  const personId = Number(id)
  const [person, setPerson] = useState<TmdbPerson | null>(null)
  const [loading, setLoading] = useState(true)
  const [biographyExpanded, setBiographyExpanded] = useState(false)
  const { info, openInfo, closeInfo } = useInfoModalRoute()

  useEffect(() => {
    let active = true
    setLoading(true)
    setPerson(null)
    setBiographyExpanded(false)
    window.scrollTo({ top: 0 })

    if (!Number.isSafeInteger(personId) || personId <= 0) {
      setLoading(false)
      return () => { active = false }
    }

    getPersonDetails(personId)
      .then(result => { if (active) setPerson(result) })
      .catch(() => { if (active) setPerson(null) })
      .finally(() => { if (active) setLoading(false) })

    return () => { active = false }
  }, [personId])

  const birthday = formatBirthday(person?.birthday)
  const birthYear = person?.birthday?.slice(0, 4)
  const deathYear = person?.deathday?.slice(0, 4)
  const hasLongBiography = (person?.biography?.length || 0) > 420

  return (
    <div className="person-page">
      <Navbar onInfo={openInfo} />

      <main className="person-page-main">
        {loading ? (
          <div className="person-loading" aria-label="Loading actor profile">
            <div className="shimmer person-loading-photo" />
            <div className="person-loading-copy">
              <div className="shimmer" />
              <div className="shimmer" />
              <div className="shimmer" />
            </div>
          </div>
        ) : person ? (
          <>
            <section className="person-hero">
              <div className="person-portrait">
                {person.profile ? <img src={person.profile} alt={person.name} /> : <UserRound size={64} />}
              </div>
              <div className="person-summary">
                <p className="person-eyebrow">{person.knownFor || 'Actor'} · Profile</p>
                <h1>{person.name}</h1>
                <div className="person-facts">
                  {birthday && (
                    <span><CalendarDays size={16} /> {birthday}{birthYear ? ` · Born ${birthYear}` : ''}{deathYear ? ` – ${deathYear}` : ''}</span>
                  )}
                  {person.birthplace && <span><MapPin size={16} /> {person.birthplace}</span>}
                </div>
                {person.biography && (
                  <div className="person-biography-wrap">
                    <p className={`person-biography ${hasLongBiography && !biographyExpanded ? 'is-collapsed' : ''}`}>
                      {person.biography}
                    </p>
                    {hasLongBiography && (
                      <button
                        type="button"
                        className="person-biography-toggle"
                        aria-expanded={biographyExpanded}
                        onClick={() => setBiographyExpanded(expanded => !expanded)}
                      >
                        {biographyExpanded ? 'Show less' : 'Read more'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </section>

            <section className="person-filmography">
              <div className="person-section-heading">
                <div>
                  <p className="person-eyebrow">Explore their work</p>
                  <h2>Movies & series</h2>
                </div>
                <span>{person.credits.length} titles</span>
              </div>
              {person.credits.length ? (
                <div className="person-film-grid">
                  {person.credits.map(credit => (
                    <button
                      type="button"
                      key={`${credit.mediaType}-${credit.id}`}
                      className="person-film-card"
                      onClick={() => openInfo(credit)}
                      aria-label={`Open ${credit.title} information`}
                    >
                      <div className="person-film-poster">
                        {credit.poster
                          ? <PosterImage src={credit.poster} alt={credit.title} loading="lazy" />
                          : <Film size={30} />}
                      </div>
                      <h3>{credit.title}</h3>
                      <p>{credit.year || 'Year unknown'} · {credit.mediaType === 'movie' ? 'Movie' : 'Series'}</p>
                      {credit.character && <p className="person-film-character">as {credit.character}</p>}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="person-empty">No credited films or series were found.</p>
              )}
            </section>
          </>
        ) : (
          <div className="person-not-found">
            <UserRound size={38} />
            <h1>Profile unavailable</h1>
            <p>We couldn’t load this actor’s details right now.</p>
          </div>
        )}
      </main>

      <Footer />
      {info && <InfoModal id={info.id} type={info.type} onClose={closeInfo} />}
    </div>
  )
}
