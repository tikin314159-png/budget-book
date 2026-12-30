import { createPersistentStore, useStore } from '../../../lib/persistentStore'
import { newRecord, patchRecord } from '../../../lib/record'
import { isReports, type Report, type ReportInput } from './report'

/**
 * 月次総評レポートの読み書き窓口。書き込み系の関数は、保存できたら true を返す。
 * GAS からの取り込みは、受け取った内容を source: 'gas' で addReport に渡せばよい。
 */
export const REPORTS_KEY = 'monthlyReports'

const store = createPersistentStore<Report[]>(REPORTS_KEY, [], isReports)

/** 対象月の新しい順。同じ月は追加の新しい順 */
export const useReports = () => useStore(store)

export const addReport = (input: ReportInput) =>
  store.update((reports) =>
    [newRecord({ ...input, readAt: null }), ...reports].sort((a, b) => b.month.localeCompare(a.month)),
  )

export const markReportRead = (id: string) =>
  store.update((reports) => patchRecord(reports, id, { readAt: new Date().toISOString() }))

export const deleteReport = (id: string) => store.update((reports) => reports.filter((report) => report.id !== id))
