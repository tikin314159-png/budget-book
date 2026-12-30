import { isRecordsOf, type StoredRecord } from '../../../lib/record'

/** value はバリューランタンに灯す言葉 */
export const GOAL_KINDS = ['value', 'thisYear', 'threeYears', 'fiveYears'] as const
export type GoalKind = (typeof GOAL_KINDS)[number]

/** 種類ごとに1件だけ持つ */
export interface Goal extends StoredRecord {
  kind: GoalKind
  text: string
}

export function isGoals(value: unknown): value is Goal[] {
  return isRecordsOf<Goal>(value, (goal) => GOAL_KINDS.includes(goal.kind) && typeof goal.text === 'string')
}
