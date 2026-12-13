import { fetchText, matchesQuery, printResults, salaryRange, toISODate, withinDays, writeError, type Format, type JobResult } from "../helpers.js"

export interface SearchOpts {
  query?: string
  jobage?: number
  page: number
  limit?: number
  format: Format
  extra: Record<string, string>
}

export const API_URL = "https://jobicy.com/api/v2/remote-jobs"
const PAGE_SIZE = 20

export interface JobicyJob {
  id: number
  url: string
  jobSlug?: string
  jobTitle: string
  companyName?: string
  jobIndustry?: string[]
  jobType?: string[]
  jobGeo?: string
  jobLevel?: string
  jobExcerpt?: string
  jobDescription?: string
  pubDate?: string
  salaryMin?: number
  salaryMax?: number
  salaryCurrency?: string
  salaryPeriod?: string
  annualSalaryMin?: number
  annualSalaryMax?: number
}

export function mapJob(j: JobicyJob): JobResult {
  const salary =
    salaryRange(j.salaryMin, j.salaryMax, j.salaryCurrency, j.salaryPeriod) ??
    salaryRange(j.annualSalaryMin, j.annualSalaryMax, j.salaryCurrency, "year")
  return {
    id: String(j.id),
    title: j.jobTitle,
    company: j.companyName ?? null,
    location: j.jobGeo ? j.jobGeo.replace(/\s*,\s*/g, ", ") : null,
    date: toISODate(j.pubDate ?? null),
    url: j.url,
    salary,
    employmentType: j.jobType?.length ? j.jobType.join(", ") : null,
  }
}

/**
 * Jobicy's `tag` parameter is a single search term; a multi-word tag that
 * matches nothing answers HTTP 400. We send the query's first word as the
 * server-side tag and then require every query word client-side in the title
 * and industry, so "transaction coordinator" never degrades to "coordinator".
 */
export async function fetchJobs(query: string | undefined, geo?: string, industry?: string): Promise<JobicyJob[]> {
  const p = new URLSearchParams({ count: "100" })
  const first = query?.split(/\s+/).find(Boolean)
  if (first) p.set("tag", first)
  if (geo) p.set("geo", geo)
  if (industry) p.set("industry", industry)
  let body: string | null
  try {
    body = await fetchText(`${API_URL}?${p.toString()}`, "application/json")
  } catch (e) {
    if (e instanceof Error && /\b400\b/.test(e.message)) return [] // Jobicy: no match for this tag/geo/industry
    throw e
  }
  if (!body) return []
  const data = JSON.parse(body) as { jobs?: JobicyJob[] }
  return Array.isArray(data.jobs) ? data.jobs : []
}

export async function runSearch(opts: SearchOpts): Promise<number> {
  const jobs = await fetchJobs(opts.query, opts.extra.geo, opts.extra.industry)
  if (!Array.isArray(jobs)) {
    writeError("Jobicy returned no job list", "BAD_RESPONSE")
    return 1
  }
  const all = jobs
    .filter((j) => matchesQuery(opts.query, j.jobTitle, (j.jobIndustry ?? []).join(" ")))
    .map(mapJob)
    .filter((r) => withinDays(r.date, opts.jobage))
  let results = all.slice((opts.page - 1) * PAGE_SIZE, opts.page * PAGE_SIZE)
  if (opts.limit) results = results.slice(0, opts.limit)
  printResults(results, { count: results.length, page: opts.page, total: all.length, pageSize: PAGE_SIZE, source: "Jobicy (https://jobicy.com)" }, opts.format)
  return 0
}
