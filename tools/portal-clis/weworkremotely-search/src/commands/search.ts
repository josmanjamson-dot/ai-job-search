import { clean, decodeHtmlEntities, fetchText, matchesQuery, printResults, toISODate, withinDays, writeError, type Format, type JobResult } from "../helpers.js"

export interface SearchOpts {
  query?: string
  jobage?: number
  page: number
  limit?: number
  format: Format
  extra: Record<string, string>
}

const BASE = "https://weworkremotely.com"
const PAGE_SIZE = 20

/**
 * WWR's site search returns an empty HTML shell to non-browser clients, but its
 * public RSS feeds (allowed by robots.txt) carry the full postings. The
 * all-jobs feed holds only the newest ~100, so by default we also read the
 * non-engineering category feeds where coordinator/admin/ops roles land.
 */
export const DEFAULT_FEEDS = [
  "/remote-jobs.rss",
  "/categories/remote-customer-support-jobs.rss",
  "/categories/remote-management-and-finance-jobs.rss",
  "/categories/remote-sales-and-marketing-jobs.rss",
  "/categories/all-other-remote-jobs.rss",
]

export interface WwrItem {
  id: string
  title: string
  company: string | null
  region: string | null
  country: string | null
  state: string | null
  category: string | null
  type: string | null
  skills: string | null
  descriptionHtml: string | null
  pubDate: string | null
  link: string
}

function tag(chunk: string, name: string): string | null {
  const m = chunk.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i"))
  if (!m) return null
  const v = m[1].replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, "$1").trim()
  return v || null
}

export function idFromLink(link: string): string {
  return link.match(/\/remote-jobs\/([^/?#]+)/)?.[1] ?? link
}

/** Split the feed into <item> chunks and parse each independently. */
export function parseFeed(xml: string): WwrItem[] {
  const out: WwrItem[] = []
  for (const chunk of xml.split(/<item>/i).slice(1)) {
    const body = chunk.split(/<\/item>/i)[0]
    const rawTitle = tag(body, "title")
    const link = tag(body, "link") ?? tag(body, "guid")
    if (!rawTitle || !link) continue
    const title = decodeHtmlEntities(rawTitle)
    const sep = title.indexOf(": ")
    out.push({
      id: idFromLink(link),
      title: sep > 0 ? title.slice(sep + 2) : title,
      company: sep > 0 ? title.slice(0, sep) : null,
      region: tag(body, "region"),
      country: tag(body, "country"),
      state: tag(body, "state"),
      category: tag(body, "category"),
      type: tag(body, "type"),
      skills: tag(body, "skills"),
      descriptionHtml: tag(body, "description"),
      pubDate: tag(body, "pubDate"),
      link: link.trim(),
    })
  }
  return out
}

export function feedPath(category: string | undefined): string[] {
  if (!category) return DEFAULT_FEEDS
  if (category === "all") return ["/remote-jobs.rss"]
  const slug = category.replace(/^remote-|-jobs$/g, "")
  return [slug === "all-other" ? "/categories/all-other-remote-jobs.rss" : `/categories/remote-${slug}-jobs.rss`]
}

export async function fetchItems(category?: string): Promise<WwrItem[]> {
  const seen = new Map<string, WwrItem>()
  for (const path of feedPath(category)) {
    const xml = await fetchText(BASE + path, "application/rss+xml, application/xml;q=0.9")
    if (xml === null && category) throw new Error(`unknown WWR category feed: ${path}`)
    for (const item of parseFeed(xml ?? "")) if (!seen.has(item.id)) seen.set(item.id, item)
  }
  return [...seen.values()]
}

export function mapItem(i: WwrItem): JobResult {
  const loc = [i.region, i.country, i.state].map((x) => clean(x)).filter(Boolean)
  return {
    id: i.id,
    title: i.title,
    company: i.company,
    location: loc.length ? [...new Set(loc)].join(", ") : null,
    date: toISODate(i.pubDate),
    url: i.link,
    salary: null,
    employmentType: i.type,
  }
}

export async function runSearch(opts: SearchOpts): Promise<number> {
  let items: WwrItem[]
  try {
    items = await fetchItems(opts.extra.category)
  } catch (e) {
    if (!opts.extra.category) throw e
    writeError(`unknown --category "${opts.extra.category}" (no such WWR feed) - see --help for valid slugs`, "BAD_ARG")
    return 1
  }
  if (items.length === 0) {
    writeError("We Work Remotely feeds returned no items", "BAD_RESPONSE")
    return 1
  }
  const all = items
    .filter((i) => matchesQuery(opts.query, i.title, i.category, i.skills))
    .map(mapItem)
    .filter((r) => withinDays(r.date, opts.jobage))
    .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))
  let results = all.slice((opts.page - 1) * PAGE_SIZE, opts.page * PAGE_SIZE)
  if (opts.limit) results = results.slice(0, opts.limit)
  printResults(
    results,
    { count: results.length, page: opts.page, total: all.length, scanned: items.length, pageSize: PAGE_SIZE, source: "We Work Remotely (https://weworkremotely.com)" },
    opts.format,
  )
  return 0
}
