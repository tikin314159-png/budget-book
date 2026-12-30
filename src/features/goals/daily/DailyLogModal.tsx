import { Check, Minus, Repeat } from 'lucide-react'
import { Modal } from '../../../components/Modal'
import type { DateKey } from '../../../lib/date'
import { TAG_CHIPS } from '../components/tagLabels'
import { averagePercent, formatProgress, isAchieved } from '../progress/progress'
import { useDailyLogs } from './dailyRepository'
import type { LoggedTask } from './dailyRules'

const DATE_FORMAT = new Intl.DateTimeFormat('ja-JP', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  weekday: 'short',
})

const formatDate = (date: DateKey) => DATE_FORMAT.format(new Date(`${date}T00:00:00`))

function LogRow({ task }: { task: LoggedTask }) {
  const achieved = isAchieved(task)
  const chip = TAG_CHIPS[task.tag]
  return (
    <li className={`flex items-start gap-2 text-[13px] ${achieved ? '' : 'text-muted'}`}>
      {achieved ? (
        <Check size={15} aria-label="完了" className="mt-0.5 shrink-0 text-sakura" />
      ) : (
        <Minus size={15} aria-label="未完了" className="mt-0.5 shrink-0" />
      )}
      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{task.title}</span>
      {task.type !== 'check' && (
        <span className="mt-0.5 max-w-[45%] text-right text-[11px] [overflow-wrap:anywhere] text-muted tabular-nums">
          {formatProgress(task)}
        </span>
      )}
      {task.routine && <Repeat size={12} aria-label="ルーティン" className="mt-1 shrink-0 text-muted" />}
      {chip && (
        <span className={`mt-0.5 shrink-0 rounded-sm border px-1 text-[10px] leading-4 ${chip.className}`}>
          {chip.label}
        </span>
      )}
    </li>
  )
}

export function DailyLogModal({ onClose }: { onClose: () => void }) {
  const logs = useDailyLogs()

  return (
    <Modal variant="sheet" title="履歴" onClose={onClose}>
      {logs.length === 0 ? (
        <p className="text-[13px] leading-relaxed text-muted">
          まだ記録はありません。「記録を送信（確定）」を押すか、翌朝10時を過ぎると、ここに残ります。
        </p>
      ) : (
        <ol data-testid="daily-logs" className="flex max-h-[65dvh] flex-col gap-5 overflow-y-auto">
          {logs.map((log) => (
            <li key={log.id}>
              <h3 className="flex items-baseline justify-between border-b border-brass pb-1 text-[13px]">
                {formatDate(log.date)}
                <span className="text-sm font-medium text-sakura tabular-nums">{averagePercent(log.tasks)}%</span>
              </h3>
              <ul className="mt-2 flex flex-col gap-2">
                {log.tasks.map((task) => (
                  <LogRow key={task.id} task={task} />
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
    </Modal>
  )
}
