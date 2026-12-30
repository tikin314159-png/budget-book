import { toDateKey } from '../../../lib/date'
import { createPersistentStore, useStore } from '../../../lib/persistentStore'
import { newRecord, patchRecord } from '../../../lib/record'
import {
  DAY_START_HOUR,
  EMPTY_DAILY,
  isDailyLogs,
  isDailyState,
  isStale,
  rollDay,
  type DailyLog,
  type DailyState,
  type DailyTask,
} from './dailyRules'

/** 今日やること・確定履歴の読み書き窓口。書き込み系の関数は、保存できたら true を返す */
export const DAILY_TASKS_KEY = 'dailyTasks'
export const DAILY_LOGS_KEY = 'dailyLogs'

export type DailyTaskInput = Pick<DailyTask, 'title' | 'routine'>

const store = createPersistentStore<DailyState>(DAILY_TASKS_KEY, EMPTY_DAILY, isDailyState)
const logStore = createPersistentStore<DailyLog[]>(DAILY_LOGS_KEY, [], isDailyLogs)

export const useDailyTasks = () => useStore(store).tasks

/** 新しい日が先頭 */
export const useDailyLogs = () => useStore(logStore)

const saveLog = (log: DailyLog) => logStore.update((logs) => [log, ...logs.filter(({ id }) => id !== log.id)])

/** 朝10時を過ぎていたら前日分を確定する。履歴に保存できない間は、タスクを消さずに残す */
export function rollDailyTasks(): boolean {
  const now = new Date()
  const today = toDateKey(now, DAY_START_HOUR)
  if (!isStale(store.get(), today)) return true

  const saved = store.update((current) => {
    // ブラウザの別タブが先に確定していた場合は何もしない
    if (!isStale(current, today)) return current
    const { state, log } = rollDay(current, today, now.toISOString())
    return !log || saveLog(log) ? state : current
  })
  return saved && !isStale(store.get(), today)
}

/** 開いたまま10時をまたいだ直後の操作が前日分に混ざらないよう、必ず先に日付を切り替える */
const updateTasks = (change: (tasks: DailyTask[]) => DailyTask[]) =>
  rollDailyTasks() && store.update((state) => ({ ...state, tasks: change(state.tasks) }))

export const addDailyTask = (input: DailyTaskInput) =>
  updateTasks((tasks) => [...tasks, newRecord({ ...input, done: false })])

export const editDailyTask = (id: string, input: DailyTaskInput) =>
  updateTasks((tasks) => patchRecord(tasks, id, input))

export const setDailyTaskDone = (id: string, done: boolean) => updateTasks((tasks) => patchRecord(tasks, id, { done }))

export const deleteDailyTask = (id: string) => updateTasks((tasks) => tasks.filter((task) => task.id !== id))
