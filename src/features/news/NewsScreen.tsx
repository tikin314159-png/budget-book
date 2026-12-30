import { RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { isGasConfigured, useGasSettings } from '../../lib/gas/gasSettings'
import { NEWS_CATEGORIES, type NewsCategory, type NewsItem } from './data/news'
import { markNewsRead, refreshNews, useNews, useNewsStatus, useReadNewsIds } from './data/newsRepository'

const LABELS: Record<NewsCategory, string> = { ai: 'AI関連', env: '環境省・法規制', trend: '世間の話題' }

const DATE_TIME_FORMAT = new Intl.DateTimeFormat('ja-JP', {
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

/** 日時として読めない文字は、届いたまま表示する */
function formatDateTime(text: string): string {
  const time = Date.parse(text)
  return Number.isNaN(time) ? text : DATE_TIME_FORMAT.format(time)
}

function NewsCard({ item, read }: { item: NewsItem; read: boolean }) {
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => markNewsRead(item.id)}
      className={`double-frame block p-3.5 ${read ? 'opacity-60' : ''}`}
    >
      <span className="flex items-start gap-2">
        {!read && <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-sakura" />}
        <span className="text-sm leading-relaxed [overflow-wrap:anywhere]">{item.title}</span>
      </span>
      <span className="mt-1.5 flex justify-between gap-3 text-[11px] text-muted">
        <span className="min-w-0 truncate">{item.source}</span>
        <span className="shrink-0 tabular-nums">
          {formatDateTime(item.publishedAt)}
          {read && ' ・ 既読'}
        </span>
      </span>
    </a>
  )
}

export function NewsScreen() {
  const configured = isGasConfigured(useGasSettings())
  const { fetchedAt, categories } = useNews()
  const readIds = useReadNewsIds()
  const { loading, error } = useNewsStatus()
  const [category, setCategory] = useState<NewsCategory>('ai')
  const items = categories[category]

  return (
    <section aria-label="ニュース" className="flex h-full flex-col">
      <header className="shrink-0 border-b border-brass/60 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
        <div className="mb-2.5 flex min-h-10 items-center justify-between gap-2">
          <h1 className="font-serif text-lg tracking-wider">ニュース</h1>
          {configured && (
            <div className="flex items-center gap-2">
              <p className="text-[11px] text-muted tabular-nums">
                {fetchedAt ? `最終取得 ${formatDateTime(fetchedAt)}` : '未取得'}
              </p>
              <button
                type="button"
                aria-label="ニュースを更新"
                disabled={loading}
                onClick={() => void refreshNews(true)}
                className="double-frame flex size-10 items-center justify-center text-sakura"
              >
                <RefreshCw size={16} aria-hidden className={loading ? 'animate-spin' : ''} />
              </button>
            </div>
          )}
        </div>
        <nav aria-label="ニュースの分類" className="grid grid-cols-3 gap-1.5">
          {NEWS_CATEGORIES.map((id) => (
            <button
              key={id}
              type="button"
              aria-current={id === category ? 'page' : undefined}
              onClick={() => setCategory(id)}
              className={`min-h-10 rounded-md border text-xs font-medium ${
                id === category ? 'border-sakura bg-sakura text-plum' : 'border-brass bg-panel text-muted'
              }`}
            >
              {LABELS[id]}
            </button>
          ))}
        </nav>
      </header>

      {!configured ? (
        <p className="px-6 pt-16 text-center text-sm leading-relaxed text-muted">
          歯車設定からGAS URLを設定してください
        </p>
      ) : (
        <div key={category} data-testid="news-list" className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-3 *:shrink-0">
          {error && (
            <p role="alert" className="text-xs text-[#e59a95]">
              {error}
              {fetchedAt && '（前回取得した内容を表示しています）'}
            </p>
          )}
          {items.length === 0 && (
            <p className="pt-12 text-center text-sm text-muted">
              {loading ? 'ニュースを取得しています…' : '表示できるニュースはありません。'}
            </p>
          )}
          {items.map((item) => (
            <NewsCard key={item.id} item={item} read={readIds.includes(item.id)} />
          ))}
        </div>
      )}
    </section>
  )
}
