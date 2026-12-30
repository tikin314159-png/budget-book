import { Check, Minus, Repeat } from 'lucide-react'
import { Modal } from '../../../components/Modal'
import type { DateKey } from '../../../lib/date'
import { useDailyLogs } from './dailyRepository'

const DATE_FORMAT = new Intl.DateTimeFormat('ja-JP', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  weekday: 'short',
})

const formatDate = (date: DateKey) => DATE_FORMAT.format(new Date(`${date}T00:00:00`))

export function DailyLogModal({ onClose }: { onClose: () => void }) {
  const logs = useDailyLogs()

  return (
    <Modal title="これまでの記録" onClose={onClose}>
      {logs.length === 0 ? (
        <p className="text-sm text-muted">まだ記録はありません。朝10時を過ぎると、前日分がここに残ります。</p>
      ) : (
        <ol data-testid="daily-logs" className="flex max-h-[60dvh] flex-col gap-4 overflow-y-auto">
          {logs.map((log) => (
            <li key={log.id}>
              <h3 className="flex items-baseline justify-between border-b border-brass/40 pb-1 text-[13px]">
                {formatDate(log.date)}
                <span className="text-xs text-sakura tabular-nums">
                  {log.tasks.filter((task) => task.done).length} / {log.tasks.length}
                </span>
              </h3>
              <ul className="mt-1.5 flex flex-col gap-1.5">
                {log.tasks.map((task) => (
                  <li key={task.id} className={`flex items-start gap-2 text-[13px] ${task.done ? '' : 'text-muted'}`}>
                    {task.done ? (
                      <Check size={15} aria-label="完了" className="mt-0.5 shrink-0 text-sakura" />
                    ) : (
                      <Minus size={15} aria-label="未完了" className="mt-0.5 shrink-0" />
                    )}
                    <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{task.title}</span>
                    {task.routine && (
                      <Repeat size={12} aria-label="ルーティン" className="mt-1 shrink-0 text-muted" />
                    )}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
    </Modal>
  )
}
