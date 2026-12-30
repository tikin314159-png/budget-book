import { History, Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import { SaveError } from '../../../components/form'
import { Modal } from '../../../components/Modal'
import { DAY_START_HOUR } from '../calendar'
import { ProgressRow } from '../progress/ProgressRow'
import { KPI_PERIOD_LABELS, type Kpi, type KpiPeriod } from './kpi'
import { KpiFormModal } from './KpiFormModal'
import { KpiLogModal } from './KpiLogModal'
import { setKpiCurrent, useKpis } from './kpiRepository'

const RESET_TIMING: Record<KpiPeriod, string> = { month: '毎月1日', week: '毎週月曜' }

export function KpiListModal({ period, onClose }: { period: KpiPeriod; onClose: () => void }) {
  const kpis = useKpis().filter((kpi) => kpi.period === period)
  const [form, setForm] = useState<{ kpi?: Kpi } | null>(null)
  const [logOpen, setLogOpen] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)

  return (
    <Modal title={KPI_PERIOD_LABELS[period]} onClose={onClose}>
      <div className="flex flex-col gap-3">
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
        <p className="text-[11px] leading-normal text-muted">
          {RESET_TIMING[period]}の朝{DAY_START_HOUR}時に0へ戻り、それまでの結果は履歴に残ります。
        </p>
        {saveFailed && <SaveError />}
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => setLogOpen(true)}>
            <History size={15} strokeWidth={1.75} aria-hidden />
            履歴
          </Button>
          <Button variant="primary" onClick={() => setForm({})}>
            <Plus size={16} aria-hidden />
            KPI追加
          </Button>
        </div>
      </div>
      {form && <KpiFormModal period={period} kpi={form.kpi} onClose={() => setForm(null)} />}
      {logOpen && <KpiLogModal period={period} onClose={() => setLogOpen(false)} />}
    </Modal>
  )
}
