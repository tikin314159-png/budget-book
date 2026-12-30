import { commitAll, createPersistentStore, useStore } from '../../../lib/persistentStore'
import { newRecord, patchRecord } from '../../../lib/record'
import { dayOf, periodStartOf } from '../calendar'
import { isKpiLogs, isKpis, upgradeKpis, type Kpi, type KpiInput, type KpiLog } from './kpi'
import { isPeriodOver, rollPeriods } from './kpiRules'

/** KPIと、その期間ごとの履歴の読み書き窓口。書き込み系の関数は、保存できたら true を返す */
export const KPIS_KEY = 'kpis'
export const KPI_LOGS_KEY = 'kpiLogs'

const store = createPersistentStore<Kpi[]>(KPIS_KEY, [], isKpis, upgradeKpis)
const logStore = createPersistentStore<KpiLog[]>(KPI_LOGS_KEY, [], isKpiLogs)

export const useKpis = () => useStore(store)

/** 新しい期間が先頭 */
export const useKpiLogs = () => useStore(logStore)

/** タスクの進捗とKPIを同時に保存するための口。画面側では使わない */
export const { latest: latestKpis, stage: stageKpis } = store

const today = () => dayOf(new Date())

const hasPeriodOver = () => store.latest().some((kpi) => isPeriodOver(kpi, today()))

/** 週・月が替わっていたら、前の期間の結果を履歴へ残して0に戻す。履歴に残せない間は戻さない */
export function rollKpis(): boolean {
  if (!hasPeriodOver()) return true
  const { kpis, logs } = rollPeriods(store.latest(), logStore.latest(), today(), new Date().toISOString())
  return commitAll([logStore.stage(logs), store.stage(kpis)])
}

export const addKpi = (input: KpiInput) =>
  rollKpis() &&
  store.update((kpis) => [...kpis, newRecord({ ...input, periodStart: periodStartOf(input.period, today()) })])

/** opened は編集を始めた時点のKPI */
export const editKpi = (opened: Kpi, input: KpiInput) =>
  rollKpis() &&
  store.update((kpis) => {
    const stored = kpis.find(({ id }) => id === opened.id)
    if (!stored) return kpis
    return patchRecord(kpis, opened.id, {
      ...input,
      // 編集中に期間が替わっていたら、前の期間の値を持ち込まない
      current: stored.periodStart === opened.periodStart ? input.current : 0,
      periodStart: periodStartOf(input.period, today()),
    })
  })

export function setKpiCurrent(id: string, current: number): boolean {
  // 開いたまま期間が替わっていたら、前の期間を元にした値なので切り替えだけを行う
  if (hasPeriodOver()) return rollKpis()
  return store.update((kpis) => patchRecord(kpis, id, { current }))
}

export const deleteKpi = (id: string) => rollKpis() && store.update((kpis) => kpis.filter((kpi) => kpi.id !== id))
