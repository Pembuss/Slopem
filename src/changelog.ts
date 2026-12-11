export interface ChangeEntry { version: string; date: string; notes: string[] }

/** Parses CHANGELOG.md: "## 0.9.0 — 2026-12-11" followed by "- note" lines. Newest entry first, as written. */
export function parseChangelog(md: string): ChangeEntry[] {
  const out: ChangeEntry[] = []
  for (const line of md.split(/\r?\n/)) {
    const h = line.match(/^##\s+v?(\d+\.\d+\.\d+)\s*(?:[—–-]\s*(\d{4}-\d{2}-\d{2}))?\s*$/)
    if (h) { out.push({ version: h[1], date: h[2] ?? '', notes: [] }); continue }
    const n = line.match(/^\s*[-*]\s+(.*\S)\s*$/)
    if (n && out.length) out[out.length - 1].notes.push(n[1])
  }
  return out
}
