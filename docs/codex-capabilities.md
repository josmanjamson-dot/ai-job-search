# Codex capabilities in this repo

Codex CLI (`codex`) is an optional accelerator and the default drafting engine for `/apply`. The native Claude/Codex fallback is the built-in drafter; `/apply` says which engine ran.

## Environment

- Codex CLI 0.174.0, default model `gpt-6-luna`, provider OpenAI, default sandbox `read-only`.
- Drafting needs `--sandbox workspace-write`; read-only search/research stays read-only.
- `workspace-write` may not see MiKTeX on PATH. Codex writes `.tex`; the host runs `lualatex`/`xelatex` and PDF checks. This is a sandbox/PATH boundary, not a drafting failure.
- Codex bundled plugins include documents, PDF, spreadsheets, presentations, template-creator, computer-use, and browser.
- `.agents/skills` has a 200-entry traversal limit in some Codex versions; the thin portable skill keeps that tree small. The warning is non-fatal.

## `/apply` routing

Default engine: Codex. Native fallback: the built-in drafter.

1. Preflight `codex --version` and an authenticated `codex exec`.
2. Write a task file with the profile, posting, template rules, and exact output paths. Tell Codex to write only `cv/main_<company>_<role><CV_EXT>` and `cover_letters/cover_<company>_<role><COVER_EXT>`.
3. Run:
   ```bash
   codex exec --cd <repo> --skip-git-repo-check --sandbox workspace-write --ephemeral - < "${SCRATCHPAD}/codex-draft-task.md"
   ```
4. If exit 0 and both files exist, continue to review/compile/inspect. If unavailable/failed/writes elsewhere, discard and use the native drafter. Never claim Codex ran when it did not.
5. `/apply` Step 6b records the application. Codex must not edit `job_search_tracker.csv`, `/apply`, `/outcome`, or any message/apply action.

## Work Codex can accelerate

| Work | What Codex does | Guardrail |
|---|---|---|
| CV/cover-letter drafting | Drafts both LaTeX files from the canonical profile/posting/template rules | Only the two draft paths; no tracker/apply/message edits |
| LaTeX compile | Runs or drives `lualatex`/`xelatex`, fixes errors, iterates | Host-side compile preferred when sandbox lacks MiKTeX |
| PDF page-count/text-layer/ATS checks | `pypdf`/`pdftotext`, page count, text extraction, keyword coverage, reading order | Mechanical check is advisory; visual inspection still required |
| Visual PDF inspection | Reads rendered pages, spots orphaned headings, spills, font fallback, bad spacing | Changes go through the existing review/revision loop |
| Job-fit evaluation | Scores a posting against the canonical profile and returns a ranked shortlist | Read-only; does not draft or record |
| Interview-prep drafting | Builds STAR stories, question banks, and talking points from profile/posting | Uses only profile facts; gaps stay explicit |
| Dashboard refresh/rendering | Runs `tools/refresh_dashboard.py`, `build_dashboard.py`, `render_page.py`; fixes layout/render errors | Read-only tracker/report generation; no tracker edits |
| Scraper/portal CLI maintenance | Fixes parsers, flags, tests, and docs; runs fixture/read-only tests | Live portal requests restricted in CI; no auto-push |
| Repo/docs polish | Template checks, skill-loading/pointer cleanup, test runs, diffs | Requires review; no auto-push |

## Example commands

Draft (synthetic smoke first; never real candidate data in a smoke test):
```bash
codex exec --cd <repo> --skip-git-repo-check --sandbox workspace-write --ephemeral - < task.md
```

Compile and inspect a CV:
```bash
cd <repo>
lualatex cv/main_<company>_<role>.tex
pdftotext -layout cv/main_<company>_<role>.pdf - | sed -n '1,40p'
```

Page count and text layer:
```bash
python3 tools/verify_pdf.py cv/main_<company>_<role>.pdf --pages 2 --contains 'Your Name'
```

Dashboard:
```bash
python3 tools/refresh_dashboard.py --force
python3 tools/build_dashboard.py
python3 tools/render_page.py reports/application-dashboard.html
```

Portal CLI check (fixture/read-only):
```bash
python3 tools/install_portal_clis.py --dry-run
(cd tools/portal-clis/<portal> && bun run typecheck && bun test)
```

Security/skill checks:
```bash
python3 tools/security_guards.py
python3 tools/lint_skills.py
```

## Boundaries

- Codex is not the application recorder. `/apply` Step 6b writes `job_search_tracker.csv`; `/outcome` owns status transitions.
- Search and portal research use read-only sandbox and the required MCP/CLI stack; no proposals, messages, applications, saves, or profile changes.
- No auto-push. Tracker/apply/message behavior changes require explicit approval.
- Smoke tests use synthetic fixtures only and do not touch `job_search_tracker.csv` or files outside the smoke directory.