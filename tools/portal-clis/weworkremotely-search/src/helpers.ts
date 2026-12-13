// Shared plumbing for the weworkremotely CLI: honest-UA fetch with backoff, error
// writer, HTML-to-text cleaning, JSON-LD JobPosting extraction, client-side
// keyword/age filtering and the three output formats. Zero runtime dependencies.

export function writeError(error: string, code: string): void {
  process.stderr.write(JSON.stringify({ error, code }) + "\n")
}

const UA = "Mozilla/5.0 (compatible; weworkremotely-cli/1.0)"

/**
 * Fetch a URL with exponential backoff + jitter on 429/5xx (max 6 retries).
 * Returns null on a 404 instead of throwing.
 */
export async function fetchText(url: string, accept = "application/json, text/html;q=0.9, */*;q=0.8"): Promise<string | null> {
  const maxRetries = 6
  let delay = 500
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const response = await fetch(url, {
      headers: { "User-Agent": UA, Accept: accept, "Accept-Language": "en-US,en;q=0.9" },
      redirect: "follow",
      signal: AbortSignal.timeout(20000),
    })
    if (response.status === 429 || response.status >= 500) {
      if (attempt === maxRetries) throw new Error(`Request failed: ${response.status} ${response.statusText}`)
      const jitter = Math.floor(Math.random() * 500)
      await new Promise((r) => setTimeout(r, delay + jitter))
      delay = Math.min(delay * 2, 8000)
      continue
    }
    if (response.status === 404) return null
    if (!response.ok) throw new Error(`Request failed: ${response.status} ${response.statusText} (${url})`)
    return response.text()
  }
  throw new Error("Request failed after max retries")
}

export async function fetchJSON<T = unknown>(url: string): Promise<T | null> {
  const body = await fetchText(url, "application/json")
  if (body === null) return null
  try {
    return JSON.parse(body) as T
  } catch {
    throw new Error(`Response from ${url} was not valid JSON`)
  }
}

export interface JobResult {
  id: string
  title: string
  company: string | null
  location: string | null
  date: string | null
  url: string
  salary: string | null
  employmentType: string | null
}

export interface JobDetail extends JobResult {
  description: string | null
  applyUrl: string | null
}

function numericEntity(cp: number): string {
  return cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : ""
}

export function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;|&rsquo;|&lsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&ndash;/g, "-")
    .replace(/&mdash;/g, "-")
    .replace(/&hellip;/g, "...")
    .replace(/&#(\d+);/g, (_, dec) => numericEntity(parseInt(dec, 10)))
    .replace(/&#[xX]([0-9a-fA-F]+);/g, (_, hex) => numericEntity(parseInt(hex, 16)))
    .replace(/&amp;/g, "&")
}

/** One-line text: tags stripped, entities decoded, whitespace collapsed. */
export function clean(html: string | null | undefined): string {
  if (!html) return ""
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim()
}

/** Multi-line text from rich HTML: block tags become line breaks, list items get bullets. */
export function htmlToText(html: string | null | undefined): string | null {
  if (!html) return null
  // Plain-text descriptions (some JSON-LD blocks) flatten lists into " • " runs;
  // turn those back into one bullet per line.
  if (!/<[a-z\/]/i.test(html) && !/&lt;[a-z\/]/i.test(html)) {
    return decodeHtmlEntities(html).replace(/\s*•\s*/g, "\n- ").replace(/[ \t]+/g, " ").trim() || null
  }
  // Some feeds (RSS) entity-encode the HTML itself; decode once first if so.
  let h = /&lt;[a-z\/]/i.test(html) && !/<[a-z\/]/i.test(html) ? decodeHtmlEntities(html) : html
  h = h
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/\s+/g, " ")
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<li[^>]*>/gi, "\n- ")
    .replace(/<\/(p|li|ul|ol|div|h\d|tr|section)>/gi, "\n")
    .replace(/<(p|h\d|ul|ol|div|section)[^>]*>/gi, "\n")
  const text = h
    .split("\n")
    .map((line) => {
      const bullet = line.trimStart().startsWith("- ")
      const c = clean(line.trimStart().replace(/^- /, ""))
      return c ? (bullet ? `- ${c}` : c) : ""
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
  return text || null
}

/** Pull the first schema.org JobPosting out of a page's JSON-LD blocks. */
export function extractJobPostingLD(html: string): Record<string, any> | null {
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(html)) !== null) {
    let data: any
    try {
      data = JSON.parse(m[1].trim())
    } catch {
      continue
    }
    const stack = Array.isArray(data) ? [...data] : [data]
    while (stack.length) {
      const node = stack.shift()
      if (!node || typeof node !== "object") continue
      const t = node["@type"]
      if (t === "JobPosting" || (Array.isArray(t) && t.includes("JobPosting"))) return node
      if (Array.isArray(node["@graph"])) stack.push(...node["@graph"])
    }
  }
  return null
}

