# Jobicy Search - URL reference

## Endpoints

| Purpose | URL |
|---|---|
| Search | `GET https://jobicy.com/api/v2/remote-jobs?count=100&tag=<word>&geo=<slug>&industry=<slug>` |
| Detail (HTML page with JSON-LD) | `GET https://jobicy.com/jobs/<id>` (redirects/serves the slugged page) |
| Docs | https://jobi.cy/apidocs |

robots.txt (checked 2026-11-03): `/api/v2/remote-jobs` is allowed; disallowed are WordPress query strings (`?s=`, `?p=`, `?q=`, `api_access_key=` ...), none of which the CLI uses.

## Response (`jobs[]` fields used)

`id`, `url`, `jobSlug`, `jobTitle`, `companyName`, `jobIndustry[]`, `jobType[]`, `jobGeo` (comma list), `jobLevel`, `jobExcerpt`, `jobDescription` (HTML), `pubDate`, `salaryMin`/`salaryMax`/`salaryCurrency`/`salaryPeriod` (or `annualSalaryMin`/`annualSalaryMax`). Top level: `jobCount`, `nextCursor`, `hasMore`, `appliedFilters`.

## Detail

The job page embeds `<script type="application/ld+json">` with a schema.org `JobPosting`: `title`, `hiringOrganization.name`, `applicantLocationRequirements[].name`, `datePosted`, `employmentType`, `baseSalary.value.{minValue,maxValue,unitText}`, `description`.
