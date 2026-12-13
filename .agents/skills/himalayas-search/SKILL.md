---
name: himalayas-search
version: 1.0.0
description: >
  Use this skill to search Himalayas (himalayas.app), a global remote-jobs board with
  strong coverage of US real estate operations roles open to Latin America - transaction
  coordinator, listing coordinator, escrow/closing coordinator, real estate VA. Supports a
  country filter (e.g. CL, CO, MX) to keep only jobs that accept candidates in that country.
  Trigger phrases: search Himalayas, Himalayas jobs, remote jobs open to LATAM, remote jobs
  from Chile, transaction coordinator remote, empleos remotos, trabajo remoto Latinoamerica,
  buscar ofertas en Himalayas.
context: fork
enabled: true  # set to false to keep this portal installed but have /scrape skip it
allowed-tools: Bash(bun run tools/portal-clis/himalayas-search/src/cli.ts *)
---

# Himalayas Search Skill

Searches the **Himalayas** remote-jobs board through its official public JSON API. Every posting lists the countries it accepts, so `--location CL` returns only jobs open to candidates in Chile. No authentication, zero runtime dependencies.

## Usage terms

Himalayas publishes this API for public use. Credit Himalayas with a link when sharing results, keep volume low (a handful of queries per run), and don't redistribute the data in bulk.

## Commands

### Search

```bash
bun run tools/portal-clis/himalayas-search/src/cli.ts search [flags]
```

- `--query <text>` / `-q <text>` - keywords; every word must appear in the title, company and posting text (server-side Himalayas search). **Required.**
- `--jobage <days>` - posted within N days (filtered client-side on the posting date).
- `--page <n>` - page number (1-indexed, 20 results per page).
- `--limit <n>` / `-n <n>` - cap results emitted (client-side).
- `--format json|table|plain` - default `json`. In `table`, the ID column comes last and is never truncated.
- `--location <code>` / `-l <code>` - ISO-2 country code the job must accept (`CL`, `CO`, `MX`, `AR`, `US`...). Server-side.

### Detail

```bash
bun run tools/portal-clis/himalayas-search/src/cli.ts detail <id|url> [--format json|plain]
```

`id` is `<company-slug>/<job-slug>` from `search` (e.g. `hypr-service/latam-real-estate-transaction-coordinator`), or a full `himalayas.app/companies/.../jobs/...` URL. Returns the full description, the full country list, salary and the apply link.

## Usage examples

```bash
# TC roles open to candidates in Chile
bun run tools/portal-clis/himalayas-search/src/cli.ts search -q "transaction coordinator" -l CL --format table

# All remote TC roles (any country)
bun run tools/portal-clis/himalayas-search/src/cli.ts search -q "transaction coordinator" --format table

# Listing coordinator roles open to Colombia, last 14 days
bun run tools/portal-clis/himalayas-search/src/cli.ts search -q "listing coordinator" -l CO --jobage 14 --format table

# Escrow / closing coordinator
bun run tools/portal-clis/himalayas-search/src/cli.ts search -q "escrow coordinator" --format table

# Full posting
bun run tools/portal-clis/himalayas-search/src/cli.ts detail hypr-service/latam-real-estate-transaction-coordinator --format plain
```

## Output formats

| Format | Best for |
|--------|----------|
| `json` | Default - programmatic use; `{ "meta": {...}, "results": [...] }`, each result has `id`, `title`, `company`, `location`, `date`, `url`, `salary`, `employmentType` (missing values are `null`) |
| `table` | Quick human-readable scanning |
| `plain` | Reading a single job's full detail (`detail`) |

All errors are written to **stderr** as `{ "error": "...", "code": "..." }` and the process exits with code `1`. Unknown flags are rejected (`UNKNOWN_FLAG`), never silently ignored.

## Notes

- Search is server-side and matches the posting text, not just the title, so broad queries return related roles (e.g. Transaction Coordinator also brings Listing Coordinator).
- Page size is fixed at 20 by the API (`meta.total` gives the full count).
- Himalayas job pages answer HTTP 403 to non-browser clients, so `detail` re-queries the search API with the slug's words and matches the posting's guid. A posting that has expired returns `NOT_FOUND`.
- `--jobage` is applied client-side to the returned page only.
- Salaries are shown as posted (`USD 1,200-1,600/monthly`); many postings have none.
- Requests retry 429/5xx with exponential backoff and jitter (max 6 retries). Endpoint details: `url-reference.md`.
