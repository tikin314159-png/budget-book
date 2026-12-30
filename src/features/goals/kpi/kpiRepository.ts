import { createPersistentStore, useStore } from '../../../lib/persistentStore'
import { newRecord, patchRecord } from '../../../lib/record'
import { isKpis, type Kpi, type KpiInput } from './kpi'

/** KPIの読み書き窓口。書き込み系の関数は、保存できたら true を返す */
export const KPIS_KEY = 'kpis'

const store = createPersistentStore<Kpi[]>(KPIS_KEY, [], isKpis)

export const useKpis = () => useStore(store)

/** タスクの進捗とKPIを同時に保存するための口。画面側では使わない */
export const { latest: latestKpis, stage: stageKpis } = store

export const addKpi = (input: KpiInput) => store.update((kpis) => [...kpis, newRecord(input)])

export const editKpi = (id: string, input: KpiInput) => store.update((kpis) => patchRecord(kpis, id, input))

export const setKpiCurrent = (id: string, current: number) =>
  store.update((kpis) => patchRecord(kpis, id, { current }))

export const deleteKpi = (id: string) => store.update((kpis) => kpis.filter((kpi) => kpi.id !== id))
