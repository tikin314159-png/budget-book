import { isDateKey, type DateKey } from '../../../lib/date'
import { isRecordsOf, type StoredRecord } from '../../../lib/record'

/**
 * 「今日やること」の日付切替の判定。
 * 画面にも保存にも依存しない関数だけを置く（後で GAS 側へ移植しやすくするため）。
 */

/** 朝10時までは前日の続きとして扱う */
export const DAY_START_HOUR = 10

export interface DailyTask extends StoredRecord {
  title: string
  /** true なら毎日引き継ぐ */
  routine: boolean
  done: boolean
}

export interface DailyState {
  /** tasks がどの日の分か。まだ一度も使っていなければ null */
  date: DateKey | null
  tasks: DailyTask[]
}

/** 確定した1日分の記録 */
export interface DailyLog extends StoredRecord {
  date: DateKey
  tasks: Pick<DailyTask, 'id' | 'title' | 'routine' | 'done'>[]
}

export const EMPTY_DAILY: DailyState = { date: null, tasks: [] }

export const isStale = ({ date }: DailyState, today: DateKey) => date === null || date < today

/** 前日までの分を確定し、today の分を用意する。記録するタスクがなければ log は null */
export function rollDay(
  { date, tasks }: DailyState,
  today: DateKey,
  now: string,
): { state: DailyState; log: DailyLog | null } {
  return {
    state: {
      date: today,
      tasks: tasks
        .filter((task) => task.routine)
        .map((task) => (task.done ? { ...task, done: false, updatedAt: now } : task)),
    },
    log:
      date === null || tasks.length === 0
        ? null
        : {
            // 日付から決まる id にして、同じ日を二重に記録しないようにする
            id: `day-${date}`,
            date,
            tasks: tasks.map(({ id, title, routine, done }) => ({ id, title, routine, done })),
            createdAt: now,
            updatedAt: now,
          },
  }
}

const isTaskFields = (task: DailyLog['tasks'][number]) =>
  typeof task?.id === 'string' &&
  typeof task.title === 'string' &&
  typeof task.routine === 'boolean' &&
  typeof task.done === 'boolean'

export function isDailyState(value: unknown): value is DailyState {
  const state = value as DailyState | null
  return (
    typeof state === 'object' &&
    state !== null &&
    (state.date === null || isDateKey(state.date)) &&
    isRecordsOf<DailyTask>(state.tasks, isTaskFields)
  )
}

export function isDailyLogs(value: unknown): value is DailyLog[] {
  return isRecordsOf<DailyLog>(
    value,
    (log) => isDateKey(log.date) && Array.isArray(log.tasks) && log.tasks.every(isTaskFields),
  )
}
