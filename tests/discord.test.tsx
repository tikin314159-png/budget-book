import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GAS_TOKEN, mockGas, resetApp, stored } from './helpers'

let gas: ReturnType<typeof mockGas>

async function open(tab: string, data: Record<string, unknown> = {}, configured = true) {
  resetApp(data, configured)
  gas = mockGas()
  window.location.hash = tab
  const { App } = await import('../src/App')
  await act(async () => {
    render(<App />)
  })
}

const click = (name: string | RegExp, role = 'button') =>
  act(async () => {
    fireEvent.click(screen.getByRole(role, { name }))
  })
const notices = () => gas.requests.filter(({ body }) => body?.action === 'notifyDiscord')

const at = '2026-12-30T03:00:00.000Z'
const task = (id: string, patch: Record<string, unknown> = {}) => ({
  id, createdAt: at, updatedAt: at, title: id, type: 'check', current: 1, target: 1, unit: '',
  tag: 'none', routine: false, kpiIds: { week: null, month: null }, ...patch,
})
const daily = {
  dailyTasks: {
    date: '2026-12-30',
    tasks: [
      task('読書', { tag: 'explore', type: 'count', current: 3, target: 3, unit: '回' }),
      task('提案書', { tag: 'exploit' }),
      task('掃除', { current: 0, routine: true }),
    ],
  },
}
const report = { id: 'r1', createdAt: at, updatedAt: at, month: '2026-11', body: '良い月でした', source: 'manual', readAt: at }

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-30T12:00:00+09:00') })
})
afterEach(cleanup)

describe('記録の確定', () => {
  it('履歴を保存し、仕様どおりの形式でDiscordへ送る', async () => {
    await open('goals', daily)
    await click('記録を送信（確定）')
    await screen.findByText('履歴を保存し、Discordへ送信しました')
    expect(notices()).toHaveLength(1)
    const [{ method, url, contentType, body }] = notices()
    expect([method, url.search, contentType]).toEqual(['POST', '', 'text/plain;charset=utf-8'])
    expect(body).toEqual({
      token: GAS_TOKEN,
      action: 'notifyDiscord',
      channel: 'task',
      content: [
        '🌸 **12月30日（水）の記録**',
        '達成率 66%（全3件）',
        '',
        '✅ **完了 2件**（活用 1件・探索 1件）',
        '・読書（3 / 3回）［探索］',
        '・提案書［活用］',
        '',
        '⏳ **未完了 1件**',
      ].join('\n'),
    })
    expect(stored('dailyLogs')).toMatchObject([{ date: '2026-12-30', tasks: [{ id: '読書' }, { id: '提案書' }, { id: '掃除' }] }])
  })

  it('送信に失敗しても、履歴は保存する', async () => {
    await open('goals', daily)
    gas.discordFails = true
    await click('記録を送信（確定）')
    await screen.findByText('履歴を保存しました（Discord送信失敗）')
    expect(stored('dailyLogs')).toHaveLength(1)
  })

  it.each([
    ['GAS未設定', {}, false],
    ['自動送信オフ', { discordAutoSend: false }, true],
    ['合言葉なし', { gasSettings: { url: 'https://script.google.com/macros/s/TEST/exec', token: '' } }, false],
  ])('%sなら、保存だけを行う', async (_, data, configured) => {
    await open('goals', { ...daily, ...data }, configured)
    await click('記録を送信（確定）')
    expect(screen.getByText(/^履歴を保存しました。/)).toBeTruthy()
    expect(stored('dailyLogs')).toHaveLength(1)
    expect(notices()).toHaveLength(0)
  })
})

describe('月次レポート', () => {
  it('詳細画面から送れて、失敗したら理由を表示する', async () => {
    await open('goals', { monthlyReports: [report] })
    await click('月次レポート')
    await click(/2026年11月/)
    await click('Discordへ送る')
    await screen.findByText('2026年11月のレポートをDiscordへ送信しました')
    expect(notices()[0].body).toMatchObject({ channel: 'report', content: '📜 **2026年11月 月次総評レポート**\n\n良い月でした' })
    gas.discordFails = true
    await click('Discordへ送る')
    expect((await screen.findByRole('alert')).textContent).toContain('送信できませんでした')
  })

  it.each([true, false])('新規保存：送信の選択が %s', async (send) => {
    await open('goals')
    await click('月次レポート')
    await click('貼り付けて追加')
    fireEvent.change(screen.getByLabelText('レポート本文'), { target: { value: '総評' } })
    if (!send) await click('保存したらDiscordへも送る', 'checkbox')
    await click('保存する')
    await screen.findByText(send ? '2026年11月のレポートを保存し、Discordへ送信しました' : '2026年11月のレポートを保存しました')
    expect(stored('monthlyReports')).toMatchObject([{ month: '2026-11', body: '総評' }])
    expect(notices()).toHaveLength(send ? 1 : 0)
  })
})

it('歯車設定：通知テストと、自動送信の切替ができる', async () => {
  await open('home')
  await click('データ管理（バックアップ・復元）')
  await click('Discord通知テスト')
  await screen.findByText(/テスト文を送信しました/)
  expect(notices()[0].body).toMatchObject({ channel: 'task' })
  const toggle = screen.getByRole('switch', { name: '記録の確定時にDiscordへ自動送信' })
  expect(toggle.getAttribute('aria-checked')).toBe('true')
  await click('記録の確定時にDiscordへ自動送信', 'switch')
  expect(toggle.getAttribute('aria-checked')).toBe('false')
  expect(stored('discordAutoSend')).toBe(false)
})

it('長い本文は、文字を失わず上限以内に分ける', async () => {
  const { splitContent } = await import('../src/lib/gas/discord')
  expect(splitContent('短い文')).toEqual(['短い文'])
  expect(splitContent('あいう\nえおか\nきく', 7)).toEqual(['あいう\nえおか', 'きく'])
  const emoji = '🌸'.repeat(2000)
  const parts = splitContent(emoji)
  expect(parts.every((part) => part.length <= 1900 && !/^[\uDC00-\uDFFF]|[\uD800-\uDBFF]$/.test(part))).toBe(true)
  expect(parts.join('')).toBe(emoji)
})
