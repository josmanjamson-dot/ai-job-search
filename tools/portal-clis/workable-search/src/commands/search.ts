import { fetchJSON, matchesQuery, printResults, toISODate, withinDays, writeError, type Format, type JobResult } from "../helpers.js"

export interface SearchOpts {
  query?: string
  jobage?: number
  page: number
  limit?: number
  format: Format
  extra: Record<string, string>
}

/**
 * Workable hosts the public job boards of many LATAM staffing agencies
 * (apply.workable.com/<account>). Its robots.txt allows the public widget API,
 * which lists every published job of one account in a single response.
 * Edit DEFAULT_ACCOUNTS to change which agencies a bare `search` covers.
 */
export const DEFAULT_ACCOUNTS = ["scale-virtually"]
const PAGE_SIZE = 20

export interface WorkableWidgetJob {
  title: string
  shortcode: string
  employment_type?: string
  telecommuting?: boolean
  department?: string
  url?: string
  published_on?: string
  created_at?: string
  country?: string
  city?: string
  state?: string
}

export function widgetUrl(account: string): string {
  return `https://apply.workable.com/api/v1/widget/accounts/${encodeURIComponent(account)}`
}

export function parseAccounts(raw: string | undefined): string[] {
  if (!raw) return DEFAULT_ACCOUNTS
  return raw.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean)
}

export function mapJob(account: string, accountName: string | null, j: WorkableWidgetJob): JobResult {
  const place = [j.city, j.state, j.country].filter((x) => x && x.trim()).join(", ")
  return {
    id: `${account}/${j.shortcode}`,
    title: j.title,
    company: accountName ?? account,
    location: [j.telecommuting ? "Remote" : null, place || null].filter(Boolean).join(" - ") || null,
    date: toISODate(j.published_on ?? j.created_at ?? null),
    url: j.url ?? `https://apply.workable.com/j/${j.shortcode}`,
    salary: null,
    employmentType: j.employment_type ?? null,
  }
}

export async function runSearch(opts: SearchOpts): Promise<number> {
  const accounts = parseAccounts(opts.extra.accounts)
  const all: JobResult[] = []
  const missing: string[] = []
  for (const account of accounts) {
    const data = await fetchJSON<{ name?: string; jobs?: WorkableWidgetJob[] }>(widgetUrl(account))
    if (!data || !Array.isArray(data.jobs)) {
      missing.push(account)
      continue
    }
    for (const j of data.jobs) {
      if (!matchesQuery(opts.query, j.title, j.department)) continue
      const r = mapJob(account, data.name ?? null, j)
      if (withinDays(r.date, opts.jobage)) all.push(r)
    }
  }
  if (missing.length === accounts.length) {
    writeError(`no Workable board found for: ${missing.join(", ")}`, "NOT_FOUND")
    return 1
  }
  all.sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))
  let results = all.slice((opts.page - 1) * PAGE_SIZE, opts.page * PAGE_SIZE)
  if (opts.limit) results = results.slice(0, opts.limit)
  printResults(
    results,
    { count: results.length, page: opts.page, total: all.length, pageSize: PAGE_SIZE, accounts, missingAccounts: missing, source: "Workable (https://apply.workable.com)" },
    opts.format,
  )
  return 0
}
