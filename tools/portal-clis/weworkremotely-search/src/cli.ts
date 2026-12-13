#!/usr/bin/env bun
// Self-contained weworkremotely CLI (search + detail). No external CLI framework,
// zero runtime dependencies: it runs anywhere `bun` is available.
// Data: We Work Remotely public RSS feeds (https://weworkremotely.com/remote-jobs.rss), allowed by robots.txt.

import { runSearch, type SearchOpts } from "./commands/search.js"
import { runDetail } from "./commands/detail.js"
import { writeError, type Format } from "./helpers.js"

interface Flags {
  _: string[]
  [k: string]: string | boolean | string[]
}

function parseFlags(argv: string[]): Flags {
  const flags: Flags = { _: [] }
  const alias: Record<string, string> = { q: "query", n: "limit", h: "help" }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a.startsWith("-")) {
      const key = alias[a.replace(/^-+/, "")] ?? a.replace(/^-+/, "")
      const next = argv[i + 1]
      if (next === undefined || next.startsWith("-")) {
        flags[key] = true
      } else {
        flags[key] = next
        i++
      }
    } else {
      ;(flags._ as string[]).push(a)
    }
  }
  return flags
}

const HELP = `weworkremotely-cli - search remote jobs on We Work Remotely

USAGE
  bun run src/cli.ts search [flags]
  bun run src/cli.ts detail <id|url> [--format json|plain]

SEARCH FLAGS
  --query, -q <text>      Keywords; every word must appear in the title/tags.
  --jobage <days>         Posted within N days (filtered client-side).
  --page <n>              1-indexed page (20 results/page). Default 1.
  --limit, -n <n>         Cap results emitted (client-side).
  --format <fmt>          json (default) | table | plain.
  --category <slug>       Read one feed only: all, customer-support, management-and-finance,
                          sales-and-marketing, all-other, design, devops-sysadmin...

EXAMPLES
  bun run src/cli.ts search -q "coordinator" --format table
  bun run src/cli.ts search -q "assistant" --category all-other --format table
  bun run src/cli.ts search -q "real estate" --jobage 30 --format table
  bun run src/cli.ts search --category customer-support --limit 10 --format table
  bun run src/cli.ts detail <slug-from-search> --format plain
`

const EXTRA_FLAGS: string[] = ["category"]
const QUERY_REQUIRED = false

// Unknown flags are rejected, never silently dropped: a discarded filter
// changes what the search returns with no error.
const KNOWN_FLAGS: Record<string, Set<string>> = {
  search: new Set(["query", "jobage", "page", "limit", "format", "help", ...EXTRA_FLAGS]),
  detail: new Set(["format", "help"]),
}

function wholeNumber(name: string, raw: string | boolean | string[]): number | null {
  const val = typeof raw === "string" ? Number(raw.trim()) : NaN
  if (!Number.isInteger(val) || val < 1) {
    writeError(`--${name} must be a whole number of at least 1, got "${raw}"`, "BAD_ARG")
    return null
  }
  return val
}

async function main(): Promise<number> {
  const flags = parseFlags(process.argv.slice(2))
  const cmd = (flags._ as string[])[0]

  if (!cmd || flags.help) {
    process.stdout.write(HELP)
    return cmd ? 0 : 1
  }

  const known = KNOWN_FLAGS[cmd]
  if (!known) {
    writeError(`Unknown command "${cmd}"`, "BAD_CMD")
    return 1
  }
  for (const key of Object.keys(flags)) {
    if (key === "_" || known.has(key)) continue
    writeError(`unknown flag --${key} for '${cmd}' - flags are never silently ignored; see --help for the supported flags`, "UNKNOWN_FLAG")
    return 1
  }

  if (cmd === "search") {
    if (flags.query !== undefined && (typeof flags.query !== "string" || !flags.query.trim())) {
      writeError("--query requires a non-empty value", "BAD_ARG")
      return 1
    }
    if (QUERY_REQUIRED && flags.query === undefined) {
      writeError('the --query/-q flag is required (e.g. -q "transaction coordinator")', "NO_QUERY")
      return 1
    }
    const fmt = flags.format !== undefined ? String(flags.format) : "json"
    if (!["json", "table", "plain"].includes(fmt)) {
      writeError(`--format must be one of json|table|plain, got "${fmt}"`, "BAD_ARG")
      return 1
    }
    const nums: Record<string, number | undefined> = {}
    for (const name of ["jobage", "page", "limit"]) {
      if (flags[name] === undefined) continue
      const v = wholeNumber(name, flags[name])
      if (v === null) return 1
      nums[name] = v
    }
    const extra: Record<string, string> = {}
    for (const name of EXTRA_FLAGS) {
      if (flags[name] === undefined) continue
      if (typeof flags[name] !== "string" || !(flags[name] as string).trim()) {
        writeError(`--${name} requires a non-empty value`, "BAD_ARG")
        return 1
      }
      extra[name] = (flags[name] as string).trim()
    }
    const opts: SearchOpts = {
      query: typeof flags.query === "string" ? flags.query.trim() : undefined,
      jobage: nums.jobage,
      page: nums.page ?? 1,
      limit: nums.limit,
      format: fmt as Format,
      extra,
    }
    return runSearch(opts)
  }

  const id = (flags._ as string[])[1]
  if (!id) {
    writeError("detail requires an <id|url>", "NO_ID")
    return 1
  }
  const fmt = flags.format !== undefined ? String(flags.format) : "json"
  if (!["json", "plain"].includes(fmt)) {
    writeError(`--format must be one of json|plain, got "${fmt}"`, "BAD_ARG")
    return 1
  }
  return runDetail({ id, format: fmt as "json" | "plain" })
}

main()
  .then((code) => process.exit(code))
  .catch((e) => {
    writeError(e instanceof Error ? e.message : String(e), "INTERNAL_ERROR")
    process.exit(1)
  })
