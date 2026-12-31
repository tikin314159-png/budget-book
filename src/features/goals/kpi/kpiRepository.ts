import type { DateKey } from '../../../lib/date'
import { commitAll, createPersistentStore, useStore } from '../../../lib/persistentStore'
import { newRecord, patchRecord } from '../../../lib/record'
import { dayOf, periodStartOf } from '../calendar'
import {
  isKpiLogs,
  isKpis,
  isMediumGoal,
  isSmallGoal,
  upgradeKpis,
  type EndedStatus,
  type Kpi,
  type KpiFields,
  type KpiLog,
  type MediumGoal,
  type MediumGoalInput,
  type SmallGoal,
} from './kpi'
import { isPeriodOver, rollPeriods } from './kpiRules'

/** ミディアムゴール・スモールゴールと、期間ごとの履歴の読み書き窓口。書き込み系の関数は、保存できたら true を返す */
export const KPIS_KEY = 'kpis'
export const KPI_LOGS_KEY = 'kpiLogs'

const store = createPersistentStore<Kpi[]>(KPIS_KEY, [], isKpis, upgradeKpis)
const logStore = createPersistentStore<KpiLog[]>(KPI_LOGS_KEY, [], isKpiLogs)

export const useKpis = () => useStore(store)
export const useSmallGoals = () => useKpis().filter(isSmallGoal)
export const useMediumGoals = () => useKpis().filter(isMediumGoal)

/** 新しい期間が先頭 */
export const useKpiLogs = () => useStore(logStore)

/** タスクの進捗とKPIを同時に保存するための口。画面側では使わない */
export const { latest: latestKpis, stage: stageKpis } = store

const today = () => dayOf(new Date())

const hasPeriodOver = () => store.latest().some((kpi) => isPeriodOver(kpi, today()))

/** 週が替わっていたら、スモールゴールの前の週の結果を履歴へ残して0に戻す。履歴に残せない間は戻さない */
export function rollKpis(): boolean {
  if (!hasPeriodOver()) return true
  const { kpis, logs } = rollPeriods(store.latest(), logStore.latest(), today(), new Date().toISOString())
  return commitAll([logStore.stage(logs), store.stage(kpis)])
}

const currentWeek = () => periodStartOf('week', today())

export const addSmallGoal = (input: KpiFields) =>
  rollKpis() &&
  store.update((kpis) => [...kpis, newRecord({ ...input, period: 'week' as const, periodStart: currentWeek() })])

/** opened は編集を始めた時点の内容 */
export const editSmallGoal = (opened: SmallGoal, input: KpiFields) =>
  rollKpis() &&
  store.update((kpis) => {
    const stored = kpis.filter(isSmallGoal).find(({ id }) => id === opened.id)
    if (!stored) return kpis
    // 編集中に週が替わっていたら、前の週の値を持ち込まない
    const current = stored.periodStart === opened.periodStart ? input.current : 0
    return patchRecord(kpis, opened.id, { ...input, current })
  })

export const addMediumGoal = (input: MediumGoalInput) =>
  store.update((kpis) => [
    ...kpis,
    newRecord({ ...input, period: 'month' as const, status: 'active' as const, endDate: null, endReason: '' }),
  ])

const patchMediumGoal = (id: string, patch: Partial<Omit<MediumGoal, 'id' | 'period'>>) =>
  store.update((kpis) => patchRecord<Kpi>(kpis, id, patch))

export const editMediumGoal = (id: string, input: MediumGoalInput) => patchMediumGoal(id, input)

/** 達成または中止・軌道修正として、アーカイブへ移す */
export const endMediumGoal = (id: string, end: { status: EndedStatus; endDate: DateKey; endReason: string }) =>
  patchMediumGoal(id, end)

export const holdMediumGoal = (id: string) => patchMediumGoal(id, { status: 'onHold', endDate: null })

/** 保留やアーカイブから、進行中へ戻す */
export const resumeMediumGoal = (id: string) => patchMediumGoal(id, { status: 'active', endDate: null })

export function setKpiCurrent(id: string, current: number): boolean {
  const kpi = store.latest().find((stored) => stored.id === id)
  // 開いたまま週が替わっていたら、前の週を元にした値なので切り替えだけを行う
  if (kpi && isPeriodOver(kpi, today())) return rollKpis()
  return store.update((kpis) => patchRecord(kpis, id, { current }))
}

export const deleteKpi = (id: string) => rollKpis() && store.update((kpis) => kpis.filter((kpi) => kpi.id !== id))
