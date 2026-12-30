import { useState, type FormEvent } from 'react'
import { Modal } from '../../../components/Modal'
import { Field, FIELD_CLASS, FormFooter } from '../components/form'
import type { GoalKind } from './goal'
import { goalText, saveGoals, useGoals } from './goalRepository'

const LABELS: Record<GoalKind, string> = {
  value: '左の言葉',
  value2: '右の言葉',
  thisYear: '今年の目標',
  threeYears: '3年後の姿',
  fiveYears: '5年後の姿',
}

const isValueKind = (kind: GoalKind) => kind === 'value' || kind === 'value2'

interface Props {
  title: string
  /** 1つのモーダルでまとめて編集する目標 */
  kinds: readonly GoalKind[]
  onClose: () => void
}

export function GoalEditModal({ title, kinds, onClose }: Props) {
  const goals = useGoals()
  const [texts, setTexts] = useState<Partial<Record<GoalKind, string>>>(() =>
    Object.fromEntries(kinds.map((kind) => [kind, goalText(goals, kind)])),
  )
  const [failed, setFailed] = useState(false)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = Object.fromEntries(Object.entries(texts).map(([kind, text]) => [kind, text.trim()]))
    if (saveGoals(trimmed)) onClose()
    else setFailed(true)
  }

  return (
    <Modal variant="sheet" title={title} onClose={onClose} closeOnBackdrop={false}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {kinds.map((kind) => {
          const props = {
            value: texts[kind],
            onChange: (event: { target: { value: string } }) => setTexts({ ...texts, [kind]: event.target.value }),
          }
          return (
            <Field key={kind} label={LABELS[kind]}>
              {(id) =>
                isValueKind(kind) ? (
                  <input id={id} autoComplete="off" {...props} className={`${FIELD_CLASS} h-11`} />
                ) : (
                  <textarea id={id} rows={6} {...props} className={`${FIELD_CLASS} block resize-none py-2.5`} />
                )
              }
            </Field>
          )
        })}
        <FormFooter canSave failed={failed} />
      </form>
    </Modal>
  )
}
