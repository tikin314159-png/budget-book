import { Check, ExternalLink } from 'lucide-react'
import type { DateKey } from '../../../lib/date'
import type { Memo } from '../data/memo'
import { DueBadge } from './DueBadge'
import { MEMO_TAGS } from './memoTags'

interface Props {
  memo: Memo
  today: DateKey
  onEdit: () => void
  onToggleDone: () => void
}

const findUrl = (text: string) => text.match(/https?:\/\/[\w\-.~:/?#[\]@!$&'()*+,;=%]+/)?.[0]

export function MemoCard({ memo, today, onEdit, onToggleDone }: Props) {
  const tag = MEMO_TAGS[memo.tag]
  const url = memo.tag === 'article' ? findUrl(memo.text) : undefined

  return (
    <article
      className={`flex min-w-0 flex-col rounded-md border border-l-2 border-brass bg-panel ${tag.edgeClass} ${memo.done ? 'opacity-55' : ''}`}
    >
      <div className={`flex h-9 items-center gap-1.5 pl-2.5 text-[10px] ${tag.textClass}`}>
        <tag.icon size={12} strokeWidth={1.75} aria-hidden />
        <span className="flex-1 whitespace-nowrap">{tag.label}</span>
        {memo.tag === 'reminder' && (
          <button
            type="button"
            role="checkbox"
            aria-checked={memo.done}
            aria-label="完了"
            onClick={onToggleDone}
            className="flex size-9 items-center justify-center"
          >
            <span className="flex size-[18px] items-center justify-center rounded-sm border border-current">
              {memo.done && <Check size={14} strokeWidth={2.5} aria-hidden />}
            </span>
          </button>
        )}
      </div>
      <button
        type="button"
        aria-label={`編集：${memo.text}`}
        onClick={onEdit}
        className="flex flex-1 flex-col gap-2 px-2.5 pb-2.5 text-left"
      >
        <span
          className={`line-clamp-6 text-[13px] leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap ${memo.done ? 'line-through' : ''}`}
        >
          {memo.text}
        </span>
        {memo.dueDate && <DueBadge dueDate={memo.dueDate} done={memo.done} today={today} />}
      </button>
      {url && (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className={`flex h-9 items-center gap-1 border-t border-brass/30 px-2.5 text-[11px] ${tag.textClass}`}
        >
          <ExternalLink size={12} aria-hidden />
          リンクを開く
        </a>
      )}
    </article>
  )
}
