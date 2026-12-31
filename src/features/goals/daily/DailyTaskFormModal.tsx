import { ChevronDown } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { ChoiceField, Field, FIELD_CLASS, FormFooter } from '../../../components/form'
import { Modal } from '../../../components/Modal'
import { isEnded, isMediumGoal, type Kpi, type KpiPeriod } from '../kpi/kpi'
import { useKpis } from '../kpi/kpiRepository'
import { buildProgress } from '../progress/progress'
import { ProgressFields } from '../progress/ProgressFields'
import { useProgressFields } from '../progress/useProgressFields'
import { addDailyTask, deleteDailyTask, editDailyTask } from './dailyRepository'
import { TASK_TAGS, type DailyTask, type TaskTag } from './dailyRules'

const TAG_LABELS: Record<TaskTag, string> = {
  exploit: '活用（本命）',
  explore: '探索（実験）',
  none: 'なし（維持・雑用）',
}

interface KpiSelectProps {
  label: string
  kpis: readonly Kpi[]
  value: string | null
  onChange: (id: string | null) => void
}

function KpiSelect({ label, kpis, value, onChange }: KpiSelectProps) {
  return (
    <Field label={label}>
      {(id) => (
        <div className="relative">
          <select
            id={id}
            value={value ?? ''}
            onChange={(event) => onChange(event.target.value || null)}
            className={`${FIELD_CLASS} h-10 appearance-none truncate pr-9`}
          >
            <option value="">紐づけない</option>
            {kpis.map((kpi) => (
              <option key={kpi.id} value={kpi.id}>
                {kpi.title}
              </option>
            ))}
          </select>
          <ChevronDown
            size={16}
            aria-hidden
            className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2"
          />
        </div>
      )}
    </Field>
  )
}

function RoutineSwitch({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  const noteId = useId()
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-md border border-brass bg-ink px-3.5 py-2.5">
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-medium">毎日引き継ぐ（ルーティン）</span>
        <span id={noteId} className="mt-0.5 block text-[11px] leading-normal text-muted">
          記録を送信した後も、進捗を0に戻して翌日のリストに残ります。
        </span>
      </span>
      <input
        type="checkbox"
        role="switch"
        aria-label="毎日引き継ぐ（ルーティン）"
        aria-describedby={noteId}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className="flex h-7 w-12 shrink-0 items-center rounded-full border border-brass bg-parchment/10 px-[3px] peer-checked:justify-end peer-checked:border-sakura peer-checked:bg-sakura/70 peer-focus-visible:outline-3 peer-focus-visible:outline-sakura/40"
      >
        <span className={`size-5 rounded-full ${checked ? 'bg-parchment' : 'bg-muted'}`} />
      </span>
    </label>
  )
}

interface Props {
  /** 省略すると新規追加になる */
  task?: DailyTask
  onClose: () => void
}

export function DailyTaskFormModal({ task, onClose }: Props) {
  const kpis = useKpis()
  /** 終了したミディアムゴールは選べない */
  const kpisOf = (period: KpiPeriod) =>
    kpis.filter((kpi) => kpi.period === period && !(isMediumGoal(kpi) && isEnded(kpi)))
  /** 紐づけ先が削除されていたり、終了していたりすれば「紐づけない」に戻す */
  const linkedId = (period: KpiPeriod) =>
    kpisOf(period).find((kpi) => kpi.id === task?.kpiIds[period])?.id ?? null

  const [title, setTitle] = useState(task?.title ?? '')
  const [tag, setTag] = useState<TaskTag>(task?.tag ?? 'exploit')
  const [routine, setRoutine] = useState(task?.routine ?? false)
  const [kpiIds, setKpiIds] = useState(() => ({ week: linkedId('week'), month: linkedId('month') }))
  const fields = useProgressFields(task)
  const [failed, setFailed] = useState(false)

  // KPIタイプを変えたら、進捗は0から数え直す
  const current = task?.type === fields.type ? task.current : 0
  const progress = buildProgress(fields.type, current, fields.target, fields.unit)
  const input = title.trim() && progress ? { title: title.trim(), tag, routine, kpiIds, ...progress } : null

  const finish = (saved: boolean) => {
    if (saved) onClose()
    else setFailed(true)
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (input) finish(task ? editDailyTask(task.id, input) : addDailyTask(input))
  }

  return (
    <Modal title={task ? 'タスク編集' : 'タスク追加'} onClose={onClose} closeOnBackdrop={false}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <Field label="タイトル">
          {(id) => (
            <input
              id={id}
              data-autofocus={task ? undefined : ''}
              autoComplete="off"
              placeholder="例：30分歩く"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className={`${FIELD_CLASS} h-10`}
            />
          )}
        </Field>
        <ProgressFields state={fields} />
        <ChoiceField label="区分" options={TASK_TAGS} labels={TAG_LABELS} value={tag} onChange={setTag} />
        <RoutineSwitch checked={routine} onChange={setRoutine} />
        <KpiSelect
          label="紐づけるスモールゴール（任意）"
          kpis={kpisOf('week')}
          value={kpiIds.week}
          onChange={(week) => setKpiIds({ ...kpiIds, week })}
        />
        <div>
          <KpiSelect
            label="紐づけるミディアムゴール（任意）"
            kpis={kpisOf('month')}
            value={kpiIds.month}
            onChange={(month) => setKpiIds({ ...kpiIds, month })}
          />
          <p className="mt-1.5 text-[11px] leading-normal text-muted">
            進捗の増減分が、紐づけた目標の現在値へその都度反映されます。両方選ぶと両方に反映されます。
          </p>
        </div>
        <FormFooter
          submitLabel={task ? '保存する' : '追加する'}
          canSave={input !== null}
          failed={failed}
          onDelete={task && (() => finish(deleteDailyTask(task.id)))}
          deleteNote={
            task && task.current !== 0 && (linkedId('week') || linkedId('month'))
              ? '紐づけた目標に反映した分も取り消されます。'
              : undefined
          }
        />
      </form>
    </Modal>
  )
}
