import { beforeEach, describe, expect, it, vi } from 'vitest'
import { hasPending, type Finance } from '../src/features/budget/data/finance'
import { finance, fixedCost, GAS_TOKEN, mockGas, resetApp, sheetRow, stored, transaction } from './helpers'

type Gas = ReturnType<typeof mockGas>
let gas: Gas

async function open(data?: Finance, configured = true) {
  resetApp(data ? { finance: data } : {}, configured)
  gas = mockGas()
  const repository = await import('../src/features/budget/data/financeRepository')
  const { syncFinance } = await import('../src/features/budget/data/financeSync')
  return { ...repository, syncFinance }
}

const payloadOf = (index = -1) => gas.requests.at(index)?.body?.payload as Record<string, never>

const input = {
  date: '2026-12-30',
  type: 'expense' as const,
  division: '個人',
  method: '現金',
  amount: 300,
  merchant: '花屋',
  category: '趣味',
  memo: '',
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-30T12:00:00+09:00') })
})

describe('家計簿の同期', () => {
  it('取得した内容で置き換え、変更がなければ送信しない', async () => {
    const app = await open()
    await app.syncFinance(true)
    expect(gas.requests.map(({ method }) => method)).toEqual(['GET'])
    expect(gas.requests[0].url.search).toBe(`?action=finance&token=${GAS_TOKEN}`)
    expect(app.latestFinance()).toMatchObject({
      baseBalance: 50000,
      usdJpy: { rate: 162.57, date: '2026-12-28' },
      syncedAt: '2026-12-30T01:00:00.000Z',
      transactions: [{ id: 's1', type: 'expense', confirmed: false }],
    })
  })

  it('仕様どおりの形式で追加・変更・削除を送り、未送信を解消する', async () => {
    const app = await open()
    gas.sheet.transactions.push(sheetRow({ id: 's2' }))
    await app.syncFinance(false)
    app.addTransaction(input)
    app.patchTransaction('s1', { confirmed: true })
    app.deleteTransaction('s2')
    app.setBaseBalance(80000)
    expect(hasPending(app.latestFinance())).toBe(true)

    await app.syncFinance(true)
    const post = gas.requests.at(-1)
    expect(post).toMatchObject({ method: 'POST', contentType: 'text/plain;charset=utf-8' })
    expect(post?.url.search).toBe('')
    expect(post?.body).toMatchObject({ token: GAS_TOKEN, action: 'syncFinance' })
    const payload = payloadOf() as unknown as { upserts: Record<string, unknown>[]; deletes: string[] }
    expect(Object.keys(payload).sort()).toEqual(['baseBalance', 'deletes', 'fixedCosts', 'upserts'])
    expect(payload).toMatchObject({ deletes: ['s2'], baseBalance: 80000 })
    expect(payload.upserts.map(({ status, type }) => [type, status])).toEqual([
      ['支出', '確認済'],
      ['支出', '確認済'],
    ])
    expect(Object.keys(payload.upserts[0]).sort()).toEqual(
      ['id', 'date', 'type', 'division', 'method', 'amount', 'merchant', 'category', 'source', 'status', 'memo'].sort(),
    )
    expect(hasPending(app.latestFinance())).toBe(false)
    expect(app.latestFinance().transactions).toHaveLength(2)
  })

  it('取り込みだけなら、未送信の変更を残して送信しない', async () => {
    const app = await open()
    app.addTransaction(input)
    await app.syncFinance(false)
    expect(gas.requests.every(({ method }) => method === 'GET')).toBe(true)
    expect(app.latestFinance().transactions.map(({ merchant }) => merchant)).toEqual(['花屋', 'セブン－イレブン'])
    expect(hasPending(app.latestFinance())).toBe(true)
  })

  it('初めての送信でも、シートにある固定費と残高を消さない', async () => {
    const app = await open()
    gas.sheet.fixedCosts = [{ ...fixedCost({ id: 'sheet', billingDay: 31 }) }]
    app.addFixedCost(fixedCost({ name: '端末の固定費', billingDay: 31 }))
    await app.syncFinance(true)
    expect(gas.sheet.fixedCosts.map(({ name }) => name)).toEqual(['Google one', '端末の固定費'])
    expect(gas.sheet.baseBalance).toBe(50000)
    expect(Object.keys(gas.sheet.fixedCosts[0]).sort()).toEqual(
      ['id', 'name', 'division', 'method', 'amountJpy', 'billingDay', 'category', 'enabled', 'memo', 'businessRatio', 'currency', 'usdAmount', 'lastRate', 'lastRateDate'].sort(),
    )
  })

  it('送信中に行った変更は、未送信のまま残る', async () => {
    const app = await open()
    await app.syncFinance(false)
    app.patchTransaction('s1', { memo: '1回目' })
    gas.beforePostResponse = () => app.patchTransaction('s1', { memo: '2回目' })
    await app.syncFinance(true)
    expect(app.latestFinance().transactions[0].memo).toBe('2回目')
    expect(hasPending(app.latestFinance())).toBe(true)
  })

  it('取り込み中に送信を頼まれたら、続けて送信する', async () => {
    const app = await open()
    app.addTransaction(input)
    const pull = app.syncFinance(false)
    await app.syncFinance(true)
    await pull
    expect(gas.requests.map(({ method }) => method)).toEqual(['GET', 'GET', 'POST'])
  })

  it('失敗してもデータと未送信の印を失わない', async () => {
    const app = await open()
    app.addTransaction(input)
    const before = app.latestFinance()
    const failures = [
      () => new Response('<html>ログイン</html>'),
      () => new Response(JSON.stringify({ ok: false, error: 'unauthorized' })),
      () => new Response(JSON.stringify({ ok: true })),
      () => new Response('', { status: 500 }),
      () => Promise.reject(new TypeError('Failed to fetch')),
    ]
    for (const failure of failures) {
      gas.override = failure
      await app.syncFinance(true)
      expect(app.latestFinance()).toEqual(before)
    }
  })

  it('シートの英語表記・日時形式を読み取り、同じ表記で送り返す', async () => {
    const app = await open()
    gas.sheet.transactions = [
      sheetRow({ type: 'expense', status: 'unconfirmed', date: '2026-12-23T15:00:00.000Z', amount: '1,234' }),
      sheetRow({ id: 'bad', date: '' }),
    ]
    await app.syncFinance(false)
    expect(app.latestFinance().transactions).toMatchObject([{ id: 's1', date: '2026-12-24', amount: 1234, confirmed: false }])
    app.patchTransaction('s1', { confirmed: true })
    await app.syncFinance(true)
    expect(payloadOf()).toMatchObject({ upserts: [{ type: 'expense', status: 'confirmed' }], deletes: [] })
  })

  it('シートに残る旧屋号の区分を、今の名前に直して取り込む', async () => {
    const app = await open()
    gas.sheet.transactions = [
      sheetRow({ division: 'REFUGIA経費' }),
      sheetRow({ id: 's2', type: '', division: 'REFUGIA売上' }),
      sheetRow({ id: 's3', division: '独自の区分', merchant: 'REFUGIA' }),
    ]
    gas.sheet.fixedCosts = [{ ...fixedCost({ division: 'REFUGIA経費', billingDay: 31 }) }]
    await app.syncFinance(false)
    expect(app.latestFinance()).toMatchObject({
      transactions: [
        { division: 'PlateMark経費', type: 'expense' },
        { division: 'PlateMark売上', type: 'income' },
        { division: '独自の区分', merchant: 'REFUGIA' },
      ],
      fixedCosts: [{ division: 'PlateMark経費' }],
    })
    // 区分名を直しただけでは、未送信の変更として扱わない
    expect(hasPending(app.latestFinance())).toBe(false)
  })

  it('読み取れない固定費があるときは、消さないよう送信を中止する', async () => {
    const app = await open()
    gas.sheet.fixedCosts = [{ ...fixedCost(), amountJpy: '不明' }]
    app.addTransaction(input)
    await app.syncFinance(true)
    expect(gas.requests.map(({ method }) => method)).toEqual(['GET'])
  })

  it('取り込んだ直後のレートでドル建て固定費を記帳し、送信に含める', async () => {
    const app = await open()
    gas.sheet.fixedCosts = [{ ...fixedCost({ currency: 'USD', usdAmount: 22, amountJpy: 0 }) }]
    await app.syncFinance(true)
    expect(payloadOf()).toMatchObject({
      upserts: [{ id: 'fixed-f1-2026-12', amount: 3577, status: '未確認' }],
      fixedCosts: [{ lastRate: 162.57, lastRateDate: '2026-12-28', amountJpy: 3577 }],
    })
    await app.syncFinance(true)
    expect(gas.sheet.transactions.filter(({ id }) => id === 'fixed-f1-2026-12')).toHaveLength(1)
  })
})

