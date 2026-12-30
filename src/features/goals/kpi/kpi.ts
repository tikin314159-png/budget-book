import { isRecordsOf, type StoredRecord } from '../../../lib/record'

export const KPI_PERIODS = ['month', 'week'] as const
export type KpiPeriod = (typeof KPI_PERIODS)[number]

export const KPI_TYPES = ['check', 'count', 'number'] as const
export type KpiType = (typeof KPI_TYPES)[number]

/** exploit は「活用」、explore は「探索」 */
export const KPI_TAGS = ['exploit', 'explore'] as const
export type KpiTag = (typeof KPI_TAGS)[number]

export interface KpiInput {
  period: KpiPeriod
  title: string
  type: KpiType
  tag: KpiTag
  /** チェック型は 0（未完了）か 1（完了） */
  current: number
  /** チェック型は常に 1 */
  target: number
  /** 回・円など。チェック型は空文字 */
  unit: string
}

export interface Kpi extends KpiInput, StoredRecord {}

export const isAchieved = (kpi: Kpi) => kpi.current >= kpi.target

/** 全角数字・桁区切りも受け付ける。数値として読めなければ null */
export function parseAmount(text: string): number | null {
  const normalized = text.normalize('NFKC').replace(/[,\s]/g, '')
  if (!/^-?\d+(\.\d*)?$/.test(normalized)) return null
  const amount = Number(normalized)
  return Number.isFinite(amount) ? amount : null
}

export const formatAmount = (amount: number) => amount.toLocaleString('ja-JP', { maximumFractionDigits: 10 })

export function isKpis(value: unknown): value is Kpi[] {
  return isRecordsOf<Kpi>(
    value,
    (kpi) =>
      KPI_PERIODS.includes(kpi.period) &&
      typeof kpi.title === 'string' &&
      KPI_TYPES.includes(kpi.type) &&
      KPI_TAGS.includes(kpi.tag) &&
      Number.isFinite(kpi.current) &&
      Number.isFinite(kpi.target) &&
      kpi.target > 0 &&
      typeof kpi.unit === 'string',
  )
}
