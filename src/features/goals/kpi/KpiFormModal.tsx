import { useState, type FormEvent } from 'react'
import { Modal } from '../../../components/Modal'
import { ChoiceField, Field, FIELD_CLASS, FormFooter } from '../components/form'
import { buildProgress, parseAmount } from '../progress/progress'
import { ProgressFields } from '../progress/ProgressFields'
import { useProgressFields } from '../progress/useProgressFields'
import { KPI_PERIOD_LABELS, KPI_PERIODS, KPI_TAGS, type Kpi, type KpiPeriod } from './kpi'
import { addKpi, deleteKpi, editKpi } from './kpiRepository'

const TAG_LABELS = { exploit: '活用（本命）', explore: '探索（実験）' }

interface Props {
  period: KpiPeriod
  /** 省略すると新規追加になる */
  kpi?: Kpi
  onClose: () => void
}

export function KpiFormModal({ period: initialPeriod, kpi, onClose }: Props) {
  const [title, setTitle] = useState(kpi?.title ?? '')
  const [period, setPeriod] = useState(kpi?.period ?? initialPeriod)
  const [tag, setTag] = useState(kpi?.tag ?? 'exploit')
  const fields = useProgressFields(kpi)
  const [currentText, setCurrentText] = useState(kpi && kpi.type !== 'check' ? String(kpi.current) : '0')
  const [failed, setFailed] = useState(false)

  // 別の型からチェック型に変えたときは、前の数値を「完了」と読み替えず未完了から始める
  const checkCurrent = kpi?.type === 'check' ? kpi.current : 0
  const current = fields.type === 'check' ? checkCurrent : parseAmount(currentText)
  const progress = buildProgress(fields.type, current, fields.target, fields.unit)
  const input = title.trim() && progress ? { period, title: title.trim(), tag, ...progress } : null

  const finish = (saved: boolean) => {
    if (saved) onClose()
    else setFailed(true)
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (input) finish(kpi ? editKpi(kpi.id, input) : addKpi(input))
  }

  return (
    <Modal variant="sheet" title={kpi ? 'KPI編集' : 'KPI追加'} onClose={onClose} closeOnBackdrop={false}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <Field label="タイトル">
          {(id) => (
            <input
              id={id}
              data-autofocus={kpi ? undefined : ''}
              autoComplete="off"
              placeholder="例：作品を1つ公開する"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className={`${FIELD_CLASS} h-10`}
            />
          )}
        </Field>
        <ChoiceField label="期間" options={KPI_PERIODS} labels={KPI_PERIOD_LABELS} value={period} onChange={setPeriod} />
        <ProgressFields state={fields}>
          <Field label="現在値">
            {(id) => (
              <input
                id={id}
                inputMode="decimal"
                autoComplete="off"
                value={currentText}
                onChange={(event) => setCurrentText(event.target.value)}
                className={`${FIELD_CLASS} h-10`}
              />
            )}
          </Field>
        </ProgressFields>
        <ChoiceField label="区分" options={KPI_TAGS} labels={TAG_LABELS} value={tag} onChange={setTag} />
        <FormFooter
          submitLabel={kpi ? '保存する' : '追加する'}
          canSave={input !== null}
          failed={failed}
          onDelete={kpi && (() => finish(deleteKpi(kpi.id)))}
        />
      </form>
    </Modal>
  )
}
