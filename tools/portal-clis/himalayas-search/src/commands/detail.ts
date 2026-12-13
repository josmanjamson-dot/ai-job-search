import { fetchJSON, htmlToText, printDetail, writeError } from "../helpers.js"
import { buildSearchUrl, idFromGuid, mapJob, type HimalayasJob } from "./search.js"

// Himalayas job pages refuse non-browser clients (HTTP 403), but the public
// search API carries the full description. detail therefore re-queries the
// search API with the slug's words and picks the posting whose guid matches.

export function normalizeId(input: string): string | null {
  const s = input.trim()
  if (/himalayas\.app/.test(s)) {
    const id = idFromGuid(s)
    return id.includes("/") ? id : null
  }
  return /^[a-z0-9-]+\/[a-z0-9-]+$/i.test(s) ? s : null
}

export async function runDetail(opts: { id: string; format: "json" | "plain" }): Promise<number> {
  const id = normalizeId(opts.id)
  if (!id) {
    writeError(`expected "<company-slug>/<job-slug>" or a himalayas.app job URL, got "${opts.id}"`, "BAD_ID")
    return 1
  }
  const slug = id.split("/")[1]
  const words = slug.split("-").filter((w) => w.length > 2 && !/^\d+$/.test(w)).slice(0, 6).join(" ")
  for (let page = 1; page <= 3; page++) {
    const data = await fetchJSON<{ jobs?: HimalayasJob[] }>(buildSearchUrl(words || slug, page))
    const jobs = data?.jobs ?? []
    const hit = jobs.find((j) => idFromGuid(j.guid) === id)
    if (hit) {
      const base = mapJob(hit)
      const location = hit.locationRestrictions?.length ? hit.locationRestrictions.join(", ") : "Worldwide"
      printDetail({ ...base, location, description: htmlToText(hit.description), applyUrl: hit.applicationLink ?? hit.guid }, opts.format)
      return 0
    }
    if (jobs.length < 20) break
  }
  writeError(`posting "${id}" not found (it may have expired)`, "NOT_FOUND")
  return 1
}
