import { describe, expect, it } from 'vitest'
import { finance, GAS_TOKEN, GAS_URL, resetApp, stored, transaction } from './helpers'

const at = '2026-12-29T00:00:00.000Z'
const memo = { id: 'm1', createdAt: at, updatedAt: at, tag: 'idea', text: '元のメモ', dueDate: null, done: false }
const goal = { app: 'portal-app', version: 1, exportedAt: at }

async function open(data: Record<string, unknown> = {}) {
  resetApp(data, true)
  return import('../src/features/backup/backup')
}

describe('バックアップ', () => {
  it('家計簿を含み、GASのURLと合言葉は含まない', async () => {
    const saved = finance({ transactions: [transaction()], baseBalance: 1000 })
    const { createBackup, parseBackup, restoreBackup } = await open({ finance: saved })
    const text = JSON.stringify(createBackup())
    expect(text).not.toContain(GAS_TOKEN)
    expect(text).not.toContain(GAS_URL)

    const result = parseBackup(text)
    if (!result.ok) throw new Error(result.error)
    localStorage.removeItem('portal:finance')
    expect(restoreBackup(result.backup)).toBe(true)
    expect(stored('finance')).toEqual(saved)
  })

  it('フェーズ2・3形式を復元でき、含まれない家計簿とGAS設定は今のまま残る', async () => {
    const phase2 = { ...goal, data: { memos: [memo], seenReminders: { date: null, memos: {} }, talkQueue: [], outfit: 'pajama' } }
    const phase3 = { ...goal, data: { ...phase2.data, goals: [], kpis: [], kpiLogs: [], dailyLogs: [], reports: [] } }
    for (const backup of [phase2, phase3]) {
      const saved = finance({ baseBalance: 777 })
      const { parseBackup, restoreBackup } = await open({ finance: saved })
      const result = parseBackup(JSON.stringify(backup))
      if (!result.ok) throw new Error(result.error)
      expect(restoreBackup(result.backup)).toBe(true)
      expect(stored('memos')).toEqual([memo])
      expect(stored('finance')).toEqual(saved)
      expect(stored('gasSettings')).toEqual({ url: GAS_URL, token: GAS_TOKEN })
    }
  })

  it('壊れた家計簿データは復元しない', async () => {
    const { parseBackup } = await open()
    const broken = { ...goal, data: { memos: [memo], finance: { transactions: [{ id: 1 }] } } }
    expect(parseBackup(JSON.stringify(broken))).toMatchObject({ ok: false })
  })
})

it('GASのURLは script.google.com の公開URLだけを受け付ける', async () => {
  const { normalizeGasUrl } = await import('../src/lib/gas/gasSettings')
  expect(normalizeGasUrl(` ${GAS_URL}?x=1 `)).toBe(GAS_URL)
  for (const url of ['http://script.google.com/macros/s/A/exec', 'https://evil.example/exec', 'https://script.google.com/macros/s/A/dev', 'abc']) {
    expect(normalizeGasUrl(url)).toBeNull()
  }
})
