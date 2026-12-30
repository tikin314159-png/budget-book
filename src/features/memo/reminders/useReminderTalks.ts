import { useEffect } from 'react'
import { toDateKey, useToday } from '../../../lib/date'
import { createPersistentStore, useStore } from '../../../lib/persistentStore'
import { onTalkPlayed, syncTalks } from '../../../lib/talkQueue'
import { getMemos, useMemos } from '../data/memoRepository'
import { buildReminderTalks, isSeenReminders, markSeen, NOTHING_SEEN, REMINDER_KIND } from './reminderRules'

export const SEEN_REMINDERS_KEY = 'seenReminders'

const seenStore = createPersistentStore(SEEN_REMINDERS_KEY, NOTHING_SEEN, isSeenReminders)

/** 忘れ防止メモの状況を、ホーム画面の「…」キューへ常に反映する */
export function useReminderTalks(): void {
  const memos = useMemos()
  const seen = useStore(seenStore)
  const today = useToday()

  useEffect(() => {
    syncTalks(REMINDER_KIND, buildReminderTalks(memos, seen, today))
  }, [memos, seen, today])

  useEffect(
    () =>
      onTalkPlayed((talk) => {
        if (!talk.id.startsWith(`${REMINDER_KIND}:`)) return
        seenStore.update((current) => markSeen(current, talk.id, getMemos(), toDateKey(new Date())))
      }),
    [],
  )
}
