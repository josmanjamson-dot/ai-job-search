import { describe, expect, test } from "bun:test"
import { parseJSON, runCLI } from "./helpers"

interface Out { meta: { count: number; page: number }; results: { id: string; title: string; url: string; company: string | null; location: string | null; date: string | null }[] }

describe("himalayas live smoke test", () => {
  test("search returns real results with id/title/url", async () => {
    const out = parseJSON<Out>(await runCLI(["search", "-q", "transaction coordinator", "--limit", "5"]))
    expect(out.meta.page).toBe(1)
    expect(out.results.length).toBeGreaterThan(0)
    for (const r of out.results) {
      expect(r.id).toBeTruthy()
      expect(r.title).toBeTruthy()
      expect(r.url).toMatch(/^https:\/\//)
      for (const k of ["company", "location", "date"]) expect(k in r).toBe(true)
    }
  })

  test("bogus flag exits 1 with a JSON error on stderr", async () => {
    const res = await runCLI(["search", "--bogus", "x"])
    expect(res.exitCode).toBe(1)
    expect(res.stdout).toBe("")
    expect(JSON.parse(res.stderr).code).toBe("UNKNOWN_FLAG")
  })

  test("detail without an id exits 1 with a JSON error", async () => {
    const res = await runCLI(["detail"])
    expect(res.exitCode).toBe(1)
    expect(JSON.parse(res.stderr).code).toBe("NO_ID")
  })

  test("bad --format is rejected", async () => {
    const res = await runCLI(["search", "--format", "xml", "-q", "x"])
    expect(res.exitCode).toBe(1)
    expect(JSON.parse(res.stderr).code).toBe("BAD_ARG")
  })
})