/** "transaction coordinator" -> every word must appear in the haystack (case-insensitive). */
export function matchesQuery(query: string | undefined, ...fields: (string | null | undefined)[]): boolean {
  if (!query) return true
  const hay = fields.filter(Boolean).join(" ").toLowerCase()
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w))
}

/** True when the ISO date is within `days` of now (or when no age filter / no date). */
export function withinDays(date: string | null, days: number | undefined): boolean {
  if (!days || !date) return true
  const t = Date.parse(date)
  if (Number.isNaN(t)) return true
  return Date.now() - t <= days * 86400000
}

export function toISODate(v: string | number | null | undefined): string | null {
  if (v === null || v === undefined || v === "") return null
  const n = typeof v === "number" ? v : /^\d+$/.test(String(v)) ? Number(v) : NaN
  const d = Number.isNaN(n) ? new Date(String(v)) : new Date(n < 1e12 ? n * 1000 : n)
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10)
}

export function salaryRange(min: unknown, max: unknown, currency?: unknown, period?: unknown): string | null {
  const lo = Number(min) || 0
  const hi = Number(max) || 0
  if (!lo && !hi) return null
  const cur = currency ? `${currency} ` : ""
  const per = period ? `/${period}` : ""
  const fmt = (n: number) => n.toLocaleString("en-US")
  return lo && hi ? `${cur}${fmt(lo)}-${fmt(hi)}${per}` : `${cur}${fmt(lo || hi)}${per}`
}

export type Format = "json" | "table" | "plain"

function trunc(s: string | null, n: number): string {
  const v = s ?? "-"
  return v.length > n ? v.slice(0, n - 1) + "…" : v
}

export function printResults(results: JobResult[], meta: Record<string, unknown>, format: Format): void {
  if (format === "json") {
    process.stdout.write(JSON.stringify({ meta, results }, null, 2) + "\n")
    return
  }
  if (format === "table") {
    // The id goes last and is never truncated, so it can be pasted into `detail`.
    const rows = results.map((r) =>
      [trunc(r.date, 10).padEnd(10), trunc(r.title, 46).padEnd(46), trunc(r.company, 22).padEnd(22), trunc(r.location, 28).padEnd(28), r.id].join("  "),
    )
    const head = ["DATE".padEnd(10), "TITLE".padEnd(46), "COMPANY".padEnd(22), "LOCATION".padEnd(28), "ID"].join("  ")
    process.stdout.write([head, ...rows].join("\n") + `\n\n${results.length} result(s)\n`)
    return
  }
  for (const r of results) {
    process.stdout.write(
      `${r.title}\n  Company: ${r.company ?? "-"}\n  Location: ${r.location ?? "-"}\n  Date: ${r.date ?? "-"}\n  Salary: ${r.salary ?? "-"}\n  Type: ${r.employmentType ?? "-"}\n  ID: ${r.id}\n  URL: ${r.url}\n\n`,
    )
  }
}

export function printDetail(d: JobDetail, format: "json" | "plain"): void {
  if (format === "json") {
    process.stdout.write(JSON.stringify(d, null, 2) + "\n")
    return
  }
  process.stdout.write(
    `${d.title}\nCompany: ${d.company ?? "-"}\nLocation: ${d.location ?? "-"}\nDate: ${d.date ?? "-"}\nSalary: ${d.salary ?? "-"}\nType: ${d.employmentType ?? "-"}\nURL: ${d.url}\nApply: ${d.applyUrl ?? "-"}\n\n${d.description ?? "(no description)"}\n`,
  )
}
