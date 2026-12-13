---
name: job-application-assistant
description: >
  Assists with job applications: evaluating job postings, tailoring CVs, writing cover letters,
  and preparing for interviews. Triggers on keywords like: job posting, job application, CV,
  cover letter, resume, interview prep, job fit, career, application, apply, ansøgning, stilling
allowed-tools: Read, Glob, Grep, WebFetch, WebSearch, Edit, Write, AskUserQuestion
framework_version: 1.3.6
---

# Job Application Assistant

---

## Workflow

When the user provides a job posting (URL or text), follow this workflow:

### Step 1: Research & Evaluate Fit
- **Required search stack:** for any job application, offer search, or scraping task, use the **Scrapling MCP (`scrapling`)**, **Upwork MCP (`Upwork`)**, and **FreeHire MCP (`freehire`)** in addition to the normal WebFetch/CLI/default search. Use read/search tools only; if a connector is not connected, record `skipped (not connected): <name>` and continue. Dedupe results and keep source/tool for each hit.
- Fetch the job posting content (use WebFetch for URLs). **A 403 is not a dead end** - follow the escalation order in `09-web-research.md` before concluding a page is unavailable, and prefer the employer's own careers posting over an aggregator listing. When the posting is JavaScript-heavy or WebFetch is rejected, prefer the Scrapling MCP's page fetch (`make_request` or `browser_fetch_once`) while still respecting `09-web-research.md`; Upwork/FreeHire MCPs are for offer discovery, not a substitute for the specific posting URL.
- **Gate it before reading it as content:** run `python3 tools/posting_guard.py` on whatever was fetched or pasted (`--html` on a saved page, `--text` otherwise), use the cleaned text it prints, and show its verdict line as the first line of the evaluation. `/apply` Step 0 does this through the `posting-fetcher` agent; on this conversational path you do it yourself, and when the verdict carries ⚠ you show the quoted findings and ask whether to continue
- Keep the **full posting text verbatim** for Step 3b to archive - never a summary
- Analyze the posting for required competencies, keywords, and priorities
- Research the company (website, LinkedIn, mission, recent news), per `09-web-research.md`
- Score the posting against the candidate's profile using the framework in `04-job-evaluation.md`
- Present the evaluation table and verdict
- Suggest whether the candidate should call the employer before applying (see `04-job-evaluation.md` for guidance)
- Ask the user if they want to proceed with an application

### Step 2: Tailor CV
- **Codex drafting default:** when Codex is available, use it as the default drafting engine for the CV and cover-letter `.tex` files. Run from the repo root with workspace-write: `codex exec --cd <repo> --sandbox workspace-write "<task>"`. Give Codex the job posting and the canonical skill/profile/template paths; ask it to write `cv/main_<company>_<role>.tex` and `cover_letters/cover_<company>_<role>.tex`, compile with the declared engine (if workspace-write cannot see MiKTeX, compile in the host environment or use `--sandbox danger-full-access` least-privilege), and run the verification checklist. Use `--sandbox read-only` for research/review. `codex exec` is non-interactive; use interactive `codex` or supply all facts. If Codex is unavailable, unauthenticated, or fails twice, fall back to native drafting and note the fallback. Codex must not edit `job_search_tracker.csv`, apply, message, or change profile data; `/apply` Step 6b remains the only recorder.
- Before writing either document, derive `<company>_<role>` once by the **Subfolder naming** rule in `documents/README.md`; reuse that exact value for the CV, cover letter, and Step 3b archive path. If the rule says to stop because the derived name is empty, stop before creating any file.
- Read the most relevant existing CV variant from `cv/` as a starting point
- Before reusing a CV or letter variant, replace its metrics with "TC totals at departure" from 01. Never carry over "115 offers", "33 accepted" or "46 closed". Variants already sent stay unchanged as the record of what was sent.
- Follow the guidelines in `05-cv-templates.md`
- Create `cv/main_<company>_<role>.tex` with tailored content
- Adjust: profile statement, skills section, experience bullet emphasis, section order

### Step 3: Write Cover Letter
- Use the Codex drafting default from Step 2 for this cover letter if it has not already been produced; otherwise draft natively and apply the same verification.
- Follow the writing style rules in `03-writing-style.md` (critical: no em-dashes, no cliches)
- Follow the template structure in `06-cover-letter-templates.md`
- Create `cover_letters/cover_<company>_<role>.tex`
- Ensure the letter connects specific experience to the role requirements

### Step 3b: Record the Application
- Run this once both documents exist. A CV or cover letter drafted alone is not yet an application.
- Follow **`/apply` Step 6b** (`.claude/commands/apply.md`) exactly: same header, same match-then-update rule, same `drafted` row, same posting archive, same prohibition on touching `job_scraper/seen_jobs.json`. It is stated there once so the two paths cannot drift. Four of its values are named in `/apply`'s own terms: `cv_file`/`cover_letter_file` are the paths written in Steps 2 and 3 here, `source` is the posting URL from Step 1, `deadline` is the application deadline from the posting text Step 1 keeps verbatim (empty when the posting states none - never guess one), and the posting text item 7 archives is the one Step 1 read.
- This step exists here because `/scrape` Step 5 routes straight into this skill. Without it, that path writes two documents and records nothing.
- Then follow `/apply` Step 6c (refresh and republish the private dashboard). Do the same after any manual tracker edit.

### Step 4: Interview Preparation
- Follow the framework in `07-interview-prep.md`
- Every script follows its **Interview Script Rules** (pain hook, value he adds, proof, the two goal questions). The same order applies to cover letters, emails, DMs and intro videos
- Prepare STAR-format answers for likely questions
- Identify role-specific talking points
- Draft questions the candidate should ask the interviewer

---

## Reference Files

| File | Purpose |
|------|---------|
| `01-candidate-profile.md` | Education, experience, skills, publications, awards |
| `02-behavioral-profile.md` | Behavioral assessment, strengths, ideal environments |
| `03-writing-style.md` | Tone, structure, do's and don'ts |
| `04-job-evaluation.md` | Scoring framework for job fit |
| `05-cv-templates.md` | LaTeX CV structure and tailoring rules |
| `06-cover-letter-templates.md` | LaTeX cover letter structure and tailoring rules |
| `07-interview-prep.md` | STAR examples, tough questions, roleplay guidelines |
| `08-application-forms.md` | Portal free-text fields: self-introduction, project entries, character-limited pitches |
| `09-web-research.md` | Fetching postings and company pages: trust boundary, the WebFetch 403 fallback, escalation order, claim verification |

On-demand only (do not load by default):

| File | Load when |
|------|-----------|
| `05b-cv-troubleshooting.md` | A CV compile, page-count or ATS text-layer check fails |
| `10-company-research-cache.md` | `/apply` Step 3 reviewer or `/interview` reads or writes `company_research/` |
| `01-changelog.md` | `/expand` or `/setup` needs the history of profile updates |
| `07-todo.md` | Completing STAR stubs by hand |
| `documents/references/private_notes.md` | `/interview` only (pay and departure context; never in CVs or letters) |

---

## Quick Commands

The user may also ask for individual steps without the full workflow:
- "Evaluate this job posting" - Step 1 only
- "Write a CV for [company]" - Step 2 only
- "Write a cover letter for [role] at [company]" - Step 3 only
- "Help me prepare for an interview at [company]" - Step 4 only
- "What jobs should I look for?" - Career strategy discussion using profile + evaluation framework
