# Codex — job-search MCP rule

Mirror of `docs/job-search-mcp-rule.md` and Hermes `MCP_POLICY.md` §13.

For any job application, offer search, or scraping task, use the Scrapling, Upwork, and FreeHire MCPs in addition to the normal CLI/default search. Use read/search tools only. Do not send messages, submit proposals, apply, save jobs, or change profiles from those connectors.

Codex-specific notes:

- Use `codex exec --sandbox read-only` for search, research, and review. Do not let Codex write project files during a search.
- Use `codex exec --sandbox workspace-write` only when drafting CV/cover-letter `.tex` files or other explicit document outputs. Codex's default sandbox is read-only; writing requires this flag.
- `codex exec` is non-interactive and rejects approval requests. Supply all job facts in the prompt, or use the interactive `codex` TUI when clarification is needed.
- Codex must not edit `job_search_tracker.csv`, apply to jobs, message employers, submit proposals, or change profile data. `/apply` Step 6b remains the only recorder.
- `.agents/skills/job-application-assistant/SKILL.md` is the thin Codex/Antigravity pointer. It has `portal: false`, so `/scrape` skips it. The rule file here is outside `AGENTS.md`.
