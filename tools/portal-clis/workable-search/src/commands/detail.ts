import { fetchJSON, htmlToText, printDetail, toISODate, writeError } from "../helpers.js"
import { DEFAULT_ACCOUNTS } from "./search.js"

// Per-job JSON: apply.workable.com/api/v2/accounts/<account>/jobs/<shortcode>.
// A bare shortcode or an apply.workable.com/j/<shortcode> link carries no
// account, so those are tried against DEFAULT_ACCOUNTS.

interface WorkableJob {
  shortcode: string
  title: string
  remote?: boolean
  workplace?: string
  type?: string
  published?: string
  location?: { city?: string; country?: string; region?: string | null }
  description?: string
  requirements?: string
  benefits?: string
}

export function parseId(input: string): { account: string | null; shortcode: string } | null {
  const s = input.trim()
  let m = s.match(/apply\.workable\.com\/(?!j\/|api\/)([^/?#]+)\/j\/([A-Z0-9]+)/i)
  if (m) return { account: m[1].toLowerCase(), shortcode: m[2] }
  m = s.match(/apply\.workable\.com\/j\/([A-Z0-9]+)/i)
  if (m) return { account: null, shortcode: m[1] }
  m = s.match(/^([a-z0-9-]+)\/([A-Z0-9]{6,})$/i)
  if (m) return { account: m[1].toLowerCase(), shortcode: m[2] }
  return /^[A-Z0-9]{6,}$/i.test(s) ? { account: null, shortcode: s } : null
}

export async function runDetail(opts: { id: string; format: "json" | "plain" }): Promise<number> {
  const parsed = parseId(opts.id)
  if (!parsed) {
    writeError(`expected "<account>/<shortcode>", a shortcode, or an apply.workable.com URL, got "${opts.id}"`, "BAD_ID")
    return 1
  }
  const accounts = parsed.account ? [parsed.account] : DEFAULT_ACCOUNTS
  for (const account of accounts) {
    const j = await fetchJSON<WorkableJob>(`https://apply.workable.com/api/v2/accounts/${account}/jobs/${parsed.shortcode}`)
    if (!j || !j.title) continue
    const place = [j.location?.city, j.location?.region, j.location?.country].filter(Boolean).join(", ")
    const sections = [
      htmlToText(j.description),
      j.requirements ? `Requirements\n${htmlToText(j.requirements)}` : null,
      j.benefits ? `Benefits\n${htmlToText(j.benefits)}` : null,
    ].filter(Boolean)
    printDetail(
      {
        id: `${account}/${j.shortcode}`,
        title: j.title,
        company: account,
        location: [j.remote || j.workplace === "remote" ? "Remote" : null, place || null].filter(Boolean).join(" - ") || null,
        date: toISODate(j.published ?? null),
        url: `https://apply.workable.com/${account}/j/${j.shortcode}/`,
        salary: null,
        employmentType: j.type ?? null,
        description: sections.join("\n\n") || null,
        applyUrl: `https://apply.workable.com/${account}/j/${j.shortcode}/apply/`,
      },
      opts.format,
    )
    return 0
  }
  writeError(`job ${parsed.shortcode} not found${parsed.account ? ` on account ${parsed.account}` : ` on default accounts (${DEFAULT_ACCOUNTS.join(", ")}) - pass "<account>/<shortcode>"`}`, "NOT_FOUND")
  return 1
}
