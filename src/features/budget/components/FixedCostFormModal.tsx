import { useState, type FormEvent } from 'react'
import { ChoiceField, Field, FIELD_CLASS, FormFooter, SelectField } from '../../../components/form'
import { Modal } from '../../../components/Modal'
import { toDateKey } from '../../../lib/date'
import { BUSINESS, categoriesOf, DIVISIONS, METHODS, PERSONAL, type FixedCost } from '../data/finance'
import { addFixedCost, patchFixedCost, useFinance } from '../data/financeRepository'
import { rateFor } from '../data/financeRules'
import { parseAmount, yen } from './money'

const CURRENCIES = ['JPY', 'USD'] as const
const CURRENCY_LABELS = { JPY: '円建て', USD: 'ドル建て' }

interface Props {
  /** 省略すると新規追加になる */
  cost?: FixedCost
  onClose: () => void
}

export function FixedCostFormModal({ cost, onClose }: Props) {
  const { usdJpy } = useFinance()
  const [initialRate] = useState(() => rateFor(cost ?? { lastRate: null, lastRateDate: null }, usdJpy))
  const initialRateText = initialRate ? String(initialRate.rate) : ''

  const [name, setName] = useState(cost?.name ?? '')
  const [currency, setCurrency] = useState(cost?.currency ?? 'JPY')
  const [jpyText, setJpyText] = useState(cost?.currency === 'JPY' ? String(cost.amountJpy) : '')
  const [usdText, setUsdText] = useState(cost?.usdAmount ? String(cost.usdAmount) : '')
  const [rateText, setRateText] = useState(initialRateText)
  const [division, setDivision] = useState(cost?.division ?? PERSONAL)
  const [method, setMethod] = useState<string>(cost?.method ?? METHODS[0])
  const [dayText, setDayText] = useState(String(cost?.billingDay ?? 1))
  const [category, setCategory] = useState(cost?.category ?? categoriesOf(PERSONAL)[0])
  const [ratioText, setRatioText] = useState(String(cost?.businessRatio ?? 0))
  const [memo, setMemo] = useState(cost?.memo ?? '')
  const [failed, setFailed] = useState(false)

  const isUsd = currency === 'USD'
  const jpy = parseAmount(jpyText)
  const usd = parseAmount(usdText)
  const rate = parseAmount(rateText)
  const day = parseAmount(dayText)
  const ratio = parseAmount(ratioText)
  const amountOk = isUsd
    ? usd !== null && usd > 0 && (rateText.trim() === '' || (rate !== null && rate > 0))
    : jpy !== null && jpy > 0 && Number.isInteger(jpy)
  const dayOk = day !== null && Number.isInteger(day) && day >= 1 && day <= 31
  const ratioOk = ratio !== null && ratio >= 0 && ratio <= 100
  const canSave = name.trim() !== '' && amountOk && dayOk && ratioOk

  const changeDivision = (next: string) => {
    setDivision(next)
    setCategory(categoriesOf(next)[0])
    setRatioText(next === BUSINESS ? '100' : '0')
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!canSave) return
    // 手で直していないレートは、元の日付のまま残す
    const rateDate = rateText === initialRateText ? (initialRate?.date ?? null) : toDateKey(new Date())
    const input = {
      name: name.trim(),
      division,
      method,
      billingDay: day,
      category,
      memo: memo.trim(),
      businessRatio: ratio,
      currency,
      enabled: cost?.enabled ?? true,
      ...(isUsd
        ? {
            usdAmount: usd,
            lastRate: rate,
            lastRateDate: rate === null ? null : rateDate,
            amountJpy: Math.round((usd ?? 0) * (rate ?? 0)),
          }
        : { usdAmount: null, lastRate: null, lastRateDate: null, amountJpy: jpy ?? 0 }),
    }
    if (cost ? patchFixedCost(cost.id, input) : addFixedCost(input)) onClose()
    else setFailed(true)
  }

  const textInput = (value: string, onChange: (value: string) => void, inputMode?: 'numeric' | 'decimal') => (id: string) => (
    <input
      id={id}
      autoComplete="off"
      inputMode={inputMode}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={`${FIELD_CLASS} h-11`}
    />
  )

  return (
    <Modal title={cost ? '固定費を編集' : '固定費を追加'} onClose={onClose} closeOnBackdrop={false}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <Field label="項目名">{textInput(name, setName)}</Field>
        <ChoiceField
          label="通貨"
          options={CURRENCIES}
          labels={CURRENCY_LABELS}
          value={currency}
          onChange={setCurrency}
        />
        {isUsd ? (
          <div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="月額（ドル）">{textInput(usdText, setUsdText, 'decimal')}</Field>
              <Field label="レート（1ドル＝円）">{textInput(rateText, setRateText, 'decimal')}</Field>
            </div>
            <p className="mt-1 text-[11px] text-muted">
              {usd && rate ? `≈${yen(Math.round(usd * rate))}/月。` : ''}
              シートと同期すると、新しいレートに自動で更新されます。
            </p>
          </div>
        ) : (
          <Field label="月額（円）">{textInput(jpyText, setJpyText, 'numeric')}</Field>
        )}
        <div className="grid grid-cols-2 gap-3">
          <SelectField label="区分" options={DIVISIONS.expense} value={division} onChange={changeDivision} />
          <SelectField label="決済手段" options={METHODS} value={method} onChange={setMethod} />
          <Field label="毎月の引落日（1〜31）">{textInput(dayText, setDayText, 'numeric')}</Field>
          <SelectField label="カテゴリ" options={categoriesOf(division)} value={category} onChange={setCategory} />
        </div>
        <div>
          <Field label="事業按分率（%）">{textInput(ratioText, setRatioText, 'decimal')}</Field>
          <p className="mt-1 text-[11px] text-muted">控えとして残す値です。合計と明細は全額で数えます。</p>
        </div>
        <Field label="メモ">{textInput(memo, setMemo)}</Field>
        <FormFooter submitLabel={cost ? '保存する' : '追加する'} canSave={canSave} failed={failed} />
      </form>
    </Modal>
  )
}
