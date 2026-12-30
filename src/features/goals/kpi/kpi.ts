import { isRecordsOf, type StoredRecord } from '../../../lib/record'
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

export interface Kpi extends KpiInput, StoredRecord {}

export const KPI_PERIOD_LABELS: Record<KpiPeriod, string> = { month: '月間KPI', week: '週間KPI' }

export function isKpis(value: unknown): value is Kpi[] {
  return isRecordsOf<Kpi>(
    value,
    (kpi) =>
      KPI_PERIODS.includes(kpi.period) &&
      typeof kpi.title === 'string' &&
      KPI_TAGS.includes(kpi.tag) &&
      isProgress(kpi),
  )
}
