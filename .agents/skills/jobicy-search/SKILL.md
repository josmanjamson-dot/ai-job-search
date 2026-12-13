---
name: jobicy-search
version: 1.0.0
description: >
  Use this skill to search Jobicy (jobicy.com), a global remote-jobs board with an official
  public API, filterable by region (e.g. LATAM) and industry. Trigger phrases: search Jobicy,
  Jobicy jobs, remote coordinator jobs, remote admin jobs LATAM, empleos remotos, trabajo remoto,
  buscar ofertas en Jobicy.
context: fork
enabled: true  # set to false to keep this portal installed but have /scrape skip it
allowed-tools: Bash(bun run tools/portal-clis/jobicy-search/src/cli.ts *)
---

# Jobicy Search Skill

Searches the **Jobicy** remote-jobs board through its official public API v2 (latest 100 postings per query). No authentication, zero runtime dependencies.

## Usage terms

Jobicy's API notice asks that Jobicy be credited with a direct link and that applications go to the original job URL. Keep volume low.

## Commands

### Search

```bash
bun run tools/portal-clis/jobicy-search/src/cli.ts search [flags]
```

- `--query <text>` / `-q <text>` - keywords; every word must appear in the title or industry.
- `--jobage <days>` - posted within N days (filtered client-side on the posting date).
- `--page <n>` - page number (1-indexed, 20 results per page).
- `--limit <n>` / `-n <n>` - cap results emitted (client-side).
- `--format json|table|plain` - default `json`. In `table`, the ID column comes last and is never truncated.
- `--geo <slug>` - region filter, server-side (`latam`, `usa`, `canada`, `europe`, `anywhere`...).
- `--industry <slug>` - industry filter, server-side (`admin`, `supporting`, `marketing`, `business`...).

### Detail

```bash
bun run tools/portal-clis/jobicy-search/src/cli.ts detail <id|url> [--format json|plain]
```

`id` is the numeric id from `search` (e.g. `158753`) or a `jobicy.com/jobs/...` URL. Reads the job page's schema.org JobPosting data: full description, salary, employment type.

## Usage examples

```bash
# Coordinator roles
bun run tools/portal-clis/jobicy-search/src/cli.ts search -q "coordinator" --format table

# Real estate roles
bun run tools/portal-clis/jobicy-search/src/cli.ts search -q "real estate" --format table

# Roles open to LATAM
bun run tools/portal-clis/jobicy-search/src/cli.ts search -q "assistant" --geo latam --format table

# Admin industry, last 7 days
bun run tools/portal-clis/jobicy-search/src/cli.ts search --industry admin --jobage 7 --format table

# Full posting
bun run tools/portal-clis/jobicy-search/src/cli.ts detail 158753 --format plain
```

## Output formats

| Format | Best for |
|--------|----------|
| `json` | Default - programmatic use; `{ "meta": {...}, "results": [...] }`, each result has `id`, `title`, `company`, `location`, `date`, `url`, `salary`, `employmentType` (missing values are `null`) |
| `table` | Quick human-readable scanning |
| `plain` | Reading a single job's full detail (`detail`) |

All errors are written to **stderr** as `{ "error": "...", "code": "..." }` and the process exits with code `1`. Unknown flags are rejected (`UNKNOWN_FLAG`), never silently ignored.

## Notes

- Jobicy's `tag` parameter accepts one search term (a multi-word tag that matches nothing returns HTTP 400). The CLI sends the query's first word as `tag` and then requires every query word in the title/industry client-side, so `transaction coordinator` is never widened to every coordinator.
- The board has few US real estate roles; expect zero results for `transaction coordinator` on most days.
- An HTTP 400 for a `--geo`/`--industry` slug is treated as zero results (that is how the API reports an unknown/empty filter).
- Requests retry 429/5xx with exponential backoff and jitter (max 6 retries). Endpoint details: `url-reference.md`.
