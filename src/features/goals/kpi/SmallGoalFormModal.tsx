import { useState, type FormEvent } from 'react'
import { FormFooter } from '../../../components/form'
import { Modal } from '../../../components/Modal'
import { GoalFields, useGoalFields } from './GoalFields'
import type { SmallGoal } from './kpi'
import { addSmallGoal, deleteKpi, editSmallGoal } from './kpiRepository'

interface Props {
  /** 省略すると新規追加になる */
  goal?: SmallGoal
  onClose: () => void
}

export function SmallGoalFormModal({ goal, onClose }: Props) {
  const fields = useGoalFields(goal)
  const { input } = fields
  const [failed, setFailed] = useState(false)

  const finish = (saved: boolean) => {
    if (saved) onClose()
    else setFailed(true)
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (input) finish(goal ? editSmallGoal(goal, input) : addSmallGoal(input))
  }

  return (
    <Modal title={goal ? 'スモールゴール編集' : 'スモールゴール追加'} onClose={onClose} closeOnBackdrop={false}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <GoalFields state={fields} placeholder="例：3回運動する" autoFocus={!goal} />
        <FormFooter
          submitLabel={goal ? '保存する' : '追加する'}
          canSave={input !== null}
          failed={failed}
          onDelete={goal && (() => finish(deleteKpi(goal.id)))}
        />
      </form>
    </Modal>
  )
}
