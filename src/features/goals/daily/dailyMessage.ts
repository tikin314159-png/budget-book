import { formatDay } from '../calendar'
import { TAG_CHIPS } from '../components/tagLabels'
import { averagePercent, formatProgress, isAchieved } from '../progress/progress'
import type { DailyLog, LoggedTask, TaskTag } from './dailyRules'

function taskLine(task: LoggedTask): string {
  const progress = task.type === 'check' ? '' : `（${formatProgress(task)}）`
  const chip = TAG_CHIPS[task.tag]
  return `・${task.title}${progress}${chip ? `［${chip.label}］` : ''}`
}

/** 確定した1日分の記録を、Discordで読みやすい文章にする */
export function dailyMessage({ date, tasks }: Pick<DailyLog, 'date' | 'tasks'>): string {
  const achieved = tasks.filter(isAchieved)
  const count = (tag: TaskTag) => achieved.filter((task) => task.tag === tag).length
  return [
    `🌸 **${formatDay(date)}の記録**`,
    `達成率 ${averagePercent(tasks)}%（全${tasks.length}件）`,
    '',
    `✅ **完了 ${achieved.length}件**（活用 ${count('exploit')}件・探索 ${count('explore')}件）`,
    ...achieved.map(taskLine),
    '',
    `⏳ **未完了 ${tasks.length - achieved.length}件**`,
  ].join('\n')
}
