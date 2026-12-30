import { Plus } from 'lucide-react'
import { useState } from 'react'
import { EmptyNote, Section, SMALL_BUTTON_CLASS } from '../components/Section'
import { isAchieved, type Kpi, type KpiPeriod } from './kpi'
import { KpiFormModal } from './KpiFormModal'
import { KPI_PERIOD_LABELS } from './kpiLabels'
import { KpiRow } from './KpiRow'
import { setKpiCurrent, useKpis } from './kpiRepository'

interface Props {
  period: KpiPeriod
  onSaved: (saved: boolean) => void
}

export function KpiSection({ period, onSaved }: Props) {
  const kpis = useKpis().filter((kpi) => kpi.period === period)
  const [form, setForm] = useState<{ kpi?: Kpi } | null>(null)
  const title = `${KPI_PERIOD_LABELS[period]}KPI`

  return (
    <Section
      title={title}
      note={kpis.length > 0 ? `達成 ${kpis.filter(isAchieved).length} / ${kpis.length}` : undefined}
      actions={
        <button
          type="button"
          aria-label={`${title}を追加`}
          onClick={() => setForm({})}
          className={SMALL_BUTTON_CLASS}
        >
          <Plus size={14} aria-hidden />
          追加
        </button>
      }
    >
      {kpis.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {kpis.map((kpi) => (
            <KpiRow
              key={kpi.id}
              kpi={kpi}
              onEdit={() => setForm({ kpi })}
              onChangeCurrent={(current) => onSaved(setKpiCurrent(kpi.id, current))}
            />
          ))}
        </ul>
      ) : (
        <EmptyNote>{title}はまだありません。</EmptyNote>
      )}
      {form && <KpiFormModal period={period} kpi={form.kpi} onClose={() => setForm(null)} />}
    </Section>
  )
}
