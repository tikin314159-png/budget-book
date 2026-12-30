import { isDateKey, type DateKey } from '../../../lib/date'
import { isRecordsOf, isTimestamp, type StoredRecord } from '../../../lib/record'
import { dayOf, periodStartOf } from '../calendar'
import { isProgress, type Progress } from '../progress/progress'

export const KPI_PERIODS = ['month', 'week'] as const
export type KpiPeriod = (typeof KPI_PERIODS)[number]

/** exploit は「活用」、explore は「探索」 */
export const KPI_TAGS = ['exploit', 'explore'] as const
export type KpiTag = (typeof KPI_TAGS)[number]

export interface KpiInput extends Progress {
  period: KpiPeriod
  title: string
  tag: KpiTag
}

export interface Kpi extends KpiInput, StoredRecord {
  /** current がどの期間の分か（期間の初日） */
  periodStart: DateKey
}

export interface LoggedKpi extends Progress {
  id: string
  title: string
  tag: KpiTag
}

/** 終わった1期間分の結果 */
export interface KpiLog extends StoredRecord {
  period: KpiPeriod
  periodStart: DateKey
  kpis: LoggedKpi[]
}

export const KPI_PERIOD_LABELS: Record<KpiPeriod, string> = { month: '月間KPI', week: '週間KPI' }

/** 期間を記録していなかった頃のKPIは、最後に更新した日の期間の分とみなす */
export function upgradeKpis(value: unknown): unknown {
  if (!Array.isArray(value)) return value
  return value.map((kpi) =>
    kpi && kpi.periodStart === undefined && KPI_PERIODS.includes(kpi.period) && isTimestamp(kpi.updatedAt)
      ? { ...kpi, periodStart: periodStartOf(kpi.period, dayOf(new Date(kpi.updatedAt))) }
      : kpi,
  )
}

const isKpiFields = (kpi: LoggedKpi) =>
  typeof kpi?.id === 'string' && typeof kpi.title === 'string' && KPI_TAGS.includes(kpi.tag) && isProgress(kpi)

export function isKpis(value: unknown): value is Kpi[] {
  return isRecordsOf<Kpi>(
    value,
    (kpi) => KPI_PERIODS.includes(kpi.period) && isDateKey(kpi.periodStart) && isKpiFields(kpi),
  )
}

export function isKpiLogs(value: unknown): value is KpiLog[] {
  return isRecordsOf<KpiLog>(
    value,
    (log) =>
      KPI_PERIODS.includes(log.period) &&
      isDateKey(log.periodStart) &&
      Array.isArray(log.kpis) &&
      log.kpis.every(isKpiFields),
  )
}
