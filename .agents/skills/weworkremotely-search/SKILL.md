---
name: weworkremotely-search
version: 1.0.0
description: >
  Use this skill to search We Work Remotely (weworkremotely.com), a large remote-jobs board,
  through its public RSS feeds (customer support, operations/finance, sales and "all other"
  categories by default). Trigger phrases: search We Work Remotely, WWR jobs, remote support jobs,
  remote operations jobs, empleos remotos, trabajo remoto, buscar ofertas en We Work Remotely.
context: fork
enabled: true  # set to false to keep this portal installed but have /scrape skip it
allowed-tools: Bash(bun run tools/portal-clis/weworkremotely-search/src/cli.ts *)
---

# We Work Remotely Search Skill

Searches **We Work Remotely** by reading its public RSS feeds (5 feeds by default: all newest jobs plus the customer-support, management-and-finance, sales-and-marketing and all-other categories) and filtering them by keyword and age. No authentication, zero runtime dependencies.

## Usage terms

WWR's robots.txt allows these feeds. Keep volume low (one run = 5 feed requests) and link back to the original postings.

## Commands

### Search

```bash
bun run tools/portal-clis/weworkremotely-search/src/cli.ts search [flags]
```

- `--query <text>` / `-q <text>` - keywords; every word must appear in the title, category or skills.
- `--jobage <days>` - posted within N days (filtered client-side on the posting date).
- `--page <n>` - page number (1-indexed, 20 results per page).
- `--limit <n>` / `-n <n>` - cap results emitted (client-side).
- `--format json|table|plain` - default `json`. In `table`, the ID column comes last and is never truncated.
- `--category <slug>` - read one feed only: `all`, `customer-support`, `management-and-finance`, `sales-and-marketing`, `all-other`, `design`, `devops-sysadmin`, `full-stack-programming`...

### Detail

```bash
bun run tools/portal-clis/weworkremotely-search/src/cli.ts detail <id|url> [--format json|plain]
```

`id` is the job slug from `search` or a `weworkremotely.com/remote-jobs/...` URL. Reads the job page's schema.org JobPosting data, falling back to the RSS item.

## Usage examples

```bash
# Coordinator roles (default feeds)
bun run tools/portal-clis/weworkremotely-search/src/cli.ts search -q "coordinator" --format table

# Assistant roles in the 'all other' category
bun run tools/portal-clis/weworkremotely-search/src/cli.ts search -q "assistant" --category all-other --format table

# Real estate, last 30 days
bun run tools/portal-clis/weworkremotely-search/src/cli.ts search -q "real estate" --jobage 30 --format table

# Newest customer-support jobs
bun run tools/portal-clis/weworkremotely-search/src/cli.ts search --category customer-support --limit 10 --format table

# Full posting
bun run tools/portal-clis/weworkremotely-search/src/cli.ts detail <slug-from-search> --format plain
```

## Output formats

| Format | Best for |
|--------|----------|
| `json` | Default - programmatic use; `{ "meta": {...}, "results": [...] }`, each result has `id`, `title`, `company`, `location`, `date`, `url`, `salary`, `employmentType` (missing values are `null`) |
| `table` | Quick human-readable scanning |
| `plain` | Reading a single job's full detail (`detail`) |

All errors are written to **stderr** as `{ "error": "...", "code": "..." }` and the process exits with code `1`. Unknown flags are rejected (`UNKNOWN_FLAG`), never silently ignored.

## Notes

- WWR's HTML search returns an empty shell to non-browser clients, so the CLI uses the RSS feeds; each holds the newest postings of its category.
- Titles in the feed are `Company: Role`; the CLI splits them into `company` and `title`.
- US real estate roles are rare on WWR; expect zero results for `transaction coordinator` on most days.
- An unknown `--category` slug exits 1 with `BAD_ARG`.
- Requests retry 429/5xx with exponential backoff and jitter (max 6 retries). Endpoint details: `url-reference.md`.
