import { DISCORD_AUTO_SEND_KEY, isAutoSend } from '../../lib/gas/discord'
import { isTalkItems, TALK_QUEUE_KEY } from '../../lib/talkQueue'
import { EMPTY_FINANCE, isFinance } from '../budget/data/finance'
import { FINANCE_KEY } from '../budget/data/financeRepository'
import { isSeenDailyTalks, NO_DAILY_SEEN } from '../dailyTalks/dailyTalkRules'
import { SEEN_DAILY_TALKS_KEY } from '../dailyTalks/useDailyTalks'
import { DAILY_LOGS_KEY, DAILY_TASKS_KEY } from '../goals/daily/dailyRepository'
import {
  EMPTY_DAILY,
  isDailyLogs,
  isDailyState,
  upgradeDailyLogs,
  upgradeDailyState,
} from '../goals/daily/dailyRules'
import { isKpiLogs, isKpis, upgradeKpis } from '../goals/kpi/kpi'
import { KPI_LOGS_KEY, KPIS_KEY } from '../goals/kpi/kpiRepository'
import { isReports } from '../goals/reports/report'
import { REPORTS_KEY } from '../goals/reports/reportRepository'
import { isGoals } from '../goals/vision/goal'
import { GOALS_KEY } from '../goals/vision/goalRepository'
import { BACKGROUND_KEY, OUTFIT_KEY } from '../home/data/settingKeys'
import { isMemos } from '../memo/data/memo'
import { MEMOS_KEY } from '../memo/data/memoRepository'
import { isSeenReminders, NOTHING_SEEN } from '../memo/reminders/reminderRules'
import { SEEN_REMINDERS_KEY } from '../memo/reminders/useReminderTalks'
import { isReadIds, NEWS_READ_KEY } from '../news/data/newsRepository'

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
 * バックアップ対象の一覧。新しいデータは、ここへ1行足すと対象になる。
 * その項目を含まない古いバックアップも復元でき、含まれない項目は今のデータが残る。
 * 天気とニュースは取り直せる一時データなので含めない。
 * GASのURLと合言葉（gasSettings）は秘密情報なので、ここへ加えないこと。
 */
export const BACKUP_SECTIONS: readonly BackupSection[] = [
  { key: MEMOS_KEY, label: 'メモ', isValid: isMemos, fallback: [] },
  { key: GOALS_KEY, label: '目標', isValid: isGoals, fallback: [] },
  // upgrade を通すものは、古い形式も受け付ける（読み込み時に今の形式へ直される）
  { key: KPIS_KEY, label: 'KPI', isValid: (value) => isKpis(upgradeKpis(value)), fallback: [] },
  { key: KPI_LOGS_KEY, label: 'KPI履歴', isValid: isKpiLogs, fallback: [] },
  {
    key: DAILY_TASKS_KEY,
    label: '今日やること',
    isValid: (value) => isDailyState(upgradeDailyState(value)),
    fallback: EMPTY_DAILY,
  },
  { key: DAILY_LOGS_KEY, label: '確定履歴', isValid: (value) => isDailyLogs(upgradeDailyLogs(value)), fallback: [] },
  { key: REPORTS_KEY, label: '月次レポート', isValid: isReports, fallback: [] },
  { key: SEEN_REMINDERS_KEY, label: 'リマインドの確認状況', isValid: isSeenReminders, fallback: NOTHING_SEEN },
  { key: FINANCE_KEY, label: '家計簿', isValid: isFinance, fallback: EMPTY_FINANCE },
  { key: NEWS_READ_KEY, label: 'ニュースの既読', isValid: isReadIds, fallback: [] },
  { key: SEEN_DAILY_TALKS_KEY, label: '報告の確認状況', isValid: isSeenDailyTalks, fallback: NO_DAILY_SEEN },
  { key: TALK_QUEUE_KEY, label: '未読の話', isValid: isTalkItems, fallback: [] },
  { key: DISCORD_AUTO_SEND_KEY, label: 'Discord自動送信の設定', isValid: isAutoSend },
  { key: OUTFIT_KEY, label: '衣装', isValid: isString },
  { key: BACKGROUND_KEY, label: '背景', isValid: isString },
]
