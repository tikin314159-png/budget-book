import { Check, Minus, Plus, Repeat } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { TAG_CHIPS } from '../components/tagLabels'
import type { TaskTag } from '../daily/dailyRules'
import { averagePercent, formatAmount, formatProgress, isAchieved, parseAmount, type Progress } from './progress'
import { ProgressBar } from './ProgressBar'

interface ControlProps {
  item: Progress & { title: string }
  onChangeCurrent: (current: number) => void
}

interface Props {
  item: Progress & { title: string; tag: TaskTag; routine?: boolean }
  onEdit: () => void
  onChangeCurrent: (current: number) => void
  /** 行の下に添える補足や操作 */
  children?: ReactNode
}

function CheckControl({ item, onChangeCurrent }: ControlProps) {
  const checked = isAchieved(item)
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={item.title}
      onClick={() => onChangeCurrent(checked ? 0 : 1)}
      className={`flex size-11 shrink-0 items-center justify-center ${checked ? 'text-sakura' : 'text-muted'}`}
    >
      <span className="flex size-5 items-center justify-center rounded border border-current">
        {checked && <Check size={15} strokeWidth={2.5} aria-hidden />}
      </span>
    </button>
  )
}

const STEP_CLASS = 'group flex h-11 w-10 shrink-0 items-center justify-center disabled:opacity-30'

function CountControl({ item, onChangeCurrent }: ControlProps) {
  return (
    <div className="flex items-center pr-1">
      <button
        type="button"
        aria-label={`${item.title}を1減らす`}
        disabled={item.current <= 0}
        onClick={() => onChangeCurrent(Math.max(0, item.current - 1))}
        className={STEP_CLASS}
      >
        <span className="flex size-8 items-center justify-center rounded-md border border-brass bg-ink">
          <Minus size={15} aria-hidden />
        </span>
      </button>
      <button
        type="button"
        aria-label={`${item.title}を1増やす`}
        onClick={() => onChangeCurrent(item.current + 1)}
        className={STEP_CLASS}
      >
        <span className="flex size-8 items-center justify-center rounded-md bg-sakura text-plum">
          <Plus size={15} aria-hidden />
        </span>
      </button>
    </div>
  )
}

/** 入力した時点で保存する（確定ボタンを押し忘れても、タブを移っても消えない） */
function NumberControl({ item, onChangeCurrent }: ControlProps) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <input
      inputMode="decimal"
      autoComplete="off"
      aria-label={`${item.title}の現在値`}
      value={draft ?? formatAmount(item.current)}
      // 0 のまま打ち始めて「15000」のようにつながらないよう、0 なら空欄から入力する
      onFocus={() => setDraft(item.current === 0 ? '' : String(item.current))}
      onChange={(event) => {
        setDraft(event.target.value)
        const amount = parseAmount(event.target.value)
        if (amount !== null) onChangeCurrent(amount)
      }}
      onBlur={() => setDraft(null)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' && !event.nativeEvent.isComposing) event.currentTarget.blur()
      }}
      className="mr-2.5 h-9 w-24 shrink-0 rounded-md border border-brass bg-ink px-2 text-right text-base tabular-nums"
    />
  )
}

/** KPIとタスクに共通する、進捗を更新できる1行 */
export function ProgressRow({ item, onEdit, onChangeCurrent, children }: Props) {
  const achieved = isAchieved(item)
  const chip = TAG_CHIPS[item.tag]
  const measured = item.type !== 'check'

  return (
    <li className="rounded-md border border-brass/70 bg-panel">
      <div className="flex min-h-11 items-center">
        {!measured && <CheckControl item={item} onChangeCurrent={onChangeCurrent} />}
        <button
          type="button"
          aria-label={`編集：${item.title}`}
          onClick={onEdit}
          className={`min-w-0 flex-1 py-2 pr-2 text-left ${measured ? 'pl-3' : ''}`}
        >
          <span className="flex items-start gap-1.5">
            {chip && (
              <span className={`mt-0.5 shrink-0 rounded-sm border px-1 text-[10px] leading-4 ${chip.className}`}>
                {chip.label}
              </span>
            )}
            <span
              className={`min-w-0 text-[13px] leading-5 [overflow-wrap:anywhere] ${achieved ? 'text-sakura' : ''}`}
            >
              {item.title}
            </span>
            {item.routine && <Repeat size={12} aria-label="ルーティン" className="mt-1 shrink-0 text-muted" />}
          </span>
          {measured && (
            <span className="mt-0.5 block text-[11px] [overflow-wrap:anywhere] text-muted tabular-nums">
              {formatProgress(item)}
              {achieved && <span className="ml-2 text-sakura">達成</span>}
            </span>
          )}
        </button>
        {item.type === 'count' && <CountControl item={item} onChangeCurrent={onChangeCurrent} />}
        {item.type === 'number' && <NumberControl item={item} onChangeCurrent={onChangeCurrent} />}
      </div>
      {measured && <ProgressBar percent={averagePercent([item])} className="mx-3 mb-2 h-1" />}
      {children}
    </li>
  )
}
