import { isDateKey, type DateKey } from '../../../lib/date'

export const MEMO_TAG_IDS = ['reminder', 'idea', 'article', 'hold'] as const
export type MemoTagId = (typeof MEMO_TAG_IDS)[number]

export interface Memo {
  id: string
  tag: MemoTagId
  text: string
  /** 忘れ防止だけが使う。期限なしは null */
  dueDate: DateKey | null
  /** 忘れ防止だけが使う */
  done: boolean
  /** ISO 8601。updatedAt は将来の同期で新旧を比べるために使う */
  createdAt: string
  updatedAt: string
}

const isTimestamp = (value: unknown) => typeof value === 'string' && !Number.isNaN(Date.parse(value))

export function isMemos(value: unknown): value is Memo[] {
  return (
    Array.isArray(value) &&
    value.every(
      (memo) =>
        typeof memo?.id === 'string' &&
        MEMO_TAG_IDS.includes(memo.tag) &&
        typeof memo.text === 'string' &&
        (memo.dueDate === null || isDateKey(memo.dueDate)) &&
        typeof memo.done === 'boolean' &&
        isTimestamp(memo.createdAt) &&
        isTimestamp(memo.updatedAt),
    )
  )
}
