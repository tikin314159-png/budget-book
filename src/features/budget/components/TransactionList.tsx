import { useState } from 'react'
import { Button } from '../../../components/Button'
import type { Transaction } from '../data/finance'
import { newestFirst } from '../data/summary'
import { TransactionCard } from './TransactionCard'

const PAGE_SIZE = 20

interface Props {
  items: readonly Transaction[]
  emptyText: string
  pageSize?: number
  withAccountSelect?: boolean
}

/** 明細カードの一覧。新しい順に、少しずつ表示する */
export function TransactionList({ items, emptyText, pageSize = PAGE_SIZE, withAccountSelect }: Props) {
  const [limit, setLimit] = useState(pageSize)
  const rest = items.length - limit

  if (items.length === 0) return <p className="py-4 text-center text-xs text-muted">{emptyText}</p>
  return (
    <div className="flex flex-col gap-2">
      {newestFirst(items)
        .slice(0, limit)
        .map((item) => (
          <TransactionCard key={item.id} item={item} withAccountSelect={withAccountSelect} />
        ))}
      {rest > 0 && <Button onClick={() => setLimit(limit + PAGE_SIZE)}>さらに表示（残り{rest}件）</Button>}
    </div>
  )
}
