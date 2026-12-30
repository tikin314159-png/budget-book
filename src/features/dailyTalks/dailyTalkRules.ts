import { daysBetween, isDateKey, toDateKey, type DateKey } from '../../lib/date'
import type { TalkItem } from '../../lib/talkQueue'
import type { Transaction } from '../budget/data/finance'
import { isPersonalExpense, sumOf } from '../budget/data/summary'
import type { NewsItem } from '../news/data/news'

/**
 * 家計簿とニュースからの、1日1回の報告の判定と文面。
 * 画面にも保存にも依存しない関数だけを置く（後で GAS 側へ移植しやすくするため）。
 */
export const DAILY_KIND = 'daily'

/** その日にすでに聞いた報告 */
export interface SeenDailyTalks {
  date: DateKey | null
  ids: string[]
}

export const NO_DAILY_SEEN: SeenDailyTalks = { date: null, ids: [] }

export function isSeenDailyTalks(value: unknown): value is SeenDailyTalks {
  const seen = value as SeenDailyTalks | null
  return (
    typeof seen === 'object' &&
    seen !== null &&
    (seen.date === null || isDateKey(seen.date)) &&
    Array.isArray(seen.ids) &&
    seen.ids.every((id) => typeof id === 'string')
  )
}

const yen = (amount: number) => `${amount.toLocaleString('ja-JP')}円`

function unconfirmedTalk(transactions: readonly Transaction[]): TalkItem[] {
  const count = transactions.filter((item) => !item.confirmed).length
  if (count === 0) return []
  return [
    {
      id: `${DAILY_KIND}:unconfirmed`,
      text: `確認待ちの明細が${count}件ありますよ`,
      emotion: 'normal',
      priority: 'low',
    },
  ]
}

function addDays(date: DateKey, days: number): DateKey {
  const next = new Date(`${date}T00:00:00Z`)
  next.setUTCDate(next.getUTCDate() + days)
  return next.toISOString().slice(0, 10)
}

/** 土日に、今週（月曜〜今日）と先週の同じ曜日までを比べる。どちらかに支出の記録がなければ何も言わない */
function weekendTalk(transactions: readonly Transaction[], today: DateKey): TalkItem[] {
  const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7 // 月曜が0
  if (weekday < 5) return []
  const spentUntil = (last: DateKey) =>
    transactions.filter((item) => isPersonalExpense(item) && item.date >= addDays(last, -weekday) && item.date <= last)
  const thisWeek = spentUntil(today)
  const lastWeek = spentUntil(addDays(today, -7))
  if (thisWeek.length === 0 || lastWeek.length === 0) return []

  const total = sumOf(thisWeek)
  const difference = total - sumOf(lastWeek)
  const start = `今週の個人支出は${yen(total)}で、先週の今ごろ`
  const base = { id: `${DAILY_KIND}:weekend`, priority: 'low' } as const
  if (difference < 0) {
    return [{ ...base, emotion: 'smile', text: `${start}より${yen(-difference)}少ないですよ。上手にやりくりできていますね。` }]
  }
  if (difference > 0) {
    return [{ ...base, emotion: 'worry', text: `${start}より${yen(difference)}多いようです。少しだけ気に留めておいてくださいね。` }]
  }
  return [{ ...base, emotion: 'normal', text: `${start}と同じです。落ち着いた使い方ですね。` }]
}

/** これより古い記事は、未読でも新着として知らせない */
const NEWS_FRESH_DAYS = 7
const TITLE_MAX = 28

function envNewsTalk(envNews: readonly NewsItem[], readIds: readonly string[], today: DateKey): TalkItem[] {
  const fresh = envNews.filter((item) => {
    const time = Date.parse(item.publishedAt)
    const isOld = !Number.isNaN(time) && daysBetween(toDateKey(new Date(time)), today) > NEWS_FRESH_DAYS
    return !readIds.includes(item.id) && !isOld
  })
  if (fresh.length === 0) return []
  const title = [...fresh[0].title]
  const name = `「${title.length > TITLE_MAX ? `${title.slice(0, TITLE_MAX).join('')}…` : title.join('')}」`
  const rest = fresh.length > 1 ? `など${fresh.length}件` : ''
  return [
    {
      id: `${DAILY_KIND}:envNews`,
      text: `環境省・法規制の新しいお知らせです。${name}${rest}、ニュースに届いていますよ。`,
      emotion: 'normal',
      priority: 'low',
    },
  ]
}

interface Sources {
  transactions: readonly Transaction[]
  envNews: readonly NewsItem[]
  readNewsIds: readonly string[]
}

/** 忘れ防止（high）・月次レポート（normal）より後に伝える、今日まだ聞いていない報告を作る */
export function buildDailyTalks(sources: Sources, seen: SeenDailyTalks, today: DateKey): TalkItem[] {
  const heard = seen.date === today ? seen.ids : []
  return [
    ...unconfirmedTalk(sources.transactions),
    ...weekendTalk(sources.transactions, today),
    ...envNewsTalk(sources.envNews, sources.readNewsIds, today),
  ].filter(({ id }) => !heard.includes(id))
}

export const markDailySeen = (seen: SeenDailyTalks, id: string, today: DateKey): SeenDailyTalks => ({
  date: today,
  ids: [...(seen.date === today ? seen.ids : []), id],
})
