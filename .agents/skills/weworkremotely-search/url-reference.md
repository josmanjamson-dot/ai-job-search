# We Work Remotely Search - URL reference

## Endpoints

| Purpose | URL |
|---|---|
| All newest jobs | `GET https://weworkremotely.com/remote-jobs.rss` |
| Category feed | `GET https://weworkremotely.com/categories/remote-<slug>-jobs.rss` (`all-other-remote-jobs.rss` for all-other) |
| Detail (HTML page with JSON-LD) | `GET https://weworkremotely.com/remote-jobs/<slug>` |
| HTML search (not used: empty shell for non-browser UAs) | `/remote-jobs/search?term=<q>` |

robots.txt (checked 2026-11-03): `Allow: /`; only account/admin paths are disallowed.

## RSS item fields

`<title>` (`Company: Role`), `<region>`, `<country>`, `<state>`, `<skills>`, `<category>`, `<type>`, `<description>` (entity-encoded HTML), `<pubDate>` (RFC 822), `<link>`/`<guid>` (job URL; id = slug after `/remote-jobs/`). The feed is split on `<item>` and each chunk parsed independently.
