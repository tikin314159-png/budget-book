import { useLayoutEffect } from 'react'
import { useToday } from '../../lib/date'
import { DAY_START_HOUR } from './calendar'
import { rollDailyTasks } from './daily/dailyRepository'
import { rollKpis } from './kpi/kpiRepository'

/** どのタブを開いていても、朝10時を過ぎたら前日のタスクを確定し、週が替わっていればスモールゴールを0に戻す */
export function useGoalsRollover(): void {
  const today = useToday(DAY_START_HOUR)

  // 前の日や期間の内容が一瞬見えないよう、描画前に切り替える
  useLayoutEffect(() => {
    rollDailyTasks()
    rollKpis()
  }, [today])
}
