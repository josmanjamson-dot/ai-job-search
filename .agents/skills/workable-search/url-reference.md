# Workable Agency Boards Search - URL reference

## Endpoints

| Purpose | URL |
|---|---|
| Account board (search) | `GET https://apply.workable.com/api/v1/widget/accounts/<account>` |
| Job detail | `GET https://apply.workable.com/api/v2/accounts/<account>/jobs/<shortcode>` |
| Public job page | `https://apply.workable.com/<account>/j/<shortcode>/` |

robots.txt of apply.workable.com (checked 2026-11-03): `User-agent: *` / `Disallow:` (empty - everything allowed), `Content-Signal: search=yes, ai-input=yes, ai-train=no`.

## Widget response

Top level `name`, `description`, `jobs[]`: `title`, `shortcode`, `employment_type`, `telecommuting`, `department`, `url`, `shortlink`, `application_url`, `published_on`, `created_at`, `country`, `city`, `state`.

## Detail response (v2)

`id`, `shortcode`, `title`, `remote`, `workplace`, `location{city,country,countryCode,region}`, `locations[]`, `published` (ISO), `department[]`, `type`, `description`, `requirements`, `benefits` (all HTML).
