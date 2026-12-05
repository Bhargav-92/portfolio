import { z } from 'zod'

export const repositorySchema = z.object({
  name: z.string(),
  private: z.boolean(),
  owner: z.object({ login: z.string() }),
  description: z.string().nullable(),
  language: z.string().nullable(),
  topics: z.array(z.string()).default([]),
  archived: z.boolean(),
  fork: z.boolean(),
  stargazers_count: z.number(),
  forks_count: z.number(),
  updated_at: z.iso.datetime(),
  created_at: z.iso.datetime(),
  html_url: z.httpUrl(),
  homepage: z.string().nullish(),
  default_branch: z.string(),
})
export type Repository = z.infer<typeof repositorySchema>
export type Catalogue = { repositories: Repository[]; fetchedAt: number; stale: boolean }
export type Detail = {
  markdown: string | null
  path: string
  languages: string[]
  branch: string
  screenshots: { name: string; url: string }[]
}
export function httpUrl(value?: string | null) {
  try {
    const url = new URL(value ?? '')
    return ['https:', 'http:'].includes(url.protocol) ? url.href : undefined
  } catch {
    return undefined
  }
}
