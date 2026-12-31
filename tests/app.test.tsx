import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Finance } from '../src/features/budget/data/finance'
import type { Memo } from '../src/features/memo/data/memo'
import { finance, fixedCost, GAS_TOKEN, GAS_URL, mockGas, resetApp, stored, transaction } from './helpers'

let gas: ReturnType<typeof mockGas>

async function open(tab: string, data: Record<string, unknown> = {}, configured = false) {
  resetApp(data, configured)
  gas = mockGas()
  window.location.hash = tab
  const { App } = await import('../src/App')
  await act(async () => {
    render(<App />)
  })
}

const click = (name: string | RegExp, role = 'button', scope: Pick<typeof screen, 'getByRole'> = screen) =>
  act(async () => {
    fireEvent.click(scope.getByRole(role, { name }))
  })
const type = (label: string | RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-30T12:00:00+09:00') })
})
afterEach(cleanup)

const at = '2026-12-29T00:00:00.000Z'
const reminder = { id: 'm1', createdAt: at, updatedAt: at, tag: 'reminder', text: '書類', dueDate: '2026-12-30', done: false }

describe('既存機能の回帰', () => {
  it('ホーム：5タブ・挨拶・タップの反応・衣装切替が動く', async () => {
    await open('home')
    expect(within(screen.getByRole('navigation', { name: 'メインメニュー' })).getAllByRole('button')).toHaveLength(5)
    expect(screen.getByText(/こんにちは/)).toBeTruthy()
    await click('桜色の魔女に話しかける')
    expect(screen.getByText(/何か用です？|くすぐったいです|会いに来てくれた|ゆっくりしていって/)).toBeTruthy()
    const before = screen.getByRole('img', { name: '桜色の魔女' }).getAttribute('src')
    await click(/衣装/)
    expect(screen.getByRole('img', { name: '桜色の魔女' }).getAttribute('src')).not.toBe(before)
  })

  it('深夜はキャラクターを表示しない', async () => {
    vi.setSystemTime(new Date('2026-12-30T03:00:00+09:00'))
    await open('home', { memos: [reminder] })
    expect(screen.queryByRole('img', { name: '桜色の魔女' })).toBeNull()
    expect(screen.queryByRole('button', { name: '未読の話を聞く' })).toBeNull()
  })

  it('メモ：追加・完了・削除できる', async () => {
    await open('memo')
    await click('アイデア')
    type('内容', '新しい案')
    await click('追加する')
    expect(stored<Memo[]>('memos')).toMatchObject([{ tag: 'idea', text: '新しい案' }])
    await click('編集：新しい案')
    await click('削除')
    await click('削除する')
    expect(stored('memos')).toEqual([])
  })

  it('目標達成：今年の目標を保存できる', async () => {
    await open('goals')
    await click(/今年の目標/)
    const dialog = document.querySelector('dialog')!
    fireEvent.change(dialog.querySelector('textarea, input')!, { target: { value: '魔法の習得' } })
    await click('保存する')
    expect(screen.getByRole('button', { name: /魔法の習得/ })).toBeTruthy()
  })
})

describe('歯車設定', () => {
  it('合言葉を隠して保存し、接続テストができる', async () => {
    await open('home')
    await click('データ管理（バックアップ・復元）')
    expect(screen.getByText('JSONファイルに保存')).toBeTruthy()
    const token = screen.getByLabelText<HTMLInputElement>('合言葉（APIトークン）')
    expect(token.type).toBe('password')
    await click('合言葉を表示')
    expect(token.type).toBe('text')

    type('GAS ウェブアプリURL', 'https://example.com/exec')
    await click('接続テスト')
    expect(screen.getByRole('alert').textContent).toContain('URLの形')
    expect(gas.requests).toHaveLength(0)

    type('GAS ウェブアプリURL', GAS_URL)
    type('合言葉（APIトークン）', '違う')
    await click('接続テスト')
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('unauthorized'))
    type('合言葉（APIトークン）', GAS_TOKEN)
    await click('接続テスト')
    await screen.findByText('接続できました。設定も保存しました。')
    expect(gas.requests.some(({ url }) => url.search === `?action=ping&token=${GAS_TOKEN}`)).toBe(true)
    expect(stored('gasSettings')).toEqual({ url: GAS_URL, token: GAS_TOKEN })
  })
})

