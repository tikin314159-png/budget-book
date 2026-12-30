import { useState, type FormEvent } from 'react'
import { Modal } from '../../../components/Modal'
import { Field, FIELD_CLASS, FormFooter } from '../components/form'
import type { GoalKind } from './goal'
import { goalText, saveGoals, useGoals } from './goalRepository'

const LABELS: Record<GoalKind, string> = {
  value: '大切にしている価値観',
  thisYear: '今年の目標',
  threeYears: '3年後',
  fiveYears: '5年後',
}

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
    <Modal title={title} onClose={onClose} closeOnBackdrop={false}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {kinds.map((kind) => (
          <Field key={kind} label={LABELS[kind]}>
            {(id) => (
              <textarea
                id={id}
                rows={kind === 'value' ? 2 : 5}
                value={texts[kind]}
                onChange={(event) => setTexts({ ...texts, [kind]: event.target.value })}
                className={`${FIELD_CLASS} block resize-none`}
              />
            )}
          </Field>
        ))}
        <FormFooter canSave failed={failed} />
      </form>
    </Modal>
  )
}
