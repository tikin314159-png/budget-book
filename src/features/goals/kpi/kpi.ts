import { isDateKey, type DateKey } from '../../../lib/date'
import { isRecordsOf, isTimestamp, type StoredRecord } from '../../../lib/record'
import { dayOf, monthEndOf, periodStartOf } from '../calendar'
import { isProgress, type Progress } from '../progress/progress'

/**
 * month はミディアムゴール、week はスモールゴール。
 * 月間KPIだった頃の保存データやタスクの紐づけをそのまま使えるよう、保存上の名前は変えていない。
 */
export const KPI_PERIODS = ['month', 'week'] as const
export type KpiPeriod = (typeof KPI_PERIODS)[number]

/** exploit は「活用」、explore は「探索」 */
export const KPI_TAGS = ['exploit', 'explore'] as const
export type KpiTag = (typeof KPI_TAGS)[number]

/** active は進行中、onHold は保留、achieved は達成、stopped は中止・軌道修正 */
export const MEDIUM_STATUSES = ['active', 'onHold', 'achieved', 'stopped'] as const
export type MediumStatus = (typeof MEDIUM_STATUSES)[number]

/** 終了したものとして、アーカイブに入るステータス */
export const ENDED_STATUSES = ['achieved', 'stopped'] as const satisfies readonly MediumStatus[]
export type EndedStatus = (typeof ENDED_STATUSES)[number]

export interface KpiFields extends Progress {
  title: string
  tag: KpiTag
}

/** 週ごとに0から数え直す目標 */
export interface SmallGoal extends KpiFields, StoredRecord {
  period: 'week'
  /** current がどの週の分か（月曜の日付） */
  periodStart: DateKey
}

export interface MediumGoalInput extends KpiFields {
  startDate: DateKey
  /** 期限なしは null */
  dueDate: DateKey | null
  note: string
}

/** 期間を自由に決められる目標。自動では0に戻らない */
export interface MediumGoal extends MediumGoalInput, StoredRecord {
  period: 'month'
  status: MediumStatus
  /** 達成・中止した日。終了していなければ null */
  endDate: DateKey | null
  /** 終了したときの理由・メモ。進行中に戻しても、次に終了するときのために残す */
  endReason: string
}

export type Kpi = SmallGoal | MediumGoal

export interface LoggedKpi extends KpiFields {
  id: string
}

/** 終わった1期間分の結果 */
export interface KpiLog extends StoredRecord {
  period: KpiPeriod
  periodStart: DateKey
  kpis: LoggedKpi[]
}

export const KPI_PERIOD_LABELS: Record<KpiPeriod, string> = { month: 'ミディアムゴール', week: 'スモールゴール' }

export const isMediumGoal = (kpi: Kpi): kpi is MediumGoal => kpi.period === 'month'
export const isSmallGoal = (kpi: Kpi): kpi is SmallGoal => kpi.period === 'week'

export const isEnded = ({ status }: MediumGoal) => (ENDED_STATUSES as readonly MediumStatus[]).includes(status)

/** 期間を記録していなかった頃のKPIは、最後に更新した日の期間の分とみなす */
function withPeriodStart(kpi: Record<string, unknown>): Record<string, unknown> {
  if (kpi.periodStart !== undefined || !isTimestamp(kpi.updatedAt)) return kpi
  return { ...kpi, periodStart: periodStartOf(kpi.period as KpiPeriod, dayOf(new Date(kpi.updatedAt))) }
}

/** 月間KPIだった頃のデータは、その月の1日から末日までの、進行中のミディアムゴールにする */
function upgradeKpi(kpi: Record<string, unknown> | null): unknown {
  if (kpi?.period === 'week') return withPeriodStart(kpi)
  if (kpi?.period !== 'month' || kpi.startDate !== undefined) return kpi
  const { periodStart, ...rest } = withPeriodStart(kpi)
  if (!isDateKey(periodStart)) return kpi
  return {
    ...rest,
    startDate: periodStart,
    dueDate: monthEndOf(periodStart),
    note: '',
    status: 'active',
    endDate: null,
    endReason: '',
  }
}

export const upgradeKpis = (value: unknown): unknown => (Array.isArray(value) ? value.map(upgradeKpi) : value)

const isKpiFields = (kpi: LoggedKpi) =>
  typeof kpi?.id === 'string' && typeof kpi.title === 'string' && KPI_TAGS.includes(kpi.tag) && isProgress(kpi)

const isMediumFields = (goal: MediumGoal) =>
  isDateKey(goal.startDate) &&
  (goal.dueDate === null || isDateKey(goal.dueDate)) &&
  typeof goal.note === 'string' &&
  MEDIUM_STATUSES.includes(goal.status) &&
  (isEnded(goal) ? isDateKey(goal.endDate) : goal.endDate === null) &&
  typeof goal.endReason === 'string'

export function isKpis(value: unknown): value is Kpi[] {
  return isRecordsOf<Kpi>(
    value,
    (kpi) =>
      KPI_PERIODS.includes(kpi.period) &&
      isKpiFields(kpi) &&
      (isMediumGoal(kpi) ? isMediumFields(kpi) : isDateKey(kpi.periodStart)),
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
