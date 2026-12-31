import { useState } from 'react'
import { DeleteConfirm, SaveError, SelectField } from '../../../components/form'
import { Modal } from '../../../components/Modal'
import { BUSINESS, categoriesOf, SALES, type Transaction } from '../data/finance'
import { deleteTransaction, patchTransaction, switchDivision } from '../data/financeRepository'
import { formatShort } from '../data/month'
import { yen } from './money'
import { TransactionForm } from './TransactionForm'

const BADGE_CLASS = 'rounded-full px-2 py-0.5 text-[10px] whitespace-nowrap'
const ACTION_CLASS = 'min-h-9 rounded-md border px-2.5 text-xs font-medium whitespace-nowrap'

interface Props {
  item: Transaction
  /** 勘定科目（カテゴリ）を、編集画面を開かずに選べるようにする */
  withAccountSelect?: boolean
}

export function TransactionCard({ item, withAccountSelect = false }: Props) {
  const [open, setOpen] = useState<'edit' | 'delete' | null>(null)
  const [failed, setFailed] = useState(false)
  const isBusiness = item.division === BUSINESS || item.division === SALES
  const name = item.merchant || '（店名なし）'

  const run = (saved: boolean) => {
    setFailed(!saved)
    if (saved) setOpen(null)
    return saved
  }

  return (
    <article aria-label={name} className="double-frame flex flex-col gap-2.5 p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="text-sm font-medium [overflow-wrap:anywhere]">{name}</h4>
          <p className="mt-0.5 text-[11px] text-muted">
            {[formatShort(item.date), item.method, item.category].filter(Boolean).join(' ・ ')}
          </p>
          {item.memo && <p className="mt-0.5 text-[11px] [overflow-wrap:anywhere] text-muted">{item.memo}</p>}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <p className={`font-medium tabular-nums ${item.type === 'income' ? 'text-mint' : ''}`}>
            {item.type === 'income' ? '+' : '−'}
            {yen(item.amount)}
          </p>
          <div className="flex gap-1">
            <span className={`${BADGE_CLASS} ${isBusiness ? 'bg-mint/15 text-mint' : 'bg-sakura/15 text-sakura'}`}>
              {item.division}
            </span>
            {!item.confirmed && <span className={`${BADGE_CLASS} bg-gold/15 text-gold`}>未確認</span>}
          </div>
        </div>
      </div>

      {withAccountSelect && (
        <SelectField
          label={item.division === BUSINESS ? '勘定科目' : 'カテゴリ'}
          options={categoriesOf(item.division)}
          value={item.category}
          onChange={(category) => run(patchTransaction(item.id, { category }))}
        />
      )}

      <div className="flex flex-wrap gap-1.5">
        {item.type === 'expense' && (
          <button
            type="button"
            onClick={() => run(switchDivision(item))}
            className={`${ACTION_CLASS} border-brass bg-ink`}
          >
            {item.division === BUSINESS ? '個人へ戻す' : 'PlateMark経費へ'}
          </button>
        )}
        <button
          type="button"
          onClick={() => run(patchTransaction(item.id, { confirmed: !item.confirmed }))}
          className={`${ACTION_CLASS} ${item.confirmed ? 'border-brass bg-ink text-muted' : 'border-mint/50 bg-mint/10 text-mint'}`}
        >
          {item.confirmed ? '未確認に戻す' : '確認済にする'}
        </button>
        <button type="button" onClick={() => setOpen('edit')} className={`${ACTION_CLASS} border-brass bg-ink`}>
          編集
        </button>
        <button
          type="button"
          onClick={() => setOpen('delete')}
          className={`${ACTION_CLASS} border-brass bg-ink text-[#e59a95]`}
        >
          削除
        </button>
      </div>
      {failed && open === null && <SaveError />}

      {open === 'edit' && (
        <Modal title="明細を編集" onClose={() => setOpen(null)} closeOnBackdrop={false}>
          <TransactionForm
            initial={item}
            submitLabel="保存する"
            onSave={(input) => run(patchTransaction(item.id, input))}
          />
        </Modal>
      )}
      {open === 'delete' && (
        <Modal title="明細を削除" onClose={() => setOpen(null)}>
          <p className="mb-2 text-sm">
            {name}（{yen(item.amount)}）
          </p>
          <DeleteConfirm onCancel={() => setOpen(null)} onDelete={() => run(deleteTransaction(item.id))} />
          {failed && <SaveError />}
        </Modal>
      )}
    </article>
  )
}
