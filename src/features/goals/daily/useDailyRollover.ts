import { useLayoutEffect } from 'react'
import { useToday } from '../../../lib/date'
import { rollDailyTasks } from './dailyRepository'
import { DAY_START_HOUR } from './dailyRules'

/** どのタブを開いていても、アプリを開いたとき・朝10時を過ぎたときに前日分を確定する */
export function useDailyRollover(): void {
  const today = useToday(DAY_START_HOUR)

  // 前日のタスクが一瞬見えないよう、描画前に切り替える
  useLayoutEffect(() => {
    rollDailyTasks()
  }, [today])
}
