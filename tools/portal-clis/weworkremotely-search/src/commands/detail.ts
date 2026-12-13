import { clean, extractJobPostingLD, fetchText, htmlToText, printDetail, toISODate, writeError } from "../helpers.js"
import { fetchItems, idFromLink, mapItem } from "./search.js"

// detail reads the posting page's schema.org JobPosting JSON-LD. If the page
// carries none, it falls back to the RSS item (same description text).

export function normalizeId(input: string): string | null {
  const s = input.trim()
  if (/weworkremotely\.com\/remote-jobs\//.test(s)) return idFromLink(s)
  return /^[a-z0-9-]+$/i.test(s) ? s : null
}

export async function runDetail(opts: { id: string; format: "json" | "plain" }): Promise<number> {
  const id = normalizeId(opts.id)
  if (!id) {
    writeError(`expected a WWR job slug or a weworkremotely.com/remote-jobs/... URL, got "${opts.id}"`, "BAD_ID")
    return 1
  }
  const url = `https://weworkremotely.com/remote-jobs/${id}`
  const html = await fetchText(url, "text/html")
  const ld = html ? extractJobPostingLD(html) : null
  if (ld) {
    const org = ld.hiringOrganization
    const loc = ld.applicantLocationRequirements
    const locs = (Array.isArray(loc) ? loc : loc ? [loc] : []).map((l: any) => l?.name).filter(Boolean)
    printDetail(
      {
        id,
        title: clean(ld.title) || "(untitled)",
        company: (typeof org === "object" ? clean(org?.name) : clean(org)) || null,
        location: locs.length ? locs.join(", ") : "Remote",
        date: toISODate(ld.datePosted ?? null),
        url,
        salary: null,
        employmentType: Array.isArray(ld.employmentType) ? ld.employmentType.join(", ") : ld.employmentType ?? null,
        description: htmlToText(ld.description),
        applyUrl: url,
      },
      opts.format,
    )
    return 0
  }
  const item = (await fetchItems()).find((i) => i.id === id)
  if (!item) {
    writeError(`posting "${id}" not found on the page or in the current feeds`, html === null ? "NOT_FOUND" : "PARSE_ERROR")
    return 1
  }
  printDetail({ ...mapItem(item), description: htmlToText(item.descriptionHtml), applyUrl: item.link }, opts.format)
  return 0
}
