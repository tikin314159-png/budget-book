import { useEffect } from 'react'
import { toDateKey, useToday } from '../../lib/date'
import { createPersistentStore, useStore } from '../../lib/persistentStore'
import { onTalkPlayed, syncTalks } from '../../lib/talkQueue'
import { useFinance } from '../budget/data/financeRepository'
import { useNews, useReadNewsIds } from '../news/data/newsRepository'
import { buildDailyTalks, DAILY_KIND, isSeenDailyTalks, markDailySeen, NO_DAILY_SEEN } from './dailyTalkRules'

export const SEEN_DAILY_TALKS_KEY = 'seenDailyTalks'

const seenStore = createPersistentStore(SEEN_DAILY_TALKS_KEY, NO_DAILY_SEEN, isSeenDailyTalks)

/** 家計簿・ニュースの状況を、ホーム画面の「…」キューへ常に反映する */
export function useDailyTalks(): void {
  const { transactions } = useFinance()
  const envNews = useNews().categories.env
  const readNewsIds = useReadNewsIds()
  const seen = useStore(seenStore)
  const today = useToday()

  useEffect(() => {
    syncTalks(DAILY_KIND, buildDailyTalks({ transactions, envNews, readNewsIds }, seen, today))
  }, [transactions, envNews, readNewsIds, seen, today])

  useEffect(
    () =>
      onTalkPlayed((talk) => {
        if (!talk.id.startsWith(`${DAILY_KIND}:`)) return
        seenStore.update((current) => markDailySeen(current, talk.id, toDateKey(new Date())))
      }),
    [],
  )
}
