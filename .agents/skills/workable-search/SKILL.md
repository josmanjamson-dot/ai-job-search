---
name: workable-search
version: 1.0.0
description: >
  Use this skill to search the public Workable job boards (apply.workable.com) of LATAM
  remote staffing agencies, starting with Scale Virtually; more agencies can be added by account
  slug. Trigger phrases: search Workable, Scale Virtually jobs, agency job board, LATAM staffing
  agency openings, vacantes de agencias, ofertas Scale Virtually, buscar en Workable.
context: fork
enabled: true  # set to false to keep this portal installed but have /scrape skip it
allowed-tools: Bash(bun run tools/portal-clis/workable-search/src/cli.ts *)
---

# Workable Agency Boards Search Skill

Lists and filters the open jobs on one or more **Workable** company boards through Workable's public job-board widget API. Built for LATAM staffing agencies that post on Workable (default: `scale-virtually`). No authentication, zero runtime dependencies.

## Usage terms

Workable's robots.txt allows this API. Keep volume low (one request per account) and apply through the posting's own Workable link.

## Commands

### Search

```bash
bun run tools/portal-clis/workable-search/src/cli.ts search [flags]
```

- `--query <text>` / `-q <text>` - keywords; every word must appear in the title or department.
- `--jobage <days>` - posted within N days (filtered client-side on the posting date).
- `--page <n>` - page number (1-indexed, 20 results per page).
- `--limit <n>` / `-n <n>` - cap results emitted (client-side).
- `--format json|table|plain` - default `json`. In `table`, the ID column comes last and is never truncated.
- `--accounts <list>` - comma-separated Workable account slugs (the part after `apply.workable.com/`). Default: `scale-virtually`. Edit `DEFAULT_ACCOUNTS` in `cli/src/commands/search.ts` to change the default.

### Detail

```bash
bun run tools/portal-clis/workable-search/src/cli.ts detail <id|url> [--format json|plain]
```

`id` is `<account>/<shortcode>` from `search` (e.g. `scale-virtually/88A362A28B`), an `apply.workable.com/<account>/j/<shortcode>` URL, or an `apply.workable.com/j/<shortcode>` link (tried against the default accounts). Returns description, requirements and benefits.

## Usage examples

```bash
# Every open Scale Virtually job
bun run tools/portal-clis/workable-search/src/cli.ts search --format table

# Coordinator roles
bun run tools/portal-clis/workable-search/src/cli.ts search -q "coordinator" --format table

# TC roles across several agencies
bun run tools/portal-clis/workable-search/src/cli.ts search -q "transaction coordinator" --accounts scale-virtually,<other-agency> --format table

# Assistant roles, last 14 days
bun run tools/portal-clis/workable-search/src/cli.ts search -q "assistant" --jobage 14 --format table

# Full posting
bun run tools/portal-clis/workable-search/src/cli.ts detail scale-virtually/88A362A28B --format plain
```

## Output formats

| Format | Best for |
|--------|----------|
| `json` | Default - programmatic use; `{ "meta": {...}, "results": [...] }`, each result has `id`, `title`, `company`, `location`, `date`, `url`, `salary`, `employmentType` (missing values are `null`) |
| `table` | Quick human-readable scanning |
| `plain` | Reading a single job's full detail (`detail`) |

All errors are written to **stderr** as `{ "error": "...", "code": "..." }` and the process exits with code `1`. Unknown flags are rejected (`UNKNOWN_FLAG`), never silently ignored.

## Notes

- Scale Virtually's own site answers HTTP 403 and asks AI crawlers to stay out; its jobs are read from Workable instead, whose robots.txt allows the API.
- The widget API returns every published job of an account in one response; filtering and paging are client-side.
- An account slug with no board is listed in `meta.missingAccounts`; if none of the accounts exist the CLI exits 1 with `NOT_FOUND`.
- Location is the posting's nominal country (e.g. Colombia) even when the text says 'based in Latin America' - read the detail.
- Requests retry 429/5xx with exponential backoff and jitter (max 6 retries). Endpoint details: `url-reference.md`.
