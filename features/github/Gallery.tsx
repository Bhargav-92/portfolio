'use client'
import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import { ArrowUpRight, ChevronDown, Search, Star, GitFork } from 'lucide-react'
import { httpUrl, type Catalogue, type Detail, type Repository } from './schemas'

const Readme = dynamic(() => import('./Readme'), {
  loading: () => <p role="status">Opening README…</p>,
})
const date = (s: string) =>
  new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(s))
function useResource<T>(url: string | null, initial?: T) {
  const [data, setData] = useState(initial)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!url || (initial && !attempt)) return
    const controller = new AbortController()
    fetch(url, { signal: controller.signal })
      .then(async (res) => {
        const body = await res.json()
        if (!res.ok) throw new Error(body.message)
        return body as T
      })
      .then((value) => {
        if (!controller.signal.aborted) {
          setData(value)
          setError('')
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          setError(e instanceof Error ? e.message : 'Unable to load projects.')
      })
    return () => controller.abort()
  }, [url, initial, attempt])
  return {
    data,
    error,
    retry: () => {
      setError('')
      setAttempt((n) => n + 1)
    },
  }
}
function ProjectDetail({ repo }: { repo: Repository }) {
  const { data, error, retry } = useResource<Detail>(
    '/api/projects/' + encodeURIComponent(repo.name),
  )
  return (
    <div className="project-detail">
      <p>
        Created {date(repo.created_at)} · Updated {date(repo.updated_at)}
      </p>
      {error ? (
        <p role="alert">
          {error} <button onClick={retry}>Retry</button>
        </p>
      ) : data ? (
        <>
          {data.languages.length > 0 && (
            <p>
              <b>Languages</b> {data.languages.join(', ')}
            </p>
          )}
          {data.screenshots?.map((p) => (
            <figure key={p.url}>
              <img
                src={p.url}
                alt={'Repository screenshot, ' + p.name}
                loading="lazy"
                referrerPolicy="no-referrer"
              />
              <figcaption>{p.name}</figcaption>
            </figure>
          ))}
          <Readme detail={data} name={repo.name} />
        </>
      ) : (
        <p role="status">Reading repository details…</p>
      )}
    </div>
  )
}
function Project({ repo }: { repo: Repository }) {
  const [open, setOpen] = useState(false)
  const demo = httpUrl(repo.homepage)
  return (
    <article className="project">
      <div className="project-title">
        <h3>{repo.name}</h3>
        {repo.archived && <small>Archived</small>}
        {repo.fork && <small>Fork</small>}
      </div>
      {repo.description && <p>{repo.description}</p>}
      <div className="repo-meta">
        {repo.language && <b>{repo.language}</b>}
        <span>
          <Star size={14} /> {repo.stargazers_count} stars
        </span>
        <span>
          <GitFork size={14} /> {repo.forks_count} forks
        </span>
        <span>Updated {date(repo.updated_at)}</span>
      </div>
      {repo.topics.length > 0 && (
        <div className="tags">
          {repo.topics.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
      )}
      <div className="project-actions">
        <button aria-expanded={open} onClick={() => setOpen(!open)}>
          README & details <ChevronDown size={14} />
        </button>
        <a href={repo.html_url}>
          GitHub <ArrowUpRight size={14} />
        </a>
        {demo && (
          <a href={demo}>
            Live demo <ArrowUpRight size={14} />
          </a>
        )}
      </div>
      {open && <ProjectDetail repo={repo} />}
    </article>
  )
}
export default function Gallery({ initial }: { initial?: Catalogue }) {
  const { data, error, retry } = useResource<Catalogue>('/api/projects', initial)
  const [search, setSearch] = useState(''),
    [language, setLanguage] = useState(''),
    [sort, setSort] = useState('updated')
  if (!data)
    return error ? (
      <p role="alert">
        {error} <button onClick={retry}>Try again</button>
      </p>
    ) : (
      <p role="status">Fetching public projects…</p>
    )
  const languages = [
    ...new Set(data.repositories.flatMap((p) => (p.language ? [p.language] : []))),
  ].sort()
  const rows = data.repositories
    .filter(
      (p) =>
        (!language || p.language === language) &&
        [p.name, p.description, ...p.topics].join(' ').toLowerCase().includes(search.toLowerCase()),
    )
    .sort((a, b) =>
      sort === 'name'
        ? a.name.localeCompare(b.name)
        : sort === 'stars'
          ? b.stargazers_count - a.stargazers_count
          : b.updated_at.localeCompare(a.updated_at),
    )
  return (
    <div className="gallery">
      {data.stale && <p role="status">Showing the last available GitHub snapshot.</p>}
      <div className="filters">
        <label className="search">
          <Search size={16} />
          <input
            aria-label="Search projects"
            placeholder="Search projects"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <label>
          <span className="sr-only">Primary language</span>
          <select value={language} onChange={(e) => setLanguage(e.target.value)}>
            <option value="">All languages</option>
            {languages.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Sort projects</span>
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="updated">Recently updated</option>
            <option value="stars">Most stars</option>
            <option value="name">Name A–Z</option>
          </select>
        </label>
      </div>
      <p className="count" aria-live="polite">
        {rows.length} {rows.length === 1 ? 'project' : 'projects'}
      </p>
      {rows.map((p) => (
        <Project repo={p} key={p.name} />
      ))}
      {!rows.length && (
        <p>
          {data.repositories.length
            ? 'No projects match these filters.'
            : 'No eligible public repositories are available.'}
        </p>
      )}
    </div>
  )
}
