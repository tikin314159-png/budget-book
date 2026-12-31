import { vi } from 'vitest'
import { EMPTY_FINANCE, type Finance, type FixedCost, type Transaction } from '../src/features/budget/data/finance'

export const GAS_URL = 'https://script.google.com/macros/s/TEST/exec'
export const GAS_TOKEN = 'test-token'

export const transaction = (patch: Partial<Transaction> = {}): Transaction => ({
  id: 't1',
  date: '2026-12-24',
  type: 'expense',
  division: '個人',
  method: 'PayPay',
  amount: 410,
  merchant: 'セブン－イレブン',
  category: '食費',
  source: 'mail',
  confirmed: false,
  memo: '',
  ...patch,
})

export const fixedCost = (patch: Partial<FixedCost> = {}): FixedCost => ({
  id: 'f1',
  name: 'Google one',
  division: 'PlateMark経費',
  method: 'JCB',
  amountJpy: 2900,
  billingDay: 1,
  category: '通信費',
  enabled: true,
  memo: '',
  businessRatio: 100,
  currency: 'JPY',
  usdAmount: null,
  lastRate: null,
  lastRateDate: null,
  ...patch,
})

export const finance = (patch: Partial<Finance> = {}): Finance => ({ ...EMPTY_FINANCE, ...patch })

type Row = Record<string, unknown>

export const sheetRow = (patch: Row = {}): Row => ({
  id: 's1',
  date: '2026-12-24',
  type: '支出',
  division: '個人',
  method: 'PayPay',
  amount: 410,
  merchant: 'セブン－イレブン',
  category: '食費',
  source: 'mail',
  status: '未確認',
  memo: '',
  ...patch,
})

/** 依頼文の通信仕様どおりに応答する、GASの代わり */
export function mockGas() {
  const sheet = {
    baseBalance: 50000 as number | null,
    usdJpy: { rate: 162.57, date: '2026-12-28' } as { rate: number; date: string } | null,
    transactions: [sheetRow()] as Row[],
    fixedCosts: [] as Row[],
  }
  const news = {
    fetchedAt: '2026-12-30T00:00:00.000Z',
    categories: {
      ai: [{ id: 'a1', title: 'AIの記事', url: 'https://example.com/a1', source: 'AI新聞', publishedAt: '2026-12-29T03:00:00Z', category: 'ai' }],
      env: [{ id: 'e1', title: '省令の改正', url: 'https://example.com/e1', source: '環境省', publishedAt: '2026-12-29T03:00:00Z', category: 'env' }],
      trend: [{ id: 'x1', title: '危険なリンク', url: 'javascript:alert(1)', source: '?', publishedAt: '', category: 'trend' }],
    } as Record<string, Row[]>,
  }
  const gas = {
    sheet,
    news,
    requests: [] as { method: string; url: URL; contentType: string | null; body: Row | null }[],
    /** 送信を受け取ってから応答するまでの間に行う処理 */
    beforePostResponse: () => {},
    /** Discordへの通知だけを失敗させる */
    discordFails: false,
    override: null as null | (() => Response | Promise<Response>),
  }
  const json = (body: unknown) => new Response(JSON.stringify(body))
  const snapshot = () => json({ ok: true, syncedAt: '2026-12-30T01:00:00.000Z', ...sheet })

  const handle = async (input: string, init: RequestInit = {}) => {
    const url = new URL(input)
    // 天気など、GAS以外への通信はつながらないものとして扱う
    if (url.origin + url.pathname !== GAS_URL) throw new TypeError('Failed to fetch')
    const method = init.method ?? 'GET'
    const body = typeof init.body === 'string' ? (JSON.parse(init.body) as Row) : null
    gas.requests.push({ method, url, contentType: new Headers(init.headers).get('Content-Type'), body })
    if (gas.override) return gas.override()
    if ((body?.token ?? url.searchParams.get('token')) !== GAS_TOKEN) return json({ ok: false, error: 'unauthorized' })

    if (body?.action === 'notifyDiscord') return json(gas.discordFails ? { ok: false, error: 'discord' } : { ok: true })
    if (method === 'POST') {
      const payload = body?.payload as { upserts: Row[]; deletes: string[]; fixedCosts: Row[]; baseBalance: number | null }
      const replaced = new Set([...payload.deletes, ...payload.upserts.map(({ id }) => id)])
      sheet.transactions = [...sheet.transactions.filter(({ id }) => !replaced.has(id as string)), ...payload.upserts]
      sheet.fixedCosts = payload.fixedCosts
      sheet.baseBalance = payload.baseBalance
      const response = snapshot()
      gas.beforePostResponse()
      return response
    }
    const action = url.searchParams.get('action')
    if (action === 'ping') return json({ ok: true })
    if (action === 'news') return json({ ok: true, ...news })
    return snapshot()
  }
  vi.stubGlobal('fetch', vi.fn(handle))
  return gas
}

/** 保存内容を指定して、アプリを開き直した状態のモジュールを用意する */
export function resetApp(stored: Record<string, unknown> = {}, withGas = false) {
  localStorage.clear()
  const entries = { ...stored, ...(withGas ? { gasSettings: { url: GAS_URL, token: GAS_TOKEN } } : {}) }
  for (const [key, value] of Object.entries(entries)) localStorage.setItem(`portal:${key}`, JSON.stringify(value))
  vi.resetModules()
}

export const stored = <T>(key: string): T => JSON.parse(localStorage.getItem(`portal:${key}`) ?? 'null') as T
