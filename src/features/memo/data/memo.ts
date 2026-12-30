import { isDateKey, type DateKey } from '../../../lib/date'
import { isRecordsOf, type StoredRecord } from '../../../lib/record'

export const MEMO_TAG_IDS = ['reminder', 'idea', 'article', 'hold'] as const
export type MemoTagId = (typeof MEMO_TAG_IDS)[number]

export interface Memo extends StoredRecord {
  tag: MemoTagId
  text: string
  /** 忘れ防止だけが使う。期限なしは null */
  dueDate: DateKey | null
  /** 忘れ防止だけが使う */
  done: boolean
}

export function isMemos(value: unknown): value is Memo[] {
  return isRecordsOf<Memo>(
    value,
    (memo) =>
      MEMO_TAG_IDS.includes(memo.tag) &&
      typeof memo.text === 'string' &&
      (memo.dueDate === null || isDateKey(memo.dueDate)) &&
      typeof memo.done === 'boolean',
  )
}
