import { useState } from 'react'
import type { Progress, ProgressType } from './progress'
import { INITIAL_TARGETS } from './progressLabels'

/** 測り方・目標・単位の入力状態。測り方を選び直すと、その型の初期値を入れる */
export function useProgressFields(saved?: Progress) {
  const [type, setType] = useState<ProgressType>(saved?.type ?? 'check')
  const initialFor = (next: ProgressType) =>
    saved?.type === next && next !== 'check'
      ? { target: String(saved.target), unit: saved.unit }
      : INITIAL_TARGETS[next]
  const [{ target, unit }, setGoal] = useState(() => initialFor(type))

  return {
    type,
    target,
    unit,
    changeType: (next: ProgressType) => {
      setType(next)
      setGoal(initialFor(next))
    },
    setTarget: (next: string) => setGoal({ target: next, unit }),
    setUnit: (next: string) => setGoal({ target, unit: next }),
  }
}

export type ProgressFieldsState = ReturnType<typeof useProgressFields>
