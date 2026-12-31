import type { DateKey } from '../../../lib/date'
import { periodStartOf } from '../calendar'
import { isSmallGoal, type Kpi, type KpiLog, type LoggedKpi, type SmallGoal } from './kpi'

/**
 * スモールゴールの週替わりの判定。
 * 画面にも保存にも依存しない関数だけを置く（後で GAS 側へ移植しやすくするため）。
 */
export const isPeriodOver = (kpi: Kpi, today: DateKey): kpi is SmallGoal =>
  isSmallGoal(kpi) && kpi.periodStart < periodStartOf(kpi.period, today)

const toLoggedKpi = ({ id, title, tag, type, current, target, unit }: SmallGoal): LoggedKpi => ({
  id,
  title,
  tag,
  type,
  current,
  target,
  unit,
})

function addToKpiLogs(logs: readonly KpiLog[], kpi: SmallGoal, now: string): KpiLog[] {
  const { period, periodStart } = kpi
  const result = toLoggedKpi(kpi)
  const existing = logs.find((log) => log.period === period && log.periodStart === periodStart)
  if (!existing) {
    // 期間から決まる id にして、同じ期間を二重に記録しないようにする
    const id = `${period}-${periodStart}`
    return [...logs, { id, period, periodStart, kpis: [result], createdAt: now, updatedAt: now }]
  }
  const kpis = [...existing.kpis.filter(({ id }) => id !== kpi.id), result]
  return logs.map((log) => (log === existing ? { ...log, kpis, updatedAt: now } : log))
}

/** 週が終わったスモールゴールの結果を履歴へ残し、0から数え直す */
export function rollPeriods(kpis: readonly Kpi[], logs: readonly KpiLog[], today: DateKey, now: string) {
  return {
    kpis: kpis.map((kpi) =>
      isPeriodOver(kpi, today)
        ? { ...kpi, current: 0, periodStart: periodStartOf(kpi.period, today), updatedAt: now }
        : kpi,
    ),
    logs: kpis
      .filter((kpi) => isPeriodOver(kpi, today))
      .reduce((next, kpi) => addToKpiLogs(next, kpi, now), [...logs])
      .sort((a, b) => b.periodStart.localeCompare(a.periodStart)),
  }
}
