import { useState, type FormEvent } from 'react'
import { Field, FIELD_CLASS, FormFooter } from '../../../components/form'
import { Modal } from '../../../components/Modal'
import { setBaseBalance } from '../data/financeRepository'
import { parseAmount } from './money'

export function BalanceModal({ balance, onClose }: { balance: number | null; onClose: () => void }) {
  const [text, setText] = useState(balance === null ? '' : String(balance))
  const [failed, setFailed] = useState(false)
  const amount = parseAmount(text)
  const canSave = amount !== null && Number.isInteger(amount)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!canSave) return
    if (setBaseBalance(amount)) onClose()
    else setFailed(true)
  }

  return (
    <Modal title="基準残高を設定" onClose={onClose} closeOnBackdrop={false}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="SMTBネット銀行の残高（円）">
          {(id) => (
            <input
              id={id}
              data-autofocus
              inputMode="numeric"
              autoComplete="off"
              value={text}
              onChange={(event) => setText(event.target.value)}
              className={`${FIELD_CLASS} h-11`}
            />
          )}
        </Field>
        <FormFooter canSave={canSave} failed={failed} />
      </form>
    </Modal>
  )
}