it('端末に残る旧屋号の区分を直して読み込み、未送信の明細も新しい名前で送る', async () => {
  const saved = finance({
    transactions: [
      transaction({ id: 'old1', division: 'REFUGIA経費' }),
      transaction({ id: 'old2', type: 'income', division: 'REFUGIA売上' }),
    ],
    fixedCosts: [fixedCost({ division: 'REFUGIA経費', billingDay: 31 })],
    pending: { transactions: { old1: 'x', old2: 'x' }, fixedCosts: { f1: 'x' }, baseBalance: null },
  })
  const app = await open(saved)
  expect(app.latestFinance().transactions.map(({ division }) => division)).toEqual(['PlateMark経費', 'PlateMark売上'])
  expect(app.latestFinance().fixedCosts[0].division).toBe('PlateMark経費')
  await app.syncFinance(true)
  expect(payloadOf()).toMatchObject({
    upserts: [{ division: 'PlateMark経費' }, { division: 'PlateMark売上' }],
    fixedCosts: [{ division: 'PlateMark経費' }],
  })
})

it('GAS未設定でも、端末内で記帳・編集・削除できる', async () => {
  const app = await open(finance({ transactions: [transaction()] }), false)
  expect(app.addTransaction(input)).toBe(true)
  expect(app.switchDivision(transaction())).toBe(true)
  expect(stored<Finance>('finance').transactions[1]).toMatchObject({ division: 'PlateMark経費', category: '消耗品費' })
  expect(app.deleteTransaction('t1')).toBe(true)
  expect(gas.requests).toHaveLength(0)
})
