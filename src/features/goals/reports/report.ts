import { isRecordsOf, isTimestamp, type StoredRecord } from '../../../lib/record'

export const REPORT_SOURCES = ['manual', 'gas'] as const

export interface ReportInput {
  /** 対象の月（'YYYY-MM'） */
  month: string
  body: string
  /** manual は貼り付け保存、gas は後半フェーズの自動取り込み */
  source: (typeof REPORT_SOURCES)[number]
}

export interface Report extends ReportInput, StoredRecord {
  /** 本文を開いた日時。未読は null */
  readAt: string | null
}

export const isMonthKey = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value)

export function formatMonth(month: string): string {
  const [year, number] = month.split('-').map(Number)
  return `${year}年${number}月`
}

/** Discordへ送る文章 */
export const reportMessage = ({ month, body }: Pick<Report, 'month' | 'body'>) =>
  `📜 **${formatMonth(month)} 月次総評レポート**\n\n${body}`

export function isReports(value: unknown): value is Report[] {
  return isRecordsOf<Report>(
    value,
    (report) =>
      isMonthKey(report.month) &&
      typeof report.body === 'string' &&
      REPORT_SOURCES.includes(report.source) &&
      (report.readAt === null || isTimestamp(report.readAt)),
  )
}
