import { describe, expect, it } from 'vitest'
import { parseChangelog } from './changelog'

describe('parseChangelog', () => {
  it('reads versions, dates and notes in order', () => {
    const md = '# Zoznam\n\nÚvod\n\n## 0.10.0 — 2026-12-20\n- Nové A\n- Nové B\n\n## 0.9.1 - 2026-12-12\n* Oprava\n\n## 0.9.0\n- Prvá\n'
    expect(parseChangelog(md)).toEqual([
      { version: '0.10.0', date: '2026-12-20', notes: ['Nové A', 'Nové B'] },
      { version: '0.9.1', date: '2026-12-12', notes: ['Oprava'] },
      { version: '0.9.0', date: '', notes: ['Prvá'] },
    ])
  })
  it('ignores text outside entries and handles empty input', () => {
    expect(parseChangelog('- orphan note\n')).toEqual([])
    expect(parseChangelog('')).toEqual([])
  })
})
