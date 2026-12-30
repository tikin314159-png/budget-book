import { History, Plus, ScrollText, Send } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import { useToday, type DateKey } from '../../../lib/date'
import { DAY_START_HOUR } from '../calendar'
import { averagePercent } from '../progress/progress'
import { ProgressRow } from '../progress/ProgressRow'
import { useReports } from '../reports/reportRepository'
import { ReportsModal } from '../reports/ReportsModal'
import { DailyLogModal } from './DailyLogModal'
import { setDailyTaskProgress, submitDailyTasks, useDailyState } from './dailyRepository'
import type { DailyTask } from './dailyRules'
import { DailyTaskFormModal } from './DailyTaskFormModal'

type OpenModal = { name: 'form'; task?: DailyTask } | { name: 'log' } | { name: 'reports' }

const WEEKDAY_FORMAT = new Intl.DateTimeFormat('ja-JP', { weekday: 'short' })

function formatDay(date: DateKey): string {
  const [, month, day] = date.split('-').map(Number)
  return `${month}月${day}日（${WEEKDAY_FORMAT.format(new Date(`${date}T00:00:00`))}）`
}

export function DailySection() {
  const { tasks } = useDailyState()
  const today = useToday(DAY_START_HOUR)
  const hasUnreadReport = useReports().some((report) => report.readAt === null)
  const [modal, setModal] = useState<OpenModal | null>(null)
  const [message, setMessage] = useState<{ text: string; isError?: boolean } | null>(null)

  const handleProgress = (task: DailyTask, current: number) =>
    setMessage(
      setDailyTaskProgress(task.id, current) ? null : { text: '変更を保存できませんでした。', isError: true },
    )

  const handleSubmit = () => {
    if (tasks.length === 0) {
      setMessage({ text: '送信するタスクがまだありません。' })
      return
    }
    setMessage(
      submitDailyTasks()
        ? { text: '記録を送信しました。「履歴」から確認できます。' }
        : { text: '記録を保存できませんでした。タスクはそのまま残しています。', isError: true },
    )
  }

  return (
    <section aria-label="今日やること">
      <header>
        <h2 className="font-serif text-lg tracking-wider">今日やること</h2>
        <div className="flex items-center gap-2">
          <p className="min-w-0 flex-1 text-[11px] leading-snug text-muted">
            {formatDay(today)}分・翌朝{DAY_START_HOUR}:00まで
          </p>
          <span data-testid="daily-rate" className="text-base font-medium text-sakura tabular-nums">
            <span className="sr-only">達成率</span>
            {averagePercent(tasks)}%
          </span>
          <Button size="sm" onClick={() => setModal({ name: 'log' })}>
            <History size={14} strokeWidth={1.75} aria-hidden />
            履歴
          </Button>
          <Button size="sm" onClick={() => setModal({ name: 'reports' })} className="relative">
            <ScrollText size={14} strokeWidth={1.75} aria-hidden />
            月次レポート
            {hasUnreadReport && (
              <span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-sakura">
                <span className="sr-only">（未読あり）</span>
              </span>
            )}
          </Button>
        </div>
      </header>

      {tasks.length > 0 ? (
        <ul data-testid="daily-tasks" className="my-3 flex flex-col gap-1.5">
          {tasks.map((task) => (
            <ProgressRow
              key={task.id}
              item={task}
              onEdit={() => setModal({ name: 'form', task })}
              onChangeCurrent={(current) => handleProgress(task, current)}
            />
          ))}
        </ul>
      ) : (
        <p className="py-6 text-center text-xs text-muted">タスクはまだありません。下のボタンから追加できます。</p>
      )}

      {message && (
        <p
          role={message.isError ? 'alert' : 'status'}
          className={`mb-3 text-center text-xs ${message.isError ? 'text-[#e59a95]' : 'text-sakura'}`}
        >
          {message.text}
        </p>
      )}

      <div className="grid grid-cols-2 gap-2">
        <Button onClick={() => setModal({ name: 'form' })}>
          <Plus size={16} aria-hidden />
          タスク追加
        </Button>
        <Button variant="primary" onClick={handleSubmit}>
          <Send size={15} strokeWidth={1.75} aria-hidden />
          記録を送信（確定）
        </Button>
      </div>

      {modal?.name === 'form' && <DailyTaskFormModal task={modal.task} onClose={() => setModal(null)} />}
      {modal?.name === 'log' && <DailyLogModal onClose={() => setModal(null)} />}
      {modal?.name === 'reports' && <ReportsModal onClose={() => setModal(null)} />}
    </section>
  )
}
