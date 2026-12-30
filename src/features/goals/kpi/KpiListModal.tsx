import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Modal } from '../../../components/Modal'
import { ActionButton } from '../components/ActionButton'
import { SaveError } from '../components/form'
import { ProgressRow } from '../progress/ProgressRow'
import { KPI_PERIOD_LABELS, type Kpi, type KpiPeriod } from './kpi'
import { KpiFormModal } from './KpiFormModal'
import { setKpiCurrent, useKpis } from './kpiRepository'

export function KpiListModal({ period, onClose }: { period: KpiPeriod; onClose: () => void }) {
  const kpis = useKpis().filter((kpi) => kpi.period === period)
  const [form, setForm] = useState<{ kpi?: Kpi } | null>(null)
  const [saveFailed, setSaveFailed] = useState(false)

  return (
    <Modal variant="sheet" title={KPI_PERIOD_LABELS[period]} onClose={onClose}>
      <div className="flex flex-col gap-4">
        {kpis.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {kpis.map((kpi) => (
              <ProgressRow
                key={kpi.id}
                item={kpi}
                onEdit={() => setForm({ kpi })}
                onChangeCurrent={(current) => setSaveFailed(!setKpiCurrent(kpi.id, current))}
              />
            ))}
          </ul>
        ) : (
          <p className="py-4 text-center text-[13px] text-muted">{KPI_PERIOD_LABELS[period]}はまだありません。</p>
        )}
        {saveFailed && <SaveError />}
        <ActionButton variant="filled" onClick={() => setForm({})} className="h-11 text-sm">
          <Plus size={16} aria-hidden />
          KPI追加
        </ActionButton>
      </div>
      {form && <KpiFormModal period={period} kpi={form.kpi} onClose={() => setForm(null)} />}
    </Modal>
  )
}
