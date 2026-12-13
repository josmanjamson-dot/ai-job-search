---
framework_version: 1.0.0
---

# Agent Guidelines: AI Job Search

This workspace is structured to manage job search activities, scraper tools, CVs, cover letters, and interview preparation.

## Thin-Pointer Design (Single Source of Truth)

To prevent duplication and configuration drift across different AI agent frameworks (Claude Code, Google Antigravity, Codex, Cursor, Gemini CLI, etc.), this workspace uses a unified thin-pointer design. All agent runtimes should load the canonical specifications and candidate profiles from the files and directories below:

1. **Personal Candidate Profile:**
   - The candidate profile, contact details, education, and target preferences are defined in [CLAUDE.md](CLAUDE.md) and the individual profile methodology files under [.claude/skills/job-application-assistant/](.claude/skills/job-application-assistant/) (specifically `01-*.md` etc.).
2. **Canonical Workflow Specifications:**
   - The step-by-step instructions and triggers for tasks (setup, scrape, rank, apply, upskill, interview) are defined in the [.claude/](.claude/) directory (specifically under `.claude/skills/` and `.claude/commands/`).
   - Do not duplicate these rules or specifications. Treat `.claude/` files as the single source of truth.
3. **Portal Search Skills:**
   - Job-portal search skills live under [.agents/skills/](.agents/skills/) (SKILL.md per portal, with CLIs under [tools/portal-clis/](tools/portal-clis/)). Codex and Antigravity discover these automatically; the `/scrape` workflow in [.claude/skills/job-scraper/](.claude/skills/job-scraper/) orchestrates them.
4. **Job-search MCP rule:**
   - For any job application, offer search, or scraping task, use the **Scrapling**, **Upwork**, and **FreeHire** MCPs in addition to the normal CLI/default search (LinkedIn and any default method from `job-scraper`).
   - Use only read/search tools; no apply, message, proposal, save-job, or profile changes from those connectors.
   - Dedupe and tag each hit with source/tool. If a connector is not connected, record `skipped (not connected): <name>` and continue. See `.claude/skills/job-scraper/SKILL.md` Step 1 and the Hermes `MCP_POLICY.md` §13.
5. **Codex drafting engine:**
   - `/apply` defaults to Codex for CV/cover-letter drafting, with native fallback. Codex writes only the two draft paths; it must not record applications or change tracker/apply/message behavior.
   - `/apply` Step 6b remains the single recorder. See [README.md](README.md), [CLAUDE.md](CLAUDE.md), and [docs/codex-capabilities.md](docs/codex-capabilities.md).
