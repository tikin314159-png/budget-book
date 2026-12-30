import { useState, type FormEvent } from 'react'
import { Modal } from '../../../components/Modal'
import { Field, FIELD_CLASS, FormFooter } from '../components/form'
import { addDailyTask, deleteDailyTask, editDailyTask } from './dailyRepository'
import type { DailyTask } from './dailyRules'

interface Props {
  /** 省略すると新規追加になる */
  task?: DailyTask
  onClose: () => void
}

export function DailyTaskFormModal({ task, onClose }: Props) {
  const [title, setTitle] = useState(task?.title ?? '')
  const [routine, setRoutine] = useState(task?.routine ?? false)
  const [failed, setFailed] = useState(false)

  const finish = (saved: boolean) => {
    if (saved) onClose()
    else setFailed(true)
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const input = { title: title.trim(), routine }
    if (input.title) finish(task ? editDailyTask(task.id, input) : addDailyTask(input))
  }

  return (
    <Modal title={task ? 'やることを編集' : 'やることを追加'} onClose={onClose} closeOnBackdrop={false}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="内容">
          {(id) => (
            <input
              id={id}
              data-autofocus={task ? undefined : ''}
              autoComplete="off"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className={`${FIELD_CLASS} h-11`}
            />
          )}
        </Field>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
          <input
            type="checkbox"
            role="switch"
            checked={routine}
            onChange={(event) => setRoutine(event.target.checked)}
            className="peer sr-only"
          />
          <span
            aria-hidden
            className="flex h-6 w-11 shrink-0 items-center rounded-full border border-brass/70 bg-ink px-0.5 peer-checked:justify-end peer-checked:border-sakura peer-checked:bg-sakura/25 peer-focus-visible:outline-2 peer-focus-visible:outline-sakura"
          >
            <span className="size-4 rounded-full bg-parchment" />
          </span>
          毎日引き継ぐ（ルーティン）
        </label>
        <FormFooter
          canSave={title.trim() !== ''}
          failed={failed}
          onDelete={task && (() => finish(deleteDailyTask(task.id)))}
        />
      </form>
    </Modal>
  )
}
