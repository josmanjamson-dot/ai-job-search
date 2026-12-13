import { clean, fetchJSON, matchesQuery, printResults, salaryRange, toISODate, withinDays, writeError, type Format, type JobResult } from "../helpers.js"

export interface SearchOpts {
  query?: string
  jobage?: number
  page: number
  limit?: number
  format: Format
  extra: Record<string, string>
}

export const API_URL = "https://remoteok.com/api"
const PAGE_SIZE = 20

export interface RemoteOkJob {
  id: string
  slug?: string
  date?: string
  company?: string
  position: string
  tags?: string[]
  description?: string
  location?: string
  apply_url?: string
  salary_min?: number
  salary_max?: number
  url: string
}

/** The feed's first element is the API legal notice, not a job. */
export async function fetchFeed(): Promise<RemoteOkJob[]> {
  const data = await fetchJSON<unknown[]>(API_URL)
  if (!Array.isArray(data)) return []
  return data.filter((d): d is RemoteOkJob => !!d && typeof d === "object" && "position" in d && "id" in d)
}

export function mapJob(j: RemoteOkJob): JobResult {
  return {
    id: String(j.id),
    title: clean(j.position),
    company: clean(j.company) || null,
    location: clean(j.location) || "Remote",
    date: toISODate(j.date ?? null),
    url: j.url,
    salary: salaryRange(j.salary_min, j.salary_max, "USD", "year"),
    employmentType: null,
  }
}

export async function runSearch(opts: SearchOpts): Promise<number> {
  const feed = await fetchFeed()
  if (feed.length === 0) {
    writeError("Remote OK returned an empty feed", "BAD_RESPONSE")
    return 1
  }
  const all = feed
    .filter((j) => matchesQuery(opts.query, j.position, (j.tags ?? []).join(" ")))
    .map(mapJob)
    .filter((r) => withinDays(r.date, opts.jobage))
  let results = all.slice((opts.page - 1) * PAGE_SIZE, opts.page * PAGE_SIZE)
  if (opts.limit) results = results.slice(0, opts.limit)
  printResults(
    results,
    { count: results.length, page: opts.page, total: all.length, feedSize: feed.length, pageSize: PAGE_SIZE, source: "Remote OK (https://remoteok.com)" },
    opts.format,
  )
  return 0
}
