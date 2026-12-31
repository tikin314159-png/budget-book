import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Kpi, KpiLog, MediumGoal, SmallGoal } from '../src/features/goals/kpi/kpi'
import { mockGas, resetApp, stored } from './helpers'

const at = '2026-12-10T03:00:00.000Z'
const base = { createdAt: at, updatedAt: at, type: 'count', current: 2, target: 5, unit: '回', tag: 'exploit' } as const

/** 改修前の形式の月間KPI */
const oldMonthly = { ...base, id: 'm1', title: '作品公開', period: 'month', periodStart: '2026-12-01' }
const small: SmallGoal = { ...base, id: 'w1', title: '運動', period: 'week', periodStart: '2026-12-28' }
const medium = (patch: Partial<MediumGoal> = {}): MediumGoal => ({
  ...base, id: 'm1', title: '作品公開', period: 'month', startDate: '2026-12-01', dueDate: '2026-12-31',
  note: '', status: 'active', endDate: null, endReason: '', ...patch,
})
const task = (patch: Record<string, unknown> = {}) => ({
  ...base, id: 't1', title: '制作', type: 'check', current: 0, target: 1, unit: '', routine: false,
  kpiIds: { week: 'w1', month: 'm1' }, ...patch,
})
const daily = { date: '2026-12-30', tasks: [task()] }

async function open(data: Record<string, unknown> = {}) {
  resetApp(data)
  mockGas()
  window.location.hash = 'goals'
  const { App } = await import('../src/App')
  await act(async () => {
    render(<App />)
  })
}

const click = (name: string | RegExp, role = 'button') =>
  act(async () => {
    fireEvent.click(screen.getByRole(role, { name }))
  })
const type = (label: string | RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
const field = (label: string | RegExp) => screen.getByLabelText<HTMLInputElement>(label).value
const kpis = () => stored<Kpi[]>('kpis')
const openMedium = () => click(/^ミディアムゴール/)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-30T12:00:00+09:00') })
})
afterEach(cleanup)

describe('月間KPIからの移行', () => {
  it('その月の1日から末日までの、進行中のミディアムゴールになる', async () => {
    const { isKpis, upgradeKpis } = await import('../src/features/goals/kpi/kpi')
    const { periodStart: _, ...withoutPeriod } = oldMonthly
    const upgraded = upgradeKpis([oldMonthly, withoutPeriod, small])
    expect(upgraded).toEqual([medium(), medium(), small])
    expect(isKpis(upgraded)).toBe(true)
    // もう一度通しても変わらない
    expect(upgradeKpis(upgraded)).toEqual(upgraded)
    expect(upgradeKpis([{ ...oldMonthly, periodStart: '2028-02-01' }])).toMatchObject([{ dueDate: '2028-02-29' }])
  })

  it('壊れたデータでも例外を出さず、不正と判定する', async () => {
    const { isKpis, upgradeKpis } = await import('../src/features/goals/kpi/kpi')
    for (const value of [null, {}, [null], [1], [{ period: 'month' }], [{ ...oldMonthly, periodStart: 'x' }], [medium({ status: 'achieved' })], [{ ...medium(), status: '?' }]]) {
      expect(isKpis(upgradeKpis(value))).toBe(false)
    }
  })

  it('改修前のデータで開け、タスクの紐づけもそのまま働く', async () => {
    await open({ kpis: [oldMonthly, small], dailyTasks: daily })
    expect(screen.getByRole('button', { name: /^ミディアムゴール.*作品公開.*あと1日・2 \/ 5回/ })).toBeTruthy()
    await click('制作', 'checkbox')
    expect(kpis()).toEqual([
      expect.objectContaining({ id: 'm1', current: 3, status: 'active', dueDate: '2026-12-31' }),
      expect.objectContaining({ id: 'w1', current: 3 }),
    ])
  })

  it('月が替わっても0に戻らず、週だけが切り替わる', async () => {
    vi.setSystemTime(new Date('2027-01-04T12:00:00+09:00'))
    await open({ kpis: [oldMonthly, small] })
    expect(kpis()).toMatchObject([{ id: 'm1', current: 2 }, { id: 'w1', current: 0, periodStart: '2027-01-04' }])
    expect(stored<KpiLog[]>('kpiLogs')).toMatchObject([{ period: 'week', kpis: [{ id: 'w1', current: 2 }] }])
    expect(screen.getByRole('button', { name: /期限切れ/ })).toBeTruthy()
  })

  it('改修前のバックアップを復元でき、以前の月ごとの履歴も見られる', async () => {
    const log = { id: 'month-2026-11-01', createdAt: at, updatedAt: at, period: 'month', periodStart: '2026-11-01', kpis: [{ ...base, id: 'm1', title: '11月の分' }] }
    resetApp()
    const { createBackup, parseBackup, restoreBackup } = await import('../src/features/backup/backup')
    const result = parseBackup(JSON.stringify({ app: 'portal-app', version: 1, exportedAt: at, data: { kpis: [oldMonthly], kpiLogs: [log] } }))
    if (!result.ok) throw new Error(result.error)
    expect(restoreBackup(result.backup)).toBe(true)
    // 復元した直後に、もう一度書き出しても復元できる
    expect(parseBackup(JSON.stringify(createBackup()))).toMatchObject({ ok: true })

    await open({ kpis: stored('kpis'), kpiLogs: stored('kpiLogs') })
    await openMedium()
    expect(screen.getByRole('button', { name: '編集：作品公開' })).toBeTruthy()
    await click(/^アーカイブ/)
    await click('以前の月間KPIの履歴')
    expect(screen.getByText('11月の分')).toBeTruthy()
  })
})

