import { Modal } from '../../../components/Modal'
import type { DateKey } from '../../../lib/date'
import { LogList } from '../progress/LogList'
import type { KpiPeriod } from './kpi'
import { useKpiLogs } from './kpiRepository'

/** 月ごとの履歴は、月間KPIだった頃の記録。今は週ごとの分だけが増えていく */
const TITLES: Record<KpiPeriod, string> = { month: '以前の月間KPIの履歴', week: 'スモールゴールの履歴' }

function formatPeriod(period: KpiPeriod, start: DateKey): string {
  const [year, month, day] = start.split('-').map(Number)
  if (period === 'month') return `${year}年${month}月`
  const end = new Date(year, month - 1, day + 6)
  return `${year}年${month}月${day}日〜${end.getMonth() + 1}月${end.getDate()}日`
}

export function KpiLogModal({ period, onClose }: { period: KpiPeriod; onClose: () => void }) {
  const logs = useKpiLogs().filter((log) => log.period === period)

  return (
    <Modal title={TITLES[period]} onClose={onClose}>
      {logs.length === 0 ? (
        <p className="text-[13px] leading-relaxed text-muted">
          まだ履歴はありません。週が替わると、前の結果がここに残ります。
        </p>
      ) : (
        <LogList
          entries={logs.map(({ id, periodStart, kpis }) => ({
            id,
            heading: formatPeriod(period, periodStart),
            items: kpis,
          }))}
        />
      )}
    </Modal>
  )
}
