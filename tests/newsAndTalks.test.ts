import { describe, expect, it } from 'vitest'
import { buildDailyTalks, markDailySeen, NO_DAILY_SEEN } from '../src/features/dailyTalks/dailyTalkRules'
import { readNews, type News, type NewsItem } from '../src/features/news/data/news'
import { mockGas, resetApp, stored, transaction } from './helpers'

describe('ニュースの取得', () => {
  it('取得してキャッシュし、手動更新のときだけ force=1 を付ける', async () => {
    resetApp({}, true)
    const gas = mockGas()
    const { refreshNews } = await import('../src/features/news/data/newsRepository')
    await refreshNews(false)
    await refreshNews(true)
    expect(gas.requests.map(({ url }) => [url.searchParams.get('action'), url.searchParams.get('force')])).toEqual([
      ['news', null],
      ['news', '1'],
    ])
    expect(stored<News>('news').categories.ai[0].title).toBe('AIの記事')

    gas.override = () => new Response('error', { status: 500 })
    await refreshNews(true)
    expect(stored<News>('news').categories.ai).toHaveLength(1)
  })

  it('http(s) 以外のリンクを除き、形式の違う応答を拒む', () => {
    const item = { id: 'x', title: '題', source: '', publishedAt: '' }
    const news = readNews({ categories: { ai: [{ ...item, url: 'javascript:alert(1)' }, { ...item, url: 'https://a.jp' }, null] } })
    expect(news.categories.ai).toHaveLength(1)
    expect(() => readNews({})).toThrow()
  })
})

describe('1日1回の報告', () => {
  const envItem = (patch: Partial<NewsItem> = {}): NewsItem => ({
    id: 'e1',
    title: '省令の改正',
    url: 'https://example.com',
    source: '環境省',
    publishedAt: '2026-12-29T03:00:00Z',
    category: 'env',
    ...patch,
  })
  const empty = { transactions: [], envNews: [], readNewsIds: [] }
  const spent = (date: string, amount: number) => transaction({ id: date, date, amount, confirmed: true })
  const SATURDAY = '2026-12-26'

  it('何もなければ報告しない', () => {
    expect(buildDailyTalks(empty, NO_DAILY_SEEN, SATURDAY)).toEqual([])
  })

  it('すべて、忘れ防止と月次レポートより低い優先度にする', () => {
    const sources = {
      transactions: [transaction(), spent('2026-12-15', 100)],
      envNews: [envItem()],
      readNewsIds: [],
    }
    const talks = buildDailyTalks(sources, NO_DAILY_SEEN, SATURDAY)
    expect(talks.map(({ id }) => id)).toEqual(['daily:unconfirmed', 'daily:weekend', 'daily:envNews'])
    expect(talks.every(({ priority }) => priority === 'low')).toBe(true)
    expect(talks[0].text).toBe('確認待ちの明細が1件ありますよ')
    expect(talks[2].text).toContain('「省令の改正」')
  })

  it('聞いた報告はその日は出ず、翌日にまた出る', () => {
    const sources = { ...empty, transactions: [transaction()] }
    const seen = markDailySeen(NO_DAILY_SEEN, 'daily:unconfirmed', '2026-12-30')
    expect(buildDailyTalks(sources, seen, '2026-12-30')).toEqual([])
    expect(buildDailyTalks(sources, seen, '2026-12-31')).toHaveLength(1)
  })

  it('週末だけ、先週の同じ曜日までの個人支出と比べる', () => {
    const talkFor = (items: ReturnType<typeof spent>[], today = SATURDAY) =>
      buildDailyTalks({ ...empty, transactions: items }, NO_DAILY_SEEN, today)[0]
    const lastWeek = spent('2026-12-14', 3000)
    expect(talkFor([spent('2026-12-21', 1000), lastWeek])).toMatchObject({ emotion: 'smile' })
    expect(talkFor([spent('2026-12-21', 1000), lastWeek]).text).toContain('2,000円少ない')
    expect(talkFor([spent('2026-12-21', 5000), lastWeek])).toMatchObject({ emotion: 'worry' })
    expect(talkFor([spent('2026-12-21', 1000), lastWeek], '2026-12-25')).toBeUndefined()
    expect(talkFor([spent('2026-12-21', 1000)])).toBeUndefined()
    // 先週の日曜（同じ曜日より後）は比較に入れない
    expect(talkFor([spent('2026-12-21', 1000), spent('2026-12-20', 1)])).toBeUndefined()
  })

  it('既読や古い法規制ニュースは知らせない', () => {
    const count = (envNews: NewsItem[], readNewsIds: string[] = []) =>
      buildDailyTalks({ ...empty, envNews, readNewsIds }, NO_DAILY_SEEN, '2026-12-30').length
    expect(count([envItem()])).toBe(1)
    expect(count([envItem()], ['e1'])).toBe(0)
    expect(count([envItem({ publishedAt: '2026-12-01T00:00:00Z' })])).toBe(0)
  })
})
