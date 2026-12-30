import { useState, type FormEvent } from 'react'
import { Field, FIELD_CLASS, FormFooter, SelectField } from '../../../components/form'
import { categoriesOf, DIVISIONS, METHODS, type TransactionInput, type TransactionType } from '../data/finance'
import { parseAmount } from './money'

const TYPES: readonly { type: TransactionType; label: string }[] = [
  { type: 'expense', label: '支出' },
  { type: 'income', label: '収入' },
]

interface Props {
  /** amount が 0 のときは、金額欄を空で始める */
  initial: TransactionInput
  submitLabel: string
  /** 保存できたら true を返す */
  onSave: (input: TransactionInput) => boolean
}

/** 明細の入力欄。新しい記録と編集の両方で使う */
export function TransactionForm({ initial, submitLabel, onSave }: Props) {
  const [input, setInput] = useState(initial)
  const [amountText, setAmountText] = useState(initial.amount === 0 ? '' : String(initial.amount))
  const [failed, setFailed] = useState(false)

  const change = (patch: Partial<TransactionInput>) => setInput((current) => ({ ...current, ...patch }))
  const changeDivision = (division: string) => change({ division, category: categoriesOf(division)[0] })
  const changeType = (type: TransactionType) => {
    if (type === input.type) return
    change({ type })
    changeDivision(DIVISIONS[type][0])
  }

  const amount = parseAmount(amountText)
  const canSave = input.date !== '' && amount !== null && Number.isInteger(amount) && amount > 0

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!canSave) return
    setFailed(!onSave({ ...input, amount, merchant: input.merchant.trim(), memo: input.memo.trim() }))
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div role="group" aria-label="種別" className="grid grid-cols-2 gap-2">
        {TYPES.map(({ type, label }) => (
          <button
            key={type}
            type="button"
            aria-pressed={type === input.type}
            onClick={() => changeType(type)}
            className={`h-11 rounded-md border font-medium ${
              type === input.type ? 'border-sakura bg-sakura text-plum' : 'border-brass bg-ink text-muted'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="日付">
          {(id) => (
            <input
              id={id}
              type="date"
              max="9999-12-31"
              value={input.date}
              onChange={(event) => change({ date: event.target.value })}
              className={`${FIELD_CLASS} h-11 px-2 scheme-dark`}
            />
          )}
        </Field>
        <Field label="金額（円）">
          {(id) => (
            <input
              id={id}
              inputMode="numeric"
              autoComplete="off"
              placeholder="0"
              value={amountText}
              onChange={(event) => setAmountText(event.target.value)}
              className={`${FIELD_CLASS} h-11`}
            />
          )}
        </Field>
        <SelectField label="決済手段" options={METHODS} value={input.method} onChange={(method) => change({ method })} />
        <SelectField label="区分" options={DIVISIONS[input.type]} value={input.division} onChange={changeDivision} />
      </div>
      <SelectField
        label="カテゴリ"
        options={categoriesOf(input.division)}
        value={input.category}
        onChange={(category) => change({ category })}
      />
      <Field label="店名・内容">
        {(id) => (
          <input
            id={id}
            placeholder="例：スーパー"
            value={input.merchant}
            onChange={(event) => change({ merchant: event.target.value })}
            className={`${FIELD_CLASS} h-11`}
          />
        )}
      </Field>
      <Field label="メモ">
        {(id) => (
          <input
            id={id}
            value={input.memo}
            onChange={(event) => change({ memo: event.target.value })}
            className={`${FIELD_CLASS} h-11`}
          />
        )}
      </Field>
      <FormFooter submitLabel={submitLabel} canSave={canSave} failed={failed} />
    </form>
  )
}
