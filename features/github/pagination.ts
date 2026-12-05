import type { Repository } from './schemas'
type Page = { rows: Repository[]; next: boolean }
export async function collectPublicPages(fetchPage: (page: number) => Promise<Page>) {
  const all = new Map<string, Repository>()
  for (let page = 1; ; page++) {
    const result = await fetchPage(page)
    for (const row of result.rows) all.set(row.name, row)
    if (!result.next) break
  }
  return [...all.values()].sort((a, b) => b.updated_at.localeCompare(a.updated_at))
}
