import { createPersistentStore, useStore } from '../../../lib/persistentStore'
import { newRecord, patchRecord } from '../../../lib/record'
import { isGoals, type Goal, type GoalKind } from './goal'

/** 目標の読み書き窓口。書き込み系の関数は、保存できたら true を返す */
export const GOALS_KEY = 'goals'

const store = createPersistentStore<Goal[]>(GOALS_KEY, [], isGoals)

export const goalText = (goals: readonly Goal[], kind: GoalKind) =>
  goals.find((goal) => goal.kind === kind)?.text ?? ''

export const useGoals = () => useStore(store)

/** 渡した種類のうち、文章が変わったものだけを書き換える */
export function saveGoals(texts: Partial<Record<GoalKind, string>>): boolean {
  return store.update((current) =>
    (Object.entries(texts) as [GoalKind, string][]).reduce((goals, [kind, text]) => {
      const existing = goals.find((goal) => goal.kind === kind)
      if (!existing) return text ? [...goals, newRecord({ kind, text })] : goals
      return existing.text === text ? goals : patchRecord(goals, existing.id, { text })
    }, current),
  )
}
