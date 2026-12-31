import { isDateKey, type DateKey } from '../../../lib/date'
import { isRecordsOf, type StoredRecord } from '../../../lib/record'
import { isEnded, isMediumGoal, KPI_PERIODS, KPI_TAGS, type Kpi, type KpiPeriod } from '../kpi/kpi'
import { isAchieved, isProgress, type Progress } from '../progress/progress'

/**
 * 「今日やること」の確定・日付切替・KPI連動・実績集計の判定。
 * 画面にも保存にも依存しない関数だけを置く（後で GAS 側へ移植しやすくするため）。
 */

/** none は「なし（維持・雑用）」 */
export const TASK_TAGS = [...KPI_TAGS, 'none'] as const
export type TaskTag = (typeof TASK_TAGS)[number]

interface TaskFields extends Progress {
  title: string
  tag: TaskTag
  /** true なら毎日引き継ぐ */
  routine: boolean
}

export interface DailyTask extends TaskFields, StoredRecord {
  /** 進捗の増減を反映するKPI。紐づけないときは null */
  kpiIds: Record<KpiPeriod, string | null>
}

export interface DailyState {
  /** tasks がどの日の分か。まだ一度も使っていなければ null */
  date: DateKey | null
  tasks: DailyTask[]
}

export interface LoggedTask extends TaskFields {
  id: string
}

/** 確定した1日分の記録 */
export interface DailyLog extends StoredRecord {
  date: DateKey
  tasks: LoggedTask[]
}

export const EMPTY_DAILY: DailyState = { date: null, tasks: [] }

export const isStale = ({ date }: DailyState, today: DateKey) => date === null || date < today

const toLoggedTask = ({ id, title, type, current, target, unit, tag, routine }: DailyTask): LoggedTask => ({
  id,
  title,
  type,
  current,
  target,
  unit,
  tag,
  routine,
})

/** 確定後にもう一度行った分を足し合わせる。チェック型は、どちらかで完了していれば完了 */
function mergeTask(logged: LoggedTask, added: LoggedTask): LoggedTask {
  const current =
    added.type === 'check' ? Math.max(logged.current, added.current) : logged.current + added.current
  return { ...added, current }
}

/** その日のタスクを履歴へ加える。同じ日を何度確定しても、1日1件にまとまる */
export function addToLogs(logs: readonly DailyLog[], { date, tasks }: DailyState, now: string): DailyLog[] {
  if (date === null || tasks.length === 0) return [...logs]
  const added = tasks.map(toLoggedTask)
  const existing = logs.find((log) => log.date === date)
  const log: DailyLog = existing
    ? {
        ...existing,
        tasks: [
          ...existing.tasks.map((task) => {
            const again = added.find(({ id }) => id === task.id)
            return again ? mergeTask(task, again) : task
          }),
          ...added.filter(({ id }) => !existing.tasks.some((task) => task.id === id)),
        ],
        updatedAt: now,
      }
    : { id: `day-${date}`, date, tasks: added, createdAt: now, updatedAt: now }
  return [log, ...logs.filter((other) => other !== existing)].sort((a, b) => b.date.localeCompare(a.date))
}

/** 確定した後に残すタスク。ルーティンは進捗を0に戻し、単発は消す */
export const carryOver = (tasks: readonly DailyTask[], now: string): DailyTask[] =>
  tasks
    .filter((task) => task.routine)
    .map((task) => (task.current === 0 ? task : { ...task, current: 0, updatedAt: now }))

const contributionTo = (kpi: Kpi, task: DailyTask | null) =>
  task?.kpiIds[kpi.period] === kpi.id ? task.current : 0

/**
 * タスクの変更前後の差分を、紐づけた目標の現在値へ反映する。追加前・削除後は null を渡す。
 * 終了したミディアムゴールは、終了時の結果を残すため変えない。
 */
export function reflectToKpis(
  kpis: readonly Kpi[],
  before: DailyTask | null,
  after: DailyTask | null,
  now: string,
): Kpi[] {
  return kpis.map((kpi) => {
    if (isMediumGoal(kpi) && isEnded(kpi)) return kpi
    const delta = contributionTo(kpi, after) - contributionTo(kpi, before)
    if (delta === 0) return kpi
    // 小数の足し引きで出る端数を丸める
    const sum = Number((kpi.current + delta).toFixed(10))
    // KPIを手で0に戻した後にタスクを取り消しても、マイナスにはしない
    return { ...kpi, current: kpi.current < 0 ? sum : Math.max(0, sum), updatedAt: now }
  })
}

/** その月に達成したタスクの数。今日の未確定分も含める */
export function countResults(logs: readonly DailyLog[], state: DailyState, month: string) {
  const achieved = addToLogs(logs, state, '')
    .filter((log) => log.date.startsWith(month))
    .flatMap((log) => log.tasks)
    .filter(isAchieved)
  const count = (tag: TaskTag) => achieved.filter((task) => task.tag === tag).length
  return { exploit: count('exploit'), explore: count('explore') }
}

/** 完了か未完了かだけを持っていた頃（フェーズ3の最初の版）のタスクを、今の形に直す */
function upgradeTask(task: unknown): unknown {
  if (typeof task !== 'object' || task === null || 'type' in task || !('done' in task)) return task
  const { done, ...rest } = task
  if (typeof done !== 'boolean') return task
  return { ...rest, type: 'check', current: done ? 1 : 0, target: 1, unit: '', tag: 'none' }
}

const upgradeTasksIn = (holder: unknown, upgrade: (task: unknown) => unknown): unknown => {
  const tasks = (holder as { tasks?: unknown } | null)?.tasks
  return Array.isArray(tasks) ? { ...(holder as object), tasks: tasks.map(upgrade) } : holder
}

export const upgradeDailyState = (value: unknown) =>
  upgradeTasksIn(value, (task) => {
    const upgraded = upgradeTask(task)
    return upgraded === task ? task : { ...(upgraded as object), kpiIds: { week: null, month: null } }
  })

export const upgradeDailyLogs = (value: unknown) =>
  Array.isArray(value) ? value.map((log) => upgradeTasksIn(log, upgradeTask)) : value

const isTaskFields = (task: LoggedTask) =>
  typeof task?.id === 'string' &&
  typeof task.title === 'string' &&
  TASK_TAGS.includes(task.tag) &&
  typeof task.routine === 'boolean' &&
  isProgress(task)

const isKpiIds = (ids: DailyTask['kpiIds'] | null | undefined) =>
  KPI_PERIODS.every((period) => ids?.[period] === null || typeof ids?.[period] === 'string')

export function isDailyState(value: unknown): value is DailyState {
  const state = value as DailyState | null
  return (
    typeof state === 'object' &&
    state !== null &&
    (state.date === null || isDateKey(state.date)) &&
    isRecordsOf<DailyTask>(state.tasks, (task) => isTaskFields(task) && isKpiIds(task.kpiIds))
  )
}

export function isDailyLogs(value: unknown): value is DailyLog[] {
  return isRecordsOf<DailyLog>(
    value,
    (log) => isDateKey(log.date) && Array.isArray(log.tasks) && log.tasks.every(isTaskFields),
  )
}
