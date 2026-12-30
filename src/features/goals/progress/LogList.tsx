import { Check, Minus, Repeat } from 'lucide-react'
import { TAG_CHIPS } from '../components/tagLabels'
import type { TaskTag } from '../daily/dailyRules'
import { averagePercent, formatProgress, isAchieved, type Progress } from './progress'

interface LogItem extends Progress {
  id: string
  title: string
  tag: TaskTag
  routine?: boolean
}

export interface LogEntry {
  id: string
  heading: string
  items: readonly LogItem[]
}

function LogRow({ item }: { item: LogItem }) {
  const achieved = isAchieved(item)
  const chip = TAG_CHIPS[item.tag]
  return (
    <li className={`flex items-start gap-2 text-[13px] ${achieved ? '' : 'text-muted'}`}>
      {achieved ? (
        <Check size={15} aria-label="完了" className="mt-0.5 shrink-0 text-sakura" />
      ) : (
        <Minus size={15} aria-label="未完了" className="mt-0.5 shrink-0" />
      )}
      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{item.title}</span>
      {item.type !== 'check' && (
        <span className="mt-0.5 max-w-[45%] text-right text-[11px] [overflow-wrap:anywhere] text-muted tabular-nums">
          {formatProgress(item)}
        </span>
      )}
      {item.routine && <Repeat size={12} aria-label="ルーティン" className="mt-1 shrink-0 text-muted" />}
      {chip && (
        <span className={`mt-0.5 shrink-0 rounded-sm border px-1 text-[10px] leading-4 ${chip.className}`}>
          {chip.label}
        </span>
      )}
    </li>
  )
}

/** 日・週・月ごとの確定結果の一覧 */
export function LogList({ entries }: { entries: readonly LogEntry[] }) {
  return (
    <ol data-testid="logs" className="flex max-h-[65dvh] flex-col gap-5 overflow-y-auto">
      {entries.map(({ id, heading, items }) => (
        <li key={id}>
          <h3 className="flex items-baseline justify-between border-b border-brass pb-1 text-[13px]">
            {heading}
            <span className="text-sm font-medium text-sakura tabular-nums">{averagePercent(items)}%</span>
          </h3>
          <ul className="mt-2 flex flex-col gap-2">
            {items.map((item) => (
              <LogRow key={item.id} item={item} />
            ))}
          </ul>
        </li>
      ))}
    </ol>
  )
}
