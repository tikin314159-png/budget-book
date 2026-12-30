import { commitAll, createPersistentStore, useStore } from '../../../lib/persistentStore'
import { newRecord } from '../../../lib/record'
import { dayOf } from '../calendar'
import { latestKpis, rollKpis, stageKpis } from '../kpi/kpiRepository'
import {
  addToLogs,
  carryOver,
  EMPTY_DAILY,
  isDailyLogs,
  isDailyState,
  isStale,
  reflectToKpis,
  upgradeDailyLogs,
  upgradeDailyState,
  type DailyLog,
  type DailyState,
  type DailyTask,
} from './dailyRules'

/** 今日やること・確定履歴の読み書き窓口。書き込み系の関数は、保存できたら true を返す */
export const DAILY_TASKS_KEY = 'dailyTasks'
export const DAILY_LOGS_KEY = 'dailyLogs'

export type DailyTaskInput = Omit<DailyTask, 'id' | 'createdAt' | 'updatedAt'>

const store = createPersistentStore<DailyState>(DAILY_TASKS_KEY, EMPTY_DAILY, isDailyState, upgradeDailyState)
const logStore = createPersistentStore<DailyLog[]>(DAILY_LOGS_KEY, [], isDailyLogs, upgradeDailyLogs)

export const useDailyState = () => useStore(store)

/** 新しい日が先頭 */
export const useDailyLogs = () => useStore(logStore)

const currentDate = () => dayOf(new Date())

/** 今あるタスクを履歴へ確定し、残すタスクだけを date の分として用意する */
function closeDay(state: DailyState, date: DailyState['date']): boolean {
  const now = new Date().toISOString()
  return commitAll([
    logStore.stage(addToLogs(logStore.latest(), state, now)),
    store.stage({ date, tasks: carryOver(state.tasks, now) }),
  ])
}

/** 朝10時を過ぎていたら前日分を確定する。履歴に保存できない間は、タスクを消さずに残す */
export function rollDailyTasks(): boolean {
  const state = store.latest()
  const today = currentDate()
  return !isStale(state, today) || closeDay(state, today)
}

/**
 * 10時を待たずに今日の分を確定する。日付は進めず、この後の追加分も同じ日の記録にまとまる。
 * log は確定した日の記録全体。確定するタスクがなかったときは null
 */
export function submitDailyTasks(): { saved: boolean; log: DailyLog | null } {
  const state = store.latest()
  // 開いたまま10時をまたいでいたら、押した時点で見えていた前日分だけを確定する
  const saved = isStale(state, currentDate()) ? rollDailyTasks() : closeDay(state, state.date)
  const log = saved && state.tasks.length > 0 ? logStore.get().find(({ date }) => date === state.date) : undefined
  return { saved, log: log ?? null }
}

/** タスクを書き換え、進捗の差分を紐づけたKPIへ同時に反映する。change が null を返すと削除する */
function changeTask(id: string, change: (task: DailyTask) => DailyTask | null): boolean {
  if (!rollDailyTasks() || !rollKpis()) return false
  const state = store.latest()
  const before = state.tasks.find((task) => task.id === id)
  if (!before) return true
  const now = new Date().toISOString()
  const changed = change(before)
  const after = changed && { ...changed, updatedAt: now }
  return commitAll([
    store.stage({ ...state, tasks: state.tasks.flatMap((task) => (task === before ? (after ?? []) : task)) }),
    stageKpis(reflectToKpis(latestKpis(), before, after, now)),
  ])
}

export const addDailyTask = (input: DailyTaskInput) =>
  rollDailyTasks() && store.update((state) => ({ ...state, tasks: [...state.tasks, newRecord(input)] }))

export const editDailyTask = (id: string, input: DailyTaskInput) =>
  changeTask(id, (task) => ({
    ...task,
    ...input,
    // 編集中に日付が替わっていても、前日の進捗を持ち込まない
    current: task.type === input.type ? task.current : 0,
  }))

export function setDailyTaskProgress(id: string, current: number): boolean {
  // 開いたまま10時をまたいでいたら、前日の進捗を元にした値なので日付の切替だけを行う
  if (isStale(store.latest(), currentDate())) return rollDailyTasks()
  return changeTask(id, (task) => ({ ...task, current }))
}

export const deleteDailyTask = (id: string) => changeTask(id, () => null)
