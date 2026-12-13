---
name: job-application-assistant
description: >
  Tailor CVs, write cover letters, evaluate job fit, and prepare interview answers
  for the AI Job Search workspace. Thin portable skill for Codex/Antigravity; read
  the canonical .claude specs instead of copying them. Not a job-portal CLI.
kind: application
portal: false
version: 1.0.0
---

# Job Application Assistant — Codex/Antigravity thin pointer

This is a thin pointer. Do not copy the canonical specs into this file.

Read and follow:

1. `AGENTS.md` — repository conventions and the job-search MCP rule.
2. `.claude/skills/job-application-assistant/SKILL.md` — canonical workflow.
3. `.claude/skills/job-application-assistant/01-candidate-profile.md` — candidate facts.
4. The relevant template/evaluation files: `03-writing-style.md`, `04-job-evaluation.md`, `05-cv-templates.md`, `06-cover-letter-templates.md`, `07-interview-prep.md`, `08-application-forms.md`, and `09-web-research.md`.
5. `.claude/commands/apply.md` when recording an application.

## Search rule (all runtimes)

For any job application, offer search, or scraping task, use the Scrapling MCP, Upwork MCP, and FreeHire MCP in addition to the normal CLI/default search. Use read/search tools only; do not apply, message, propose, save jobs, or change profiles. Dedupe and tag each hit with source/tool. If a connector is not connected, record `skipped (not connected): <name>` and continue.

## Codex drafting default

When Codex is available, use it as the default drafting engine for CV/cover-letter `.tex` files:

- Run from the repository root with workspace-write: `codex exec --cd <repo> --sandbox workspace-write "<task>"`.
- Give Codex the job posting and the canonical skill/profile/template paths. Ask it to write the two `.tex` files, compile with the declared engine (if workspace-write cannot see MiKTeX, compile in the host environment or use `--sandbox danger-full-access` least-privilege), and run the verification checklist.
- Use `--sandbox read-only` for research and review. `codex exec` is non-interactive; use interactive `codex` or supply all facts.
- If Codex is unavailable, unauthenticated, or fails twice, fall back to native drafting and note the fallback.
- Codex must not edit `job_search_tracker.csv`, apply, message, or change profile data. `/apply` Step 6b remains the only recorder.
- Verification is mandatory: factual accuracy, targeting, consistency, LaTeX syntax, page counts, ATS text layer, and visual PDF inspection.
