import { fetchJSON, printResults, salaryRange, toISODate, withinDays, writeError, type Format, type JobResult } from "../helpers.js"

export interface SearchOpts {
  query?: string
  jobage?: number
  page: number
  limit?: number
  format: Format
  extra: Record<string, string>
}

export const SEARCH_URL = "https://himalayas.app/jobs/api/search"

export interface HimalayasJob {
  title: string
  excerpt?: string
  companyName?: string
  companySlug?: string
  employmentType?: string
  minSalary?: number | null
  maxSalary?: number | null
  salaryPeriod?: string | null
  currency?: string | null
  locationRestrictions?: string[]
  categories?: string[]
  description?: string
  pubDate?: number | string
  expiryDate?: number | string
  applicationLink?: string
  guid: string
}

/** guid https://himalayas.app/companies/<company>/jobs/<slug> -> "<company>/<slug>" */
export function idFromGuid(guid: string): string {
  const m = guid.match(/\/companies\/([^/]+)\/jobs\/([^/?#]+)/)
  return m ? `${m[1]}/${m[2]}` : guid
}

export function summarizeLocations(locs: string[] | undefined): string | null {
  if (!locs || locs.length === 0) return "Worldwide"
  if (locs.length <= 4) return locs.join(", ")
  // Long lists are alphabetical (Anguilla, Antigua...), which hides the countries
  // that matter; surface the main LATAM markets and the US instead.
  const key = ["Chile", "Colombia", "Mexico", "Argentina", "Peru", "Venezuela", "United States"].filter((c) => locs.includes(c))
  return key.length ? `${locs.length} countries incl. ${key.join(", ")}` : `${locs.slice(0, 3).join(", ")} +${locs.length - 3} more`
}

export function mapJob(j: HimalayasJob): JobResult {
  return {
    id: idFromGuid(j.guid),
    title: j.title,
    company: j.companyName ?? null,
    location: summarizeLocations(j.locationRestrictions),
    date: toISODate(j.pubDate ?? null),
    url: j.guid,
    salary: salaryRange(j.minSalary, j.maxSalary, j.currency, j.salaryPeriod),
    employmentType: j.employmentType ?? null,
  }
}

export function buildSearchUrl(query: string, page: number, country?: string): string {
  const p = new URLSearchParams({ q: query })
  if (page > 1) p.set("page", String(page))
  if (country) p.set("country", country)
  return `${SEARCH_URL}?${p.toString()}`
}

export async function runSearch(opts: SearchOpts): Promise<number> {
  const url = buildSearchUrl(opts.query!, opts.page, opts.extra.location)
  const data = await fetchJSON<{ totalCount?: number; jobs?: HimalayasJob[] }>(url)
  if (!data || !Array.isArray(data.jobs)) {
    writeError("Himalayas returned no job list", "BAD_RESPONSE")
    return 1
  }
  let results = data.jobs.map(mapJob).filter((r) => withinDays(r.date, opts.jobage))
  if (opts.limit) results = results.slice(0, opts.limit)
  printResults(results, { count: results.length, page: opts.page, total: data.totalCount ?? null, pageSize: 20, source: "Himalayas (https://himalayas.app)" }, opts.format)
  return 0
}
