import { isTalkItems, TALK_QUEUE_KEY } from '../../lib/talkQueue'
import { BACKGROUND_KEY, OUTFIT_KEY } from '../home/data/settingKeys'
import { isMemos } from '../memo/data/memo'
import { MEMOS_KEY } from '../memo/data/memoRepository'
import { isSeenReminders, NOTHING_SEEN } from '../memo/reminders/reminderRules'
import { SEEN_REMINDERS_KEY } from '../memo/reminders/useReminderTalks'

export interface BackupSection {
  /** storage.ts で使う保存キー */
  key: string
  label: string
  isValid: (value: unknown) => boolean
  /** 未保存のときに書き出す値。省略した項目は、未保存ならバックアップに含めない */
  fallback?: unknown
}

const isString = (value: unknown) => typeof value === 'string'

/**
 * バックアップ対象の一覧。目標達成などのデータは、ここへ1行足すと対象になる。
 * 天気は取り直せる一時データなので含めない。
 */
export const BACKUP_SECTIONS: readonly BackupSection[] = [
  { key: MEMOS_KEY, label: 'メモ', isValid: isMemos, fallback: [] },
  { key: SEEN_REMINDERS_KEY, label: 'リマインドの確認状況', isValid: isSeenReminders, fallback: NOTHING_SEEN },
  { key: TALK_QUEUE_KEY, label: '未読の話', isValid: isTalkItems, fallback: [] },
  { key: OUTFIT_KEY, label: '衣装', isValid: isString },
  { key: BACKGROUND_KEY, label: '背景', isValid: isString },
]
