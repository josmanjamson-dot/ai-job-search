# Antigravity — job-search MCP rule

Mirror of `docs/job-search-mcp-rule.md` and Hermes `MCP_POLICY.md` §13.

For any job application, offer search, or scraping task, use the Scrapling, Upwork, and FreeHire MCPs in addition to the normal CLI/default search. Use read/search tools only. Do not send messages, submit proposals, apply, save jobs, or change profiles from those connectors.

Antigravity-specific notes:

- Use read-only/search tools for research and source discovery. Do not let Antigravity write project files during a search.
- Use workspace/write access only when drafting CV/cover-letter `.tex` files or other explicit document outputs.
- `.agents/skills/job-application-assistant/SKILL.md` is the thin portable pointer. It has `portal: false`, so `/scrape` skips it. The rule file here is outside `AGENTS.md`.
