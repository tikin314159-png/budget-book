import { ChevronDown, ChevronUp, Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../components/Button'
import { useToday } from '../../lib/date'
import { MemoCard } from './components/MemoCard'
import { MemoFormModal } from './components/MemoFormModal'
import { MEMO_TAGS } from './components/memoTags'
import { MEMO_TAG_IDS, type Memo, type MemoTagId } from './data/memo'
import { setMemoDone, useMemos } from './data/memoRepository'

const GRID_CLASS = 'grid grid-cols-2 gap-2.5'

export function MemoScreen() {
  const memos = useMemos()
  const today = useToday()
  const [form, setForm] = useState<{ tag: MemoTagId; memo?: Memo } | null>(null)
  const [holdOpen, setHoldOpen] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)

  // 完了済みは後ろへ。それ以外は新しい順（保存順）のまま
  const mainMemos = memos
    .filter((memo) => memo.tag !== 'hold')
    .sort((a, b) => Number(a.done) - Number(b.done))
  const holdMemos = memos.filter((memo) => memo.tag === 'hold')

  const openAddForm = (tag: MemoTagId) => {
    // 追加したものがすぐ見えるよう、保留欄を開いておく
    if (tag === 'hold') setHoldOpen(true)
    setForm({ tag })
  }

  const renderCard = (memo: Memo) => (
    <MemoCard
      key={memo.id}
      memo={memo}
      today={today}
      onEdit={() => setForm({ tag: memo.tag, memo })}
      onToggleDone={() => setSaveFailed(!setMemoDone(memo.id, !memo.done))}
    />
  )

  return (
    <section aria-label="メモ" className="flex h-full flex-col">
      <h1 className="sr-only">メモ</h1>

      <div className="grid shrink-0 grid-cols-2 gap-2 border-b border-brass/40 p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        {MEMO_TAG_IDS.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => openAddForm(id)}
            className={`flex h-10 items-center justify-center gap-1 rounded border border-brass/60 bg-panel text-[13px] ${MEMO_TAGS[id].textClass}`}
          >
            <Plus size={14} aria-hidden />
            {MEMO_TAGS[id].label}
          </button>
        ))}
      </div>

      {saveFailed && (
        <p role="alert" className="shrink-0 px-3 pt-2 text-xs text-[#e59a95]">
          変更を保存できませんでした。
        </p>
      )}

      <div data-testid="memo-list" className="min-h-0 flex-1 overflow-y-auto p-3">
        {mainMemos.length > 0 ? (
          <div className={GRID_CLASS}>{mainMemos.map(renderCard)}</div>
        ) : (
          <p className="pt-12 text-center text-sm text-muted">メモはまだありません。</p>
        )}
      </div>

      <div className="flex max-h-[55%] shrink-0 flex-col border-t border-brass/60 bg-[#1c1617]">
        <button
          type="button"
          aria-expanded={holdOpen}
          onClick={() => setHoldOpen(!holdOpen)}
          className={`flex h-11 shrink-0 items-center gap-2 px-4 text-[13px] -outline-offset-4 ${MEMO_TAGS.hold.textClass}`}
        >
          <MEMO_TAGS.hold.icon size={14} aria-hidden />
          <span className="flex-1 text-left">
            {MEMO_TAGS.hold.label}（{holdMemos.length}）
          </span>
          {holdOpen ? <ChevronDown size={18} aria-hidden /> : <ChevronUp size={18} aria-hidden />}
        </button>
        {holdOpen && (
          <div data-testid="hold-list" className="min-h-0 overflow-y-auto px-3 pb-3">
            <div className={GRID_CLASS}>{holdMemos.map(renderCard)}</div>
            <Button onClick={() => openAddForm('hold')} className="mt-2.5 w-full">
              <Plus size={14} aria-hidden />
              ここに追加
            </Button>
          </div>
        )}
      </div>

      {form && <MemoFormModal tag={form.tag} memo={form.memo} onClose={() => setForm(null)} />}
    </section>
  )
}
