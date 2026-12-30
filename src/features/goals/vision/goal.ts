import { isRecordsOf, type StoredRecord } from '../../../lib/record'

/** value と value2 はバリューランタンの左右の言葉 */
export const GOAL_KINDS = ['value', 'value2', 'thisYear', 'threeYears', 'fiveYears'] as const
export type GoalKind = (typeof GOAL_KINDS)[number]

/** 種類ごとに1件だけ持つ */
export interface Goal extends StoredRecord {
  kind: GoalKind
  text: string
}

/** 一度も編集していないときに表示する文章 */
export const INITIAL_TEXTS: Record<GoalKind, string> = {
  value: '自然との繋がり',
  value2: '究極の一',
  thisYear: '',
  threeYears: '',
  fiveYears: '',
}

export function isGoals(value: unknown): value is Goal[] {
  return isRecordsOf<Goal>(value, (goal) => GOAL_KINDS.includes(goal.kind) && typeof goal.text === 'string')
}
