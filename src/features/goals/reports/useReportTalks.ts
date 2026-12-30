import { useEffect } from 'react'
import { onTalkPlayed, syncTalks } from '../../../lib/talkQueue'
import { useReports } from './reportRepository'
import { buildReportTalks, REPORT_KIND } from './reportTalkRules'

/** 未読レポートの状況を、ホーム画面の「…」キューへ常に反映する */
export function useReportTalks(): void {
  const reports = useReports()

  useEffect(() => {
    const sync = () => syncTalks(REPORT_KIND, buildReportTalks(reports))
    sync()
    // お知らせを聞いただけでは既読にならないので、読むまでは積み直す
    return onTalkPlayed((talk) => {
      if (talk.id.startsWith(`${REPORT_KIND}:`)) sync()
    })
  }, [reports])
}
