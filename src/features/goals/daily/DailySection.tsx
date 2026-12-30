import { History, Plus, Repeat } from 'lucide-react'
import { useState } from 'react'
import { useToday } from '../../../lib/date'
import { CheckBox } from '../components/CheckBox'
import { EmptyNote, Section, SMALL_BUTTON_CLASS } from '../components/Section'
import { DailyLogModal } from './DailyLogModal'
import { setDailyTaskDone, useDailyTasks } from './dailyRepository'
import { DAY_START_HOUR, type DailyTask } from './dailyRules'
import { DailyTaskFormModal } from './DailyTaskFormModal'

export function DailySection({ onSaved }: { onSaved: (saved: boolean) => void }) {
  const tasks = useDailyTasks()
  const [, month, day] = useToday(DAY_START_HOUR).split('-').map(Number)
  const [form, setForm] = useState<{ task?: DailyTask } | null>(null)
  const [logOpen, setLogOpen] = useState(false)

  return (
    <Section
      title="今日やること"
      note={`${month}/${day}分`}
      actions={
        <>
          <button
            type="button"
            aria-label="これまでの記録を見る"
            onClick={() => setLogOpen(true)}
            className={SMALL_BUTTON_CLASS}
          >
            <History size={14} aria-hidden />
            記録
          </button>
          <button
            type="button"
            aria-label="今日やることを追加"
            onClick={() => setForm({})}
            className={SMALL_BUTTON_CLASS}
          >
            <Plus size={14} aria-hidden />
            追加
          </button>
        </>
      }
    >
      {tasks.length > 0 ? (
        <ul className="divide-y divide-brass/25 rounded border border-brass/45 bg-panel">
          {tasks.map((task) => (
            <li key={task.id} className="flex items-center">
              <CheckBox
                label={task.title}
                checked={task.done}
                onChange={(done) => onSaved(setDailyTaskDone(task.id, done))}
              />
              <button
                type="button"
                aria-label={`編集：${task.title}`}
                onClick={() => setForm({ task })}
                className="flex min-h-11 min-w-0 flex-1 items-center gap-2 py-2 pr-3 text-left"
              >
                <span
                  className={`min-w-0 flex-1 text-[13px] leading-5 [overflow-wrap:anywhere] ${task.done ? 'text-muted line-through' : ''}`}
                >
                  {task.title}
                </span>
                {task.routine && <Repeat size={13} aria-label="ルーティン" className="shrink-0 text-muted" />}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyNote>今日やることはまだありません。</EmptyNote>
      )}
      {form && <DailyTaskFormModal task={form.task} onClose={() => setForm(null)} />}
      {logOpen && <DailyLogModal onClose={() => setLogOpen(false)} />}
    </Section>
  )
}
