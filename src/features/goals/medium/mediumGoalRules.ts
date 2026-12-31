import { daysBetween, type DateKey } from '../../../lib/date'
import { isEnded, type EndedStatus, type MediumGoal, type MediumGoalInput, type MediumStatus } from '../kpi/kpi'

/**
 * ミディアムゴールの期限・終了・引き継ぎの判定。
 * 画面にも保存にも依存しない関数だけを置く（後で GAS 側へ移植しやすくするため）。
 */
export type EndedGoal = MediumGoal & { status: EndedStatus; endDate: DateKey }

export const STATUS_LABELS: Record<MediumStatus, string> = {
  active: '進行中',
  onHold: '保留',
  achieved: '達成',
  stopped: '中止・軌道修正',
}

export const isEndedGoal = (goal: MediumGoal): goal is EndedGoal => isEnded(goal)

/** 終了したものを、終了日の新しい順に並べる。month（'YYYY-MM'）を渡すと、その月に終了したものだけにする */
export const endedGoals = (goals: readonly MediumGoal[], month = ''): EndedGoal[] =>
  goals
    .filter(isEndedGoal)
    .filter(({ endDate }) => endDate.startsWith(month))
    .sort((a, b) => b.endDate.localeCompare(a.endDate))

export function dueText({ dueDate }: MediumGoal, today: DateKey): string {
  if (dueDate === null) return '期限なし'
  const days = daysBetween(today, dueDate)
  if (days < 0) return '期限切れ'
  return days === 0 ? '今日まで' : `あと${days}日`
}

/** 例：2026年12月1日〜12月31日。年が変わるときだけ、後ろにも年を付ける */
export function formatRange(start: DateKey, end: DateKey | null): string {
  const format = (date: DateKey, withYear: boolean) => {
    const [year, month, day] = date.split('-').map(Number)
    return `${withYear ? `${year}年` : ''}${month}月${day}日`
  }
  return `${format(start, true)}〜${end === null ? '' : format(end, start.slice(0, 4) !== end.slice(0, 4))}`
}

/** 終了日は今日までで、開始日より後。始まる前にやめた目標だけは、開始日より前でもよい */
export const canEndOn = ({ startDate }: MediumGoal, endDate: DateKey, today: DateKey) =>
  endDate !== '' && endDate <= today && (endDate >= startDate || startDate > today)

/** 中止した目標の内容を引き継いだ、新しい目標の下書き。進捗は0から、期限は決め直す */
export function successorOf(goal: MediumGoal, today: DateKey): MediumGoalInput {
  const { title, tag, type, target, unit, note, endReason } = goal
  return {
    title,
    tag,
    type,
    target,
    unit,
    current: 0,
    startDate: today,
    dueDate: null,
    note: [note, endReason && `前回の振り返り：${endReason}`].filter(Boolean).join('\n'),
  }
}
