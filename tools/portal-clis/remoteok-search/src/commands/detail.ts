import { htmlToText, printDetail, writeError } from "../helpers.js"
import { fetchFeed, mapJob } from "./search.js"

// The public API feed carries each posting's full description, so detail looks
// the id up in the feed (one request) instead of scraping the job page.

export function normalizeId(input: string): string | null {
  const s = input.trim()
  const m = s.match(/remoteok\.com\/remote-jobs\/[^?#]*?-(\d+)(?:[?#]|$)/i)
  if (m) return m[1]
  return /^\d+$/.test(s) ? s : null
}

export async function runDetail(opts: { id: string; format: "json" | "plain" }): Promise<number> {
  const id = normalizeId(opts.id)
  if (!id) {
    writeError(`expected a numeric Remote OK id or a remoteok.com/remote-jobs/... URL, got "${opts.id}"`, "BAD_ID")
    return 1
  }
  const hit = (await fetchFeed()).find((j) => String(j.id) === id)
  if (!hit) {
    writeError(`posting ${id} is not in the current Remote OK feed (the API only serves recent postings)`, "NOT_FOUND")
    return 1
  }
  printDetail({ ...mapJob(hit), description: htmlToText(hit.description), applyUrl: hit.apply_url ?? hit.url }, opts.format)
  return 0
}
