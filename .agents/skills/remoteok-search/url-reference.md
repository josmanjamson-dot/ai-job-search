# Remote OK Search - URL reference

## Endpoints

| Purpose | URL |
|---|---|
| Feed (search + detail) | `GET https://remoteok.com/api` |
| Job page (not used) | `https://remoteok.com/remote-jobs/<slug>-<id>` |

robots.txt (checked 2026-11-03): `User-agent: *` -> `Allow: /`, with `Content-Signal: search=yes,ai-train=no,use=reference`. Named AI crawlers (ClaudeBot, anthropic-ai, GPTBot, CCBot...) are `Disallow: /` - hence the personal-use warning in SKILL.md.

## Response

A JSON array. Element 0 is the legal notice (`last_updated`, `legal`) and is skipped. Each job: `id`, `slug`, `epoch`, `date` (ISO), `company`, `position`, `tags[]`, `description` (HTML), `location`, `apply_url`, `salary_min`, `salary_max`, `url`.
