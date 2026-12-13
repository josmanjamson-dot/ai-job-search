# Himalayas Search - URL reference

## Endpoints

| Purpose | URL |
|---|---|
| Search | `GET https://himalayas.app/jobs/api/search?q=<query>&page=<n>&country=<ISO2>` |
| Browse feed (not used) | `GET https://himalayas.app/jobs/api?limit=<n>&cursor=<nextCursor>` |
| Job page (blocked: HTTP 403 for non-browser UAs) | `https://himalayas.app/companies/<company>/jobs/<slug>` |

robots.txt (checked 2026-11-03): `Allow: /`; only pagination query strings on HTML pages (`/jobs?page=`) are disallowed. The `/jobs/api/*` JSON endpoints are allowed.

## Parameters (search)

| Param | Meaning |
|---|---|
| `q` | Keyword query (server-side, full-text) |
| `page` | 1-indexed, 20 results per page |
| `country` | ISO-2 code; keeps jobs whose `locationRestrictions` include that country |
| `worldwide=true` | Returns 0 results for most queries - not used |

## Response (`jobs[]` fields used)

`title`, `companyName`, `companySlug`, `employmentType`, `minSalary`, `maxSalary`, `currency`, `salaryPeriod`, `locationRestrictions[]` (country names; empty = worldwide), `categories[]`, `description` (HTML), `pubDate` (unix seconds), `expiryDate`, `applicationLink`, `guid` (job page URL; our id = `<company>/<slug>` taken from it). Top level: `totalCount`, `offset`, `limit`, `comments` (API change notes - read these when something breaks).
