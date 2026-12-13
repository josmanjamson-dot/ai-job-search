# Job-search MCP rule — shared runtime reference

This is the canonical rule for Codex, Antigravity, Hermes, and any other agent runtime. It mirrors Hermes `MCP_POLICY.md` §13.

For **any job application, offer search, or scraping task**, use all of the following **in addition to** the normal CLI/default search:

- **Scrapling MCP (`scrapling`)** — page fetching and JavaScript rendering.
- **Upwork MCP (`Upwork`)** — Upwork marketplace search/reading (read-only).
- **FreeHire MCP (`freehire`)** — FreeHire search/reading (read-only).
- **Normal CLI/default search** — LinkedIn and any default method from `search-queries.md`.

Use only enabled read/search tools. Do not send messages, submit proposals, apply, save jobs, or change profiles from these connectors. Combine results, dedupe them, and tag each hit with its source/tool. If a connector is not connected, record `skipped (not connected): <name>` and continue; do not silently substitute another source.

This is a general rule for `/scrape`, `/rank`, `/apply` search steps, and any offer search. It is not a replacement for the normal CLI/default search.