describe('ミディアムゴール', () => {
  it('開始日と期限を自由に決めて追加できる', async () => {
    await open()
    await openMedium()
    await click('追加')
    type('タイトル', '展示の準備')
    expect(field('開始日')).toBe('2026-12-30')
    type('開始日', '2027-01-15')
    type('目標期限（任意）', '2027-01-10')
    await click('追加する')
    expect(kpis()).toBeNull()
    type('目標期限（任意）', '2027-03-20')
    await click('追加する')
    expect(kpis()).toMatchObject([
      { title: '展示の準備', startDate: '2027-01-15', dueDate: '2027-03-20', status: 'active', endDate: null },
    ])
  })

  it('保留にすると一覧に残り、再開できる', async () => {
    await open({ kpis: [medium()] })
    await openMedium()
    await click('保留にする：作品公開')
    expect(kpis()).toMatchObject([{ status: 'onHold', endDate: null }])
    expect(screen.getByRole('button', { name: /保留中 1件/ })).toBeTruthy()
    await click('再開する：作品公開')
    expect(kpis()).toMatchObject([{ status: 'active' }])
  })

  it('理由と終了日を残して中止し、内容を引き継いで作り直せる', async () => {
    await open({ kpis: [medium({ note: '展示用' })] })
    await openMedium()
    await click('終了・仕切り直す：作品公開')
    // 中止・軌道修正には理由が要る
    await click('アーカイブへ移す')
    expect(kpis()).toMatchObject([{ status: 'active' }])
    type('理由・メモ', '繁忙期のため')
    for (const invalid of ['2026-11-30', '2026-12-31', '']) {
      type('終了日', invalid)
      await click('アーカイブへ移す')
      expect(kpis()).toMatchObject([{ status: 'active' }])
    }
    type('終了日', '2026-12-28')
    await click('アーカイブへ移す')
    expect(kpis()).toMatchObject([{ status: 'stopped', endDate: '2026-12-28', endReason: '繁忙期のため', current: 2 }])

    await click('アーカイブ（1）')
    const archive = within(screen.getByTestId('medium-archive'))
    expect(archive.getByText(/2026年12月1日〜12月28日/)).toBeTruthy()
    expect(archive.getByText('繁忙期のため')).toBeTruthy()

    await click('引き継いで新しく作る')
    expect([field('タイトル'), field('開始日'), field('目標期限（任意）')]).toEqual(['作品公開', '2026-12-30', ''])
    await click('追加する')
    expect(kpis()).toMatchObject([
      { id: 'm1', status: 'stopped' },
      { title: '作品公開', status: 'active', current: 0, target: 5, note: '展示用\n前回の振り返り：繁忙期のため' },
    ])
    expect(screen.getByRole('button', { name: '進行中・保留（1）' }).getAttribute('aria-pressed')).toBe('true')
  })

  it('達成は理由なしでも終了でき、進行中に戻せる', async () => {
    await open({ kpis: [medium({ current: 5 })] })
    await openMedium()
    await click('終了・仕切り直す：作品公開')
    await click('アーカイブへ移す')
    expect(kpis()).toMatchObject([{ status: 'achieved', endDate: '2026-12-30', endReason: '' }])
    await click('アーカイブ（1）')
    expect(screen.queryByRole('button', { name: '引き継いで新しく作る' })).toBeNull()
    await click('進行中に戻す')
    expect(kpis()).toMatchObject([{ status: 'active', endDate: null }])
  })

  it('始まる前の目標も中止できる', async () => {
    const { canEndOn } = await import('../src/features/goals/medium/mediumGoalRules')
    const goal = medium({ startDate: '2027-02-01', dueDate: null })
    expect(canEndOn(goal, '2026-12-30', '2026-12-30')).toBe(true)
    expect(canEndOn(goal, '2026-12-31', '2026-12-30')).toBe(false)
  })

  it('終了後は、紐づけたタスクを進めても結果が変わらない', async () => {
    const ended = medium({ status: 'stopped', endDate: '2026-12-29', endReason: '方針変更' })
    await open({ kpis: [ended, small], dailyTasks: daily })
    await click('制作', 'checkbox')
    expect(kpis()).toEqual([ended, expect.objectContaining({ id: 'w1', current: 3 })])
    await click('編集：制作')
    expect(within(screen.getByLabelText('紐づけるミディアムゴール（任意）')).queryByText('作品公開')).toBeNull()
  })
})

it('スモールゴール：週の目標として追加・編集できる', async () => {
  await open()
  await click(/^スモールゴール/)
  await click('追加')
  type('タイトル', '3回運動')
  await click('追加する')
  expect(kpis()).toMatchObject([{ title: '3回運動', period: 'week', periodStart: '2026-12-28' }])
  await click('編集：3回運動')
  type('タイトル', '4回運動')
  await click('保存する')
  expect(kpis()).toMatchObject([{ title: '4回運動', period: 'week' }])
})

it('月次レポートに、その月に終了したミディアムゴールだけを添える', async () => {
  const report = { id: 'r1', createdAt: at, updatedAt: at, month: '2026-11', body: '総評', source: 'manual', readAt: at }
  await open({
    monthlyReports: [report],
    kpis: [
      medium({ id: 'a', title: '11月に達成', status: 'achieved', endDate: '2026-11-20' }),
      medium({ id: 'b', title: '12月に中止', status: 'stopped', endDate: '2026-12-01', endReason: '方針変更' }),
      medium({ id: 'c', title: '進行中のもの' }),
    ],
  })
  await click('月次レポート')
  await click(/2026年11月/)
  expect(screen.getByText('この月に終了したミディアムゴール（1件）')).toBeTruthy()
  expect(screen.getByText('11月に達成')).toBeTruthy()
  expect(screen.queryByText('12月に中止')).toBeNull()
})
