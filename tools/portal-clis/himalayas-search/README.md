# himalayas-search CLI

Zero-runtime-dependency Bun CLI used by the `himalayas-search` skill. See `../../.agents/skills/himalayas-search/SKILL.md` for usage and `../url-reference.md` for the endpoints it reads.

```bash
bun install          # dev types only (typescript, @types/bun)
bun run typecheck
bun run test         # live smoke tests - they hit the portal, keep runs infrequent
bun run src/cli.ts search -q "transaction coordinator" -l CL --format table
```

Layout: `src/cli.ts` (flags, validation, dispatch), `src/helpers.ts` (fetch with backoff, HTML/JSON-LD parsing, filters, output), `src/commands/search.ts`, `src/commands/detail.ts`, `tests/`.
