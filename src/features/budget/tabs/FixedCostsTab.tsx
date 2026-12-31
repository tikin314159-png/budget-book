import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import { DeleteConfirm, SaveError } from '../../../components/form'
import { Modal } from '../../../components/Modal'
import { FixedCostFormModal } from '../components/FixedCostFormModal'
import { yen } from '../components/money'
import type { FixedCost, UsdJpy } from '../data/finance'
import { deleteFixedCost, patchFixedCost, useFinance } from '../data/financeRepository'
import { rateFor, yenOf } from '../data/financeRules'
import { fixedCostTotals } from '../data/summary'

interface CardProps {
  cost: FixedCost
  usdJpy: UsdJpy | null
  onEdit: () => void
  onDelete: () => void
  onToggle: () => void
}

function FixedCostCard({ cost, usdJpy, onEdit, onDelete, onToggle }: CardProps) {
  const isUsd = cost.currency === 'USD'
  const usdText = `$${(cost.usdAmount ?? 0).toFixed(2)}`
  const rate = isUsd ? rateFor(cost, usdJpy) : null
  const amount = yenOf(cost, usdJpy)

  return (
    <article aria-label={cost.name} className="double-frame flex flex-col gap-2.5 p-3">
      <div className="flex justify-between gap-3">
        <div className={`min-w-0 ${cost.enabled ? '' : 'opacity-55'}`}>
          <h4 className="text-sm font-medium [overflow-wrap:anywhere]">{cost.name}</h4>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
            {[cost.division, cost.method, `毎月${cost.billingDay}日`, cost.category].filter(Boolean).join(' ・ ')}
          </p>
          {isUsd && (
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
              <span className="mr-1 rounded-full bg-mint/15 px-2 py-0.5 text-[10px] text-mint">ドル建て</span>
              {usdText}/月 ・ {rate ? `直近換算 1ドル=${rate.rate}円` : 'レート未取得'}
              {rate?.date && `（${rate.date}）`}
            </p>
          )}
          {cost.memo && <p className="mt-0.5 text-[11px] [overflow-wrap:anywhere] text-muted">{cost.memo}</p>}
        </div>
        <div className="flex shrink-0 flex-col items-end">
          <p className="font-medium tabular-nums">
            {isUsd ? usdText : yen(cost.amountJpy)}
            <span className="text-[11px] text-muted">/月</span>
          </p>
          {isUsd && amount !== null && <p className="text-[11px] text-muted tabular-nums">≈{yen(amount)}</p>}
          <button
            type="button"
            role="switch"
            aria-checked={cost.enabled}
            aria-label={`${cost.name}を有効にする`}
            onClick={onToggle}
            className="mt-1.5 flex flex-col items-end gap-0.5"
          >
            <span className={`flex h-7 w-11 items-center rounded-full p-1 ${cost.enabled ? 'justify-end bg-mint' : 'bg-brass'}`}>
              <span className="size-5 rounded-full bg-white" />
            </span>
            <span className="text-[10px] text-muted">{cost.enabled ? 'ON' : 'OFF'}</span>
          </button>
        </div>
      </div>
      <div className="flex gap-1.5">
        <button type="button" onClick={onEdit} className="min-h-9 rounded-md border border-brass bg-ink px-3 text-xs">
          編集
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="min-h-9 rounded-md border border-brass bg-ink px-3 text-xs text-[#e59a95]"
        >
          削除
        </button>
      </div>
    </article>
  )
}

export function FixedCostsTab() {
  const finance = useFinance()
  const totals = fixedCostTotals(finance)
  const [form, setForm] = useState<{ cost?: FixedCost } | null>(null)
  const [deleting, setDeleting] = useState<FixedCost | null>(null)
  const [failed, setFailed] = useState(false)

  const handleDelete = (cost: FixedCost) => {
    setFailed(!deleteFixedCost(cost.id))
    setDeleting(null)
  }

  return (
    <>
      <section aria-label="今月の固定費" className="double-frame p-4">
        <h3 className="text-xs text-muted">今月の固定費合計（有効分）</h3>
        <p className="mt-0.5 text-2xl font-semibold tabular-nums">{yen(totals.total)}</p>
        <p className="mt-0.5 text-[13px] text-muted">
          うち個人 <span className="text-parchment tabular-nums">{yen(totals.personal)}</span> ・ うちPlateMark経費{' '}
          <span className="text-parchment tabular-nums">{yen(totals.business)}</span>
        </p>
        <p className="mt-2 text-[11px] leading-relaxed text-muted">
          有効な固定費は、引落日を過ぎた月から明細へ自動で記録されます（未確認で入ります）。ドル建ては記録の直前に現在のレートを調べ直して円換算します。区分が個人の項目は全額を個人、PlateMark経費の項目は全額をPlateMark経費として数えます。利用可能見込額には個人の固定費のみ差し引いています。
        </p>
      </section>

      <Button variant="primary" onClick={() => setForm({})} className="self-end">
        <Plus size={14} aria-hidden />
        固定費を追加
      </Button>
      {failed && <SaveError />}

      <div className="flex flex-col gap-2">
        {finance.fixedCosts.length === 0 && (
          <p className="py-4 text-center text-xs text-muted">固定費はまだありません。</p>
        )}
        {finance.fixedCosts.map((cost) => (
          <FixedCostCard
            key={cost.id}
            cost={cost}
            usdJpy={finance.usdJpy}
            onEdit={() => setForm({ cost })}
            onDelete={() => setDeleting(cost)}
            onToggle={() => setFailed(!patchFixedCost(cost.id, { enabled: !cost.enabled }))}
          />
        ))}
      </div>

      {form && <FixedCostFormModal cost={form.cost} onClose={() => setForm(null)} />}
      {deleting && (
        <Modal title="固定費を削除" onClose={() => setDeleting(null)}>
          <p className="mb-2 text-sm">{deleting.name}</p>
          <DeleteConfirm
            note="記録済みの明細は残ります。"
            onCancel={() => setDeleting(null)}
            onDelete={() => handleDelete(deleting)}
          />
        </Modal>
      )}
    </>
  )
}
