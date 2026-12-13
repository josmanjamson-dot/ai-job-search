import { clean, extractJobPostingLD, fetchText, htmlToText, printDetail, salaryRange, toISODate, writeError } from "../helpers.js"

// Jobicy has no by-id API endpoint; the public job page carries a schema.org
// JobPosting JSON-LD block with the full description, which we read.

export function normalizeUrl(input: string): string | null {
  const s = input.trim()
  if (/^https?:\/\/(www\.)?jobicy\.com\/jobs\//.test(s)) return s.split("?")[0]
  if (/^\d+(-[a-z0-9-]+)?$/i.test(s)) return `https://jobicy.com/jobs/${s}`
  return null
}

export async function runDetail(opts: { id: string; format: "json" | "plain" }): Promise<number> {
  const url = normalizeUrl(opts.id)
  if (!url) {
    writeError(`expected a Jobicy job id (e.g. 158753) or a jobicy.com/jobs/... URL, got "${opts.id}"`, "BAD_ID")
    return 1
  }
  const html = await fetchText(url, "text/html")
  if (!html) {
    writeError(`posting not found: ${url}`, "NOT_FOUND")
    return 1
  }
  const ld = extractJobPostingLD(html)
  if (!ld) {
    writeError(`no JobPosting data found on ${url} (markup may have changed - see url-reference.md)`, "PARSE_ERROR")
    return 1
  }
  const org = ld.hiringOrganization
  const loc = ld.applicantLocationRequirements
  const locs = (Array.isArray(loc) ? loc : loc ? [loc] : []).map((l: any) => l?.name).filter(Boolean)
  const pay = ld.baseSalary?.value
  const id = url.match(/\/jobs\/(\d+)/)?.[1] ?? opts.id
  printDetail(
    {
      id,
      title: clean(ld.title) || "(untitled)",
      company: (typeof org === "object" ? clean(org?.name) : clean(org)) || null,
      location: locs.length ? locs.join(", ") : ld.jobLocationType === "TELECOMMUTE" ? "Remote" : null,
      date: toISODate(ld.datePosted ?? null),
      url,
      salary: pay ? salaryRange(pay.minValue, pay.maxValue, ld.baseSalary?.currency, pay.unitText?.toLowerCase()) : null,
      employmentType: Array.isArray(ld.employmentType) ? ld.employmentType.join(", ") : ld.employmentType ?? null,
      description: htmlToText(ld.description),
      applyUrl: url,
    },
    opts.format,
  )
  return 0
}
