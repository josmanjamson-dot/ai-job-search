---
name: remoteok-search
version: 1.0.0
description: >
  Use this skill to search Remote OK (remoteok.com), a global remote-jobs board, through its
  public API feed of the newest postings. Trigger phrases: search Remote OK, RemoteOK jobs, remote
  jobs feed, newest remote jobs, empleos remotos, trabajo remoto, buscar ofertas en Remote OK.
context: fork
enabled: true  # set to false to keep this portal installed but have /scrape skip it
allowed-tools: Bash(bun run tools/portal-clis/remoteok-search/src/cli.ts *)
---

# Remote OK Search Skill

Filters the **Remote OK** public API feed (the newest ~100 postings across all categories) by keyword and age. No authentication, zero runtime dependencies.

## ⚠️ Personal use only

Remote OK's API terms require crediting Remote OK as the source with a followed link, and its robots.txt asks AI crawlers (ClaudeBot, GPTBot and others) to stay out of the site. This CLI identifies itself honestly and only reads the public API, but **use it for personal job hunting only: keep volume low (one feed request per run), don't use it commercially or for bulk data collection.** Run it on your own responsibility.

## Commands

### Search

```bash
bun run tools/portal-clis/remoteok-search/src/cli.ts search [flags]
```

- `--query <text>` / `-q <text>` - keywords; every word must appear in the title or tags.
- `--jobage <days>` - posted within N days (filtered client-side on the posting date).
- `--page <n>` - page number (1-indexed, 20 results per page).
- `--limit <n>` / `-n <n>` - cap results emitted (client-side).
- `--format json|table|plain` - default `json`. In `table`, the ID column comes last and is never truncated.

### Detail

```bash
bun run tools/portal-clis/remoteok-search/src/cli.ts detail <id|url> [--format json|plain]
```

`id` is the numeric id from `search` (e.g. `1137622`) or a `remoteok.com/remote-jobs/...-<id>` URL. Looked up in the same feed, so only recent postings can be fetched.

## Usage examples

```bash
# Coordinator roles
bun run tools/portal-clis/remoteok-search/src/cli.ts search -q "coordinator" --format table

# Real estate roles
bun run tools/portal-clis/remoteok-search/src/cli.ts search -q "real estate" --format table

# Assistant roles, last 7 days
bun run tools/portal-clis/remoteok-search/src/cli.ts search -q "assistant" --jobage 7 --format table

# Everything in the feed
bun run tools/portal-clis/remoteok-search/src/cli.ts search --limit 20 --format table

# Full posting
bun run tools/portal-clis/remoteok-search/src/cli.ts detail 1137622 --format plain
```

## Output formats

| Format | Best for |
|--------|----------|
| `json` | Default - programmatic use; `{ "meta": {...}, "results": [...] }`, each result has `id`, `title`, `company`, `location`, `date`, `url`, `salary`, `employmentType` (missing values are `null`) |
| `table` | Quick human-readable scanning |
| `plain` | Reading a single job's full detail (`detail`) |

All errors are written to **stderr** as `{ "error": "...", "code": "..." }` and the process exits with code `1`. Unknown flags are rejected (`UNKNOWN_FLAG`), never silently ignored.

## Notes

- The API has no search parameter (`?tag=` is ignored); filtering is client-side over the ~100 newest postings, so results are few and change daily.
- Matching uses title + tags only; Remote OK tags broadly, so loosely related roles can appear.
- Salary is shown when the posting sets `salary_min`/`salary_max` (assumed USD/year, Remote OK's convention).
- Requests retry 429/5xx with exponential backoff and jitter (max 6 retries). Endpoint details: `url-reference.md`.
