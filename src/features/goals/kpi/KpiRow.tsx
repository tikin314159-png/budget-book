import { Minus, Plus } from 'lucide-react'
import { useState } from 'react'
import { CheckBox } from '../components/CheckBox'
import { formatAmount, isAchieved, parseAmount, type Kpi } from './kpi'
import { KPI_TAG_CLASSES, KPI_TAG_LABELS } from './kpiLabels'

interface Props {
  kpi: Kpi
  onEdit: () => void
  onChangeCurrent: (current: number) => void
}

const STEP_CLASS = 'flex size-11 shrink-0 items-center justify-center text-parchment disabled:opacity-30'

function CountControl({ kpi, onChangeCurrent }: Omit<Props, 'onEdit'>) {
  return (
    <div className="flex items-center">
      <button
        type="button"
        aria-label={`${kpi.title}を1減らす`}
        disabled={kpi.current <= 0}
        onClick={() => onChangeCurrent(kpi.current - 1)}
        className={STEP_CLASS}
      >
        <span className="flex size-8 items-center justify-center rounded border border-brass/70">
          <Minus size={15} aria-hidden />
        </span>
      </button>
      <button
        type="button"
        aria-label={`${kpi.title}を1増やす`}
        onClick={() => onChangeCurrent(kpi.current + 1)}
        className={STEP_CLASS}
      >
        <span className="flex size-8 items-center justify-center rounded border border-sakura/70 text-sakura">
          <Plus size={15} aria-hidden />
        </span>
      </button>
    </div>
  )
}

/** 入力した時点で保存する（確定ボタンを押し忘れても、タブを移っても消えない） */
function NumberControl({ kpi, onChangeCurrent }: Omit<Props, 'onEdit'>) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <input
      inputMode="decimal"
      autoComplete="off"
      aria-label={`${kpi.title}の現在値`}
      value={draft ?? formatAmount(kpi.current)}
      onFocus={(event) => event.target.select()}
      onChange={(event) => {
        setDraft(event.target.value)
        const amount = parseAmount(event.target.value)
        if (amount !== null) onChangeCurrent(amount)
      }}
      onBlur={() => setDraft(null)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' && !event.nativeEvent.isComposing) event.currentTarget.blur()
      }}
      className="mr-2 h-10 w-28 shrink-0 rounded border border-brass/60 bg-ink px-2 text-right text-base tabular-nums"
    />
  )
}

export function KpiRow({ kpi, onEdit, onChangeCurrent }: Props) {
  const achieved = isAchieved(kpi)
  const percent = Math.min(100, Math.max(0, (kpi.current / kpi.target) * 100))

  return (
    <li className="rounded border border-brass/45 bg-panel">
      <div className="flex min-h-12 items-center">
        {kpi.type === 'check' && (
          <CheckBox label={kpi.title} checked={achieved} onChange={(checked) => onChangeCurrent(checked ? 1 : 0)} />
        )}
        <button
          type="button"
          aria-label={`編集：${kpi.title}`}
          onClick={onEdit}
          className={`min-w-0 flex-1 py-2 pr-2 text-left ${kpi.type === 'check' ? '' : 'pl-3'}`}
        >
          <span className="flex items-start gap-2">
            <span
              className={`mt-0.5 shrink-0 rounded-sm border px-1 text-[10px] leading-4 ${KPI_TAG_CLASSES[kpi.tag]}`}
            >
              {KPI_TAG_LABELS[kpi.tag]}
            </span>
            <span className={`text-[13px] leading-5 [overflow-wrap:anywhere] ${achieved ? 'text-sakura' : ''}`}>
              {kpi.title}
            </span>
          </span>
          {kpi.type !== 'check' && (
            <span className="mt-1 block text-[11px] [overflow-wrap:anywhere] text-muted tabular-nums">
              {formatAmount(kpi.current)} / {formatAmount(kpi.target)}
              {kpi.unit}
              {achieved && <span className="text-sakura">　達成</span>}
            </span>
          )}
        </button>
        {kpi.type === 'count' && <CountControl kpi={kpi} onChangeCurrent={onChangeCurrent} />}
        {kpi.type === 'number' && <NumberControl kpi={kpi} onChangeCurrent={onChangeCurrent} />}
      </div>
      {kpi.type !== 'check' && (
        <div aria-hidden className="mx-3 mb-2.5 h-1 overflow-hidden rounded-full bg-brass/25">
          <div className="h-full rounded-full bg-sakura/80" style={{ width: `${percent}%` }} />
        </div>
      )}
    </li>
  )
}
