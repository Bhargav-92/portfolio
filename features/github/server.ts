
import 'server-only'
import { unstable_cache } from 'next/cache'
import { z } from 'zod'
import { eligible, owner } from './config'
import { repositorySchema, type Catalogue, type Detail } from './schemas'
import { collectPublicPages } from './pagination'

const base = 'https://api.github.com'
const hour = 3600

export class GitHubError extends Error {
  constructor(
    public status: number,
    public retryAfter?: string,
  ) {
    super('GitHub request unavailable')
  }
}

async function request(path: string, accept = 'application/vnd.github+json') {
  const response = await fetch(base + path, {
    headers: {
      Accept: accept,
      'User-Agent': 'Bhargav-Thakar',
      ...(process.env.GITHUB_TOKEN
        ? { Authorization: 'Bearer ' + process.env.GITHUB_TOKEN }
        : {}),
    },
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
  })

  if (!response.ok) {
    const limited =
      response.status === 429 ||
      (response.status === 403 &&
        (response.headers.get('x-ratelimit-remaining') === '0' ||
          response.headers.has('retry-after')))

    const reset = Number(response.headers.get('x-ratelimit-reset'))

    throw new GitHubError(
      limited ? 429 : response.status === 404 ? 404 : 503,
      limited
        ? (response.headers.get('retry-after') ??
            String(Math.max(1, reset - Math.floor(Date.now() / 1000))))
        : undefined,
    )
  }

  return response
}

function publicProject(repo: z.infer<typeof repositorySchema>) {
  return (
    !repo.private &&
    repo.owner.login.toLowerCase() === owner.toLowerCase() &&
    eligible(repo.name, repo.topics)
  )
}

const refresh = unstable_cache(
  async () => {
    const repositories = await collectPublicPages(async (page) => {
      const response = await request(
        '/users/' + owner + '/repos?type=owner&sort=updated&per_page=100&page=' + page,
      )

      const rows = z.array(repositorySchema).parse(await response.json())

      return {
        rows: rows.filter(publicProject),
        next: Boolean(response.headers.get('link')?.includes('rel="next"')),
      }
    })

    return { repositories, fetchedAt: Date.now(), stale: false }
  },
  ['mohalla-public-repos-v1'],
  { revalidate: hour },
)

let lastGood: Catalogue | undefined

export async function catalogue(): Promise<Catalogue> {
  try {
    const result = await refresh()
    lastGood = result

    return {
      ...result,
      stale: Date.now() - result.fetchedAt > (hour + 60) * 1000,
    }
  } catch (e) {
    if (lastGood) return { ...lastGood, stale: true }
    throw e
  }
}

const contentEntries = z.array(
  z.object({
    name: z.string(),
    type: z.string(),
    path: z.string(),
  }),
)

async function screenshots(name: string, branch: string) {
  const root = '/repos/' + owner + '/' + encodeURIComponent(name)

  const entries = async (path: string) =>
    contentEntries.parse(
      await (await request(root + '/contents' + path)).json(),
    )

  const files = await entries('').catch((e) => {
    if (e instanceof GitHubError && e.status === 404) return []
    throw e
  })

  const dirs = files.filter(
    (f) =>
      f.type === 'dir' &&
      /^(screenshots?|previews?)$/i.test(f.name),
  )

  const pictures = files.filter((f) =>
    /screen.?shot|preview/i.test(f.name),
  )

  for (const dir of dirs) {
    pictures.push(...(await entries('/' + encodeURIComponent(dir.name))))
  }

  return pictures.flatMap((f) =>
    f.type === 'file' && /\.(png|jpe?g|webp|gif)$/i.test(f.name)
      ? [
          {
            name: f.name,
            url: `https://raw.githubusercontent.com/${owner}/${name}/${branch}/${f.path
              .split('/')
              .map(encodeURIComponent)
              .join('/')}`,
          },
        ]
      : [],
  )
}

const details = unstable_cache(
  async (name: string): Promise<Detail> => {
    const root = '/repos/' + owner + '/' + encodeURIComponent(name)

    const repo = repositorySchema.parse(
      await (await request(root)).json(),
    )

    if (!publicProject(repo)) throw new GitHubError(404)

    const readme = request(root + '/readme')
      .then(async (response) => {
        const doc = z
          .object({
            path: z.string(),
            encoding: z.literal('base64'),
            content: z.string(),
          })
          .parse(await response.json())

        return {
          markdown: Buffer.from(doc.content, 'base64').toString('utf8'),
          path: doc.path,
        }
      })
      .catch((e) => {
        if (e instanceof GitHubError && e.status === 404) {
          return { markdown: null, path: 'README.md' }
        }
        throw e
      })

    const languages = request(root + '/languages').then(async (response) =>
      Object.keys(
        z.record(z.string(), z.number()).parse(await response.json()),
      ),
    )

    const [doc, langs, pictures] = await Promise.all([
      readme,
      languages,
      screenshots(name, repo.default_branch),
    ])

    return {
      ...doc,
      languages: langs,
      branch: repo.default_branch,
      screenshots: pictures,
    }
  },
  ['mohalla-public-detail-v2'],
  { revalidate: hour },
)

export async function projectDetail(name: string) {
  if (
    !/^[a-z0-9_.-]+$/i.test(name) ||
    !(await catalogue()).repositories.some((repo) => repo.name === name)
  ) {
    throw new GitHubError(404)
  }

  return details(name)
}

export function failure(error: unknown) {
  const status = error instanceof GitHubError ? error.status : 503

  return Response.json(
    {
      message:
        status === 429
          ? 'GitHub’s request limit has been reached. Please try again later.'
          : status === 404
            ? 'This public project is unavailable.'
            : 'GitHub is temporarily unavailable.',
    },
    {
      status,
      headers: {
        'Cache-Control': 'no-store',
        ...(error instanceof GitHubError && error.retryAfter
          ? { 'Retry-After': error.retryAfter }
          : {}),
      },
    },
  )
}
