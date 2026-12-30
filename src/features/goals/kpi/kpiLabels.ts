import type { KpiPeriod, KpiTag, KpiType } from './kpi'

export const KPI_PERIOD_LABELS: Record<KpiPeriod, string> = { month: '月間', week: '週間' }

export const KPI_TYPE_LABELS: Record<KpiType, string> = { check: 'チェック', count: 'カウント', number: '数値' }

export const KPI_TAG_LABELS: Record<KpiTag, string> = { exploit: '活用', explore: '探索' }

export const KPI_TAG_CLASSES: Record<KpiTag, string> = {
  exploit: 'border-[#d0b983]/70 text-[#d0b983]',
  explore: 'border-[#9ab4c4]/70 text-[#9ab4c4]',
}
