import { GasError } from '../../../lib/gas/gasClient'

export const NEWS_CATEGORIES = ['ai', 'env', 'trend'] as const
export type NewsCategory = (typeof NEWS_CATEGORIES)[number]

export interface NewsItem {
  id: string
  title: string
  url: string
  source: string
  publishedAt: string
  category: NewsCategory
}

export interface News {
  fetchedAt: string | null
  categories: Record<NewsCategory, NewsItem[]>
}

export const EMPTY_NEWS: News = { fetchedAt: null, categories: { ai: [], env: [], trend: [] } }

/** 外部から届くURLなので、javascript: などを開かないよう http(s) だけを認める */
const isWebUrl = (value: unknown) => typeof value === 'string' && /^https?:\/\//i.test(value)

const isNewsItem = (item: NewsItem | null) =>
  typeof item?.id === 'string' &&
  typeof item.title === 'string' &&
  typeof item.source === 'string' &&
  typeof item.publishedAt === 'string' &&
  isWebUrl(item.url)

export function isNews(value: unknown): value is News {
  const news = value as News | null
  return (
    typeof news === 'object' &&
    news !== null &&
    (news.fetchedAt === null || typeof news.fetchedAt === 'string') &&
    NEWS_CATEGORIES.every((category) => {
      const items: unknown = news.categories?.[category]
      return Array.isArray(items) && items.every(isNewsItem)
    })
  )
}

const toText = (value: unknown) => (value === null || value === undefined ? '' : String(value).trim())

/** GASの応答を読み取る。題名やURLのない記事は除く */
export function readNews(body: Record<string, unknown>): News {
  const received = body.categories as Record<string, unknown> | null | undefined
  if (typeof received !== 'object' || received === null) {
    throw new GasError('GASから届いたニュースの形式が正しくありません。')
  }
  const itemsOf = (category: NewsCategory): NewsItem[] => {
    const rows = received[category]
    if (!Array.isArray(rows)) return []
    return rows
      .map((row): NewsItem => {
        const url = toText(row?.url)
        return {
          id: toText(row?.id) || url,
          title: toText(row?.title),
          url,
          source: toText(row?.source),
          publishedAt: toText(row?.publishedAt),
          category,
        }
      })
      .filter((item) => item.title !== '' && isWebUrl(item.url))
  }
  return {
    fetchedAt: toText(body.fetchedAt) || new Date().toISOString(),
    categories: { ai: itemsOf('ai'), env: itemsOf('env'), trend: itemsOf('trend') },
  }
}
