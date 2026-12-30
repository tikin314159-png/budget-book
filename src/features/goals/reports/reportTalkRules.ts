import type { TalkItem } from '../../../lib/talkQueue'
import type { Report } from './report'

/**
 * 月次総評レポートのお知らせの判定と文面。
 * 画面にも保存にも依存しない関数だけを置く（後で GAS 側へ移植しやすくするため）。
 */
export const REPORT_KIND = 'report'

/** 吹き出しが10秒表示になるよう、36文字以上にしておく */
function textFor(unread: readonly Report[]): string {
  if (unread.length > 1) {
    return `新しい月次レポートが${unread.length}件届いていますよ。あなたの歩みを、私と一緒に振り返ってみませんか？`
  }
  const month = Number(unread[0].month.slice(5))
  return `新しい月次レポートが届いていますよ。${month}月のあなたの歩みを、私と一緒に振り返ってみませんか？`
}

/** 未読のレポートがある間だけ、まとめて1件のお知らせを作る */
export function buildReportTalks(reports: readonly Report[]): TalkItem[] {
  const unread = reports.filter((report) => report.readAt === null)
  if (unread.length === 0) return []
  return [
    {
      id: `${REPORT_KIND}:unread`,
      text: textFor(unread),
      emotion: 'smile',
      priority: 'normal',
      action: { target: 'monthlyReports', label: 'レポートを見る' },
    },
  ]
}
