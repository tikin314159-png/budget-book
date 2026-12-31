import { useState, type FormEvent } from 'react'
import { Button } from '../../../components/Button'
import { Field, FIELD_CLASS, FormFooter } from '../../../components/form'
import { Modal } from '../../../components/Modal'
import { isDateKey } from '../../../lib/date'
import { dayOf } from '../calendar'
import { GoalFields, useGoalFields } from '../kpi/GoalFields'
import type { MediumGoal, MediumGoalInput } from '../kpi/kpi'
import { addMediumGoal, deleteKpi, editMediumGoal } from '../kpi/kpiRepository'

interface Props {
  /** 省略すると新規追加になる */
  goal?: MediumGoal
  /** 新規追加のとき、あらかじめ入れておく内容 */
  draft?: MediumGoalInput
  onSaved?: () => void
  onClose: () => void
}

export function MediumGoalFormModal({ goal, draft, onSaved, onClose }: Props) {
  const initial = goal ?? draft
  const fields = useGoalFields(initial)
  const [startDate, setStartDate] = useState(() => initial?.startDate ?? dayOf(new Date()))
  const [dueDate, setDueDate] = useState(initial?.dueDate ?? '')
  const [note, setNote] = useState(initial?.note ?? '')
  const [failed, setFailed] = useState(false)

  const isReversed = dueDate !== '' && dueDate < startDate
  const input: MediumGoalInput | null =
    fields.input && isDateKey(startDate) && !isReversed
      ? { ...fields.input, startDate, dueDate: dueDate || null, note: note.trim() }
      : null

  const finish = (saved: boolean) => {
    if (!saved) {
      setFailed(true)
      return
    }
    onSaved?.()
    onClose()
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (input) finish(goal ? editMediumGoal(goal.id, input) : addMediumGoal(input))
  }

  return (
    <Modal title={goal ? 'ミディアムゴール編集' : 'ミディアムゴール追加'} onClose={onClose} closeOnBackdrop={false}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <GoalFields state={fields} placeholder="例：作品を1つ公開する" autoFocus={!initial}>
          <Field label="開始日">
            {(id) => (
              <input
                id={id}
                type="date"
                max="9999-12-31"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                className={`${FIELD_CLASS} h-10 scheme-dark`}
              />
            )}
          </Field>
          <Field label="目標期限（任意）">
            {(id) => (
              <div className="flex gap-2">
                <input
                  id={id}
                  type="date"
                  max="9999-12-31"
                  value={dueDate}
                  onChange={(event) => setDueDate(event.target.value)}
                  className={`${FIELD_CLASS} h-10 min-w-0 flex-1 scheme-dark`}
                />
                <Button size="sm" disabled={!dueDate} onClick={() => setDueDate('')} className="shrink-0">
                  なし
                </Button>
              </div>
            )}
          </Field>
          {isReversed && (
            <p role="alert" className="text-xs text-[#e59a95]">
              目標期限は、開始日以降の日付にしてください。
            </p>
          )}
        </GoalFields>
        <Field label="メモ（任意）">
          {(id) => (
            <textarea
              id={id}
              rows={2}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className={`${FIELD_CLASS} block resize-none py-2`}
            />
          )}
        </Field>
        <FormFooter
          submitLabel={goal ? '保存する' : '追加する'}
          canSave={input !== null}
          failed={failed}
          onDelete={goal && (() => finish(deleteKpi(goal.id)))}
          deleteNote="記録を残したいときは「終了・仕切り直す」を使ってください。"
        />
      </form>
    </Modal>
  )
}
