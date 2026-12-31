import { useState, type FormEvent } from 'react'
import { ChoiceField, Field, FIELD_CLASS, FormFooter } from '../../../components/form'
import { Modal } from '../../../components/Modal'
import { toDateKey } from '../../../lib/date'
import { dayOf } from '../calendar'
import { ENDED_STATUSES, type EndedStatus, type MediumGoal } from '../kpi/kpi'
import { endMediumGoal } from '../kpi/kpiRepository'
import { isAchieved } from '../progress/progress'
import { canEndOn, STATUS_LABELS } from './mediumGoalRules'

/** 達成または中止・軌道修正として終了し、理由と終了日を残す */
export function EndGoalModal({ goal, onClose }: { goal: MediumGoal; onClose: () => void }) {
  const [status, setStatus] = useState<EndedStatus>(isAchieved(goal) ? 'achieved' : 'stopped')
  const [endDate, setEndDate] = useState(() => dayOf(new Date()))
  const [reason, setReason] = useState(goal.endReason)
  const [failed, setFailed] = useState(false)

  // 朝10時までは前日の扱いだが、終了日には実際の今日も選べるようにする
  const today = toDateKey(new Date())
  const isDateOk = canEndOn(goal, endDate, today)
  const canSave = isDateOk && (status === 'achieved' || reason.trim() !== '')

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!canSave) return
    if (endMediumGoal(goal.id, { status, endDate, endReason: reason.trim() })) onClose()
    else setFailed(true)
  }

  return (
    <Modal title="終了・仕切り直す" onClose={onClose} closeOnBackdrop={false}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <p className="text-sm [overflow-wrap:anywhere]">{goal.title}</p>
        <ChoiceField
          label="結果"
          options={ENDED_STATUSES}
          labels={STATUS_LABELS}
          value={status}
          onChange={setStatus}
        />
        <Field label="終了日">
          {(id) => (
            <input
              id={id}
              type="date"
              max={today}
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
              className={`${FIELD_CLASS} h-10 scheme-dark`}
            />
          )}
        </Field>
        {!isDateOk && (
          <p role="alert" className="text-xs text-[#e59a95]">
            終了日は、開始日から今日までの日付にしてください。
          </p>
        )}
        <Field label={status === 'achieved' ? '理由・メモ（任意）' : '理由・メモ'}>
          {(id) => (
            <textarea
              id={id}
              rows={2}
              placeholder={status === 'achieved' ? '例：毎朝の30分が効いた' : '例：仕事が繁忙期に入り、時間が取れなくなった'}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className={`${FIELD_CLASS} block resize-none py-2`}
            />
          )}
        </Field>
        <p className="text-[11px] leading-normal text-muted">
          アーカイブへ移り、紐づけたタスクの進捗はこれ以降反映されなくなります。
        </p>
        <FormFooter submitLabel="アーカイブへ移す" canSave={canSave} failed={failed} />
      </form>
    </Modal>
  )
}
