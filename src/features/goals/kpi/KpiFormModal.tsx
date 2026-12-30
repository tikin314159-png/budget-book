import { useState, type FormEvent } from 'react'
import { Modal } from '../../../components/Modal'
import { ChoiceField, Field, FIELD_CLASS, FormFooter } from '../components/form'
import { KPI_PERIODS, KPI_TAGS, KPI_TYPES, parseAmount, type Kpi, type KpiInput, type KpiPeriod } from './kpi'
import { KPI_PERIOD_LABELS, KPI_TAG_LABELS, KPI_TYPE_LABELS } from './kpiLabels'
import { addKpi, deleteKpi, editKpi } from './kpiRepository'

interface Props {
  period: KpiPeriod
  /** 省略すると新規追加になる */
  kpi?: Kpi
  onClose: () => void
}

export function KpiFormModal({ period: initialPeriod, kpi, onClose }: Props) {
  const [title, setTitle] = useState(kpi?.title ?? '')
  const [period, setPeriod] = useState(kpi?.period ?? initialPeriod)
  const [type, setType] = useState(kpi?.type ?? 'check')
  const [tag, setTag] = useState(kpi?.tag ?? 'exploit')
  const measured = kpi && kpi.type !== 'check' ? kpi : undefined
  const [target, setTarget] = useState(measured ? String(measured.target) : '')
  const [current, setCurrent] = useState(measured ? String(measured.current) : '0')
  const [unit, setUnit] = useState(measured?.unit ?? '')
  const [failed, setFailed] = useState(false)

  const buildInput = (): KpiInput | null => {
    const base = { period, title: title.trim(), type, tag }
    if (!base.title) return null
    // 別の型から切り替えたときは、前の型の数値を「完了」と読み替えず未完了から始める
    if (type === 'check') return { ...base, current: kpi?.type === 'check' ? kpi.current : 0, target: 1, unit: '' }

    const targetAmount = parseAmount(target)
    const currentAmount = parseAmount(current)
    if (targetAmount === null || targetAmount <= 0 || currentAmount === null) return null
    if (type === 'count' && !(Number.isInteger(targetAmount) && Number.isInteger(currentAmount) && currentAmount >= 0)) {
      return null
    }
    return { ...base, current: currentAmount, target: targetAmount, unit: unit.trim() }
  }
  const input = buildInput()

  const finish = (saved: boolean) => {
    if (saved) onClose()
    else setFailed(true)
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (input) finish(kpi ? editKpi(kpi.id, input) : addKpi(input))
  }

  return (
    <Modal title={kpi ? 'KPIを編集' : 'KPIを追加'} onClose={onClose} closeOnBackdrop={false}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <Field label="内容">
          {(id) => (
            <input
              id={id}
              data-autofocus={kpi ? undefined : ''}
              autoComplete="off"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className={`${FIELD_CLASS} h-11`}
            />
          )}
        </Field>
        <ChoiceField label="期間" options={KPI_PERIODS} labels={KPI_PERIOD_LABELS} value={period} onChange={setPeriod} />
        <ChoiceField label="測り方" options={KPI_TYPES} labels={KPI_TYPE_LABELS} value={type} onChange={setType} />
        {type !== 'check' && (
          <div className="grid grid-cols-[1fr_1fr_4.5rem] gap-2">
            <Field label="現在">
              {(id) => (
                <input
                  id={id}
                  inputMode="decimal"
                  autoComplete="off"
                  value={current}
                  onChange={(event) => setCurrent(event.target.value)}
                  className={`${FIELD_CLASS} h-11`}
                />
              )}
            </Field>
            <Field label="目標">
              {(id) => (
                <input
                  id={id}
                  inputMode="decimal"
                  autoComplete="off"
                  value={target}
                  onChange={(event) => setTarget(event.target.value)}
                  className={`${FIELD_CLASS} h-11`}
                />
              )}
            </Field>
            <Field label="単位">
              {(id) => (
                <input
                  id={id}
                  autoComplete="off"
                  placeholder={type === 'count' ? '回' : '円'}
                  value={unit}
                  onChange={(event) => setUnit(event.target.value)}
                  className={`${FIELD_CLASS} h-11 placeholder:text-muted/60`}
                />
              )}
            </Field>
          </div>
        )}
        <ChoiceField label="タグ" options={KPI_TAGS} labels={KPI_TAG_LABELS} value={tag} onChange={setTag} />
        <FormFooter
          canSave={input !== null}
          failed={failed}
          onDelete={kpi && (() => finish(deleteKpi(kpi.id)))}
        />
      </form>
    </Modal>
  )
}