describe('家計簿タブ', () => {
  it('GAS未設定でも、残高設定・記帳・仕分け・削除ができる', async () => {
    await open('budget')
    await click(/基準残高/)
    type('SMTBネット銀行の残高（円）', '10,000')
    await click('保存する')
    expect(screen.getByTestId('available-balance').textContent).toBe('¥10,000')

    type('決済手段', 'JCB')
    type('金額（円）', '1200')
    type('店名・内容', '文具店')
    await click('記録を追加する')
    expect(screen.getByTestId('available-balance').textContent).toBe('¥8,800')
    expect(screen.getByLabelText<HTMLInputElement>('金額（円）').value).toBe('')

    await click('PlateMark経費へ')
    expect(stored<Finance>('finance').transactions[0]).toMatchObject({ division: 'PlateMark経費', category: '消耗品費' })
    await click('シート未送信の変更あり')
    expect(screen.getByText(/歯車設定から/)).toBeTruthy()
    expect(gas.requests).toHaveLength(0)

    await click('削除')
    await click('削除する')
    expect(stored<Finance>('finance').transactions).toEqual([])
  })

  it('収入に切り替えると区分とカテゴリも変わり、0円は記録できない', async () => {
    await open('budget')
    await click('収入')
    expect(screen.getByLabelText<HTMLSelectElement>('区分').value).toBe('PlateMark売上')
    expect(screen.getByLabelText<HTMLSelectElement>('カテゴリ').value).toBe('売上高')
    await click('記録を追加する')
    expect(screen.getByRole('alert')).toBeTruthy()
    expect(stored('finance')).toBeNull()
  })

  it('5つのサブタブと月の切替が動く', async () => {
    await open('budget', {
      finance: finance({
        transactions: [
          transaction(),
          transaction({ id: 'b1', method: 'JCB', division: 'PlateMark経費', category: '消耗品費', merchant: '郵便', amount: 540 }),
        ],
      }),
    })
    await click('カード・決済')
    expect(screen.getByText(/支払日は月末 12月31日（木）/)).toBeTruthy()
    await click('PlateMark経費')
    expect(screen.getByRole('button', { name: '確定申告・freee用CSV（1件）' })).toBeTruthy()
    expect(screen.getByText('¥-540')).toBeTruthy()
    type('勘定科目', '荷造運賃')
    expect(stored<Finance>('finance').transactions[1].category).toBe('荷造運賃')
    await click('分析・設定')
    await click('未確認のみ表示（全期間 2件）')
    await click('確認済にする', 'button', within(screen.getByRole('article', { name: '郵便' })))
    expect(screen.queryByRole('article', { name: '郵便' })).toBeNull()
    await click('前の月')
    expect(screen.getByRole('heading', { name: '2026年11月' })).toBeTruthy()
  })

  it('固定費を追加すると自動で1回だけ記帳し、OFFと削除ができる', async () => {
    await open('budget')
    await click('固定費')
    await click('固定費を追加')
    type('項目名', 'Claude code')
    await click('ドル建て', 'radio')
    type('月額（ドル）', '22')
    type('レート（1ドル＝円）', '162.57')
    await click('追加する')
    expect(screen.getByText('≈¥3,577')).toBeTruthy()
    expect(stored<Finance>('finance').transactions).toMatchObject([{ amount: 3577, confirmed: false }])
    await click('Claude codeを有効にする', 'switch')
    expect(screen.getByText('OFF')).toBeTruthy()
    await click('Claude codeを有効にする', 'switch')
    expect(stored<Finance>('finance').transactions).toHaveLength(1)
    await click('削除')
    await click('削除する')
    expect(stored<Finance>('finance')).toMatchObject({ fixedCosts: [], transactions: [{ amount: 3577 }] })
  })

  it('開くと自動で取り込み、バッジのタップで未送信分を送る', async () => {
    await open('budget', { finance: finance({ fixedCosts: [fixedCost({ billingDay: 31 })] }) }, true)
    await screen.findByRole('button', { name: 'シート同期済' })
    await click('確認済にする')
    await click('シート未送信の変更あり')
    await screen.findByRole('button', { name: 'シート同期済' })
    expect(gas.sheet.transactions).toMatchObject([{ id: 's1', status: '確認済' }])
  })
})

describe('ニュースタブ', () => {
  it('GAS未設定なら案内を表示する', async () => {
    await open('news')
    expect(screen.getByText('歯車設定からGAS URLを設定してください')).toBeTruthy()
    expect(gas.requests).toHaveLength(0)
  })

  it('分類ごとに表示し、開いた記事を既読にする', async () => {
    await open('news', {}, true)
    await screen.findByRole('link', { name: /AIの記事/ })
    await click('環境省・法規制')
    const link = screen.getByRole('link', { name: /省令の改正/ })
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toBe('noopener noreferrer')
    link.addEventListener('click', (event) => event.preventDefault())
    await act(async () => {
      fireEvent.click(link)
    })
    expect(screen.getByText(/既読/)).toBeTruthy()
    expect(stored('newsRead')).toEqual(['e1'])
    await click('世間の話題')
    expect(screen.queryByRole('link')).toBeNull()
    await click('ニュースを更新')
    expect(gas.requests.at(-1)?.url.searchParams.get('force')).toBe('1')
  })
})

it('「…」は、忘れ防止→家計簿→法規制ニュースの順に1日1回だけ話す', async () => {
  await open('home', { memos: [reminder] }, true)
  await waitFor(() => expect(stored<{ id: string }[]>('talkQueue')?.map(({ id }) => id)).toEqual(['memo:due:m1', 'daily:unconfirmed', 'daily:envNews']))
  for (const text of [/「書類」は今日が期限/, /確認待ちの明細が1件ありますよ/, /「省令の改正」/]) {
    await click('未読の話を聞く')
    expect(screen.getByText(text)).toBeTruthy()
  }
  expect(screen.queryByRole('button', { name: '未読の話を聞く' })).toBeNull()
  expect(stored('talkQueue')).toEqual([])
  expect(stored('seenDailyTalks')).toEqual({ date: '2026-12-30', ids: ['daily:unconfirmed', 'daily:envNews'] })
})
