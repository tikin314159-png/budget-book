import { useId, useState, type FormEvent } from 'react'
import { Button } from '../../../components/Button'
import { Modal } from '../../../components/Modal'
import type { Memo, MemoTagId } from '../data/memo'
import { addMemo, deleteMemo, editMemo } from '../data/memoRepository'
import { MEMO_TAGS } from './memoTags'

interface Props {
  tag: MemoTagId
  /** 省略すると新規追加になる */
  memo?: Memo
  onClose: () => void
}

const FIELD_CLASS = 'w-full rounded border border-brass/60 bg-ink px-3 py-2 text-base text-parchment'

export function MemoFormModal({ tag, memo, onClose }: Props) {
  const [text, setText] = useState(memo?.text ?? '')
  const [dueDate, setDueDate] = useState(memo?.dueDate ?? '')
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [failed, setFailed] = useState(false)
  const textId = useId()
  const dueId = useId()
  const { label } = MEMO_TAGS[tag]

  const finish = (saved: boolean) => {
    if (saved) onClose()
    else setFailed(true)
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const input = { text: text.trim(), dueDate: dueDate || null }
    if (!input.text) return
    finish(memo ? editMemo(memo.id, input) : addMemo(tag, input))
  }

  return (
    <Modal title={memo ? `${label}を編集` : `${label}を追加`} onClose={onClose} closeOnBackdrop={false}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label htmlFor={textId} className="mb-1 block text-xs text-muted">
            内容
          </label>
          <textarea
            id={textId}
            data-autofocus={memo ? undefined : ''}
            rows={5}
            value={text}
            onChange={(event) => setText(event.target.value)}
            className={`${FIELD_CLASS} block resize-none`}
          />
        </div>

        {tag === 'reminder' && (
          <div>
            <label htmlFor={dueId} className="mb-1 block text-xs text-muted">
              期限日（任意）
            </label>
            <div className="flex gap-2">
              <input
                id={dueId}
                type="date"
                max="9999-12-31"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
                className={`${FIELD_CLASS} h-11 min-w-0 flex-1 scheme-dark`}
              />
              <Button disabled={!dueDate} onClick={() => setDueDate('')} className="shrink-0">
                なし
              </Button>
            </div>
          </div>
        )}

        {failed && (
          <p role="alert" className="text-xs text-[#e59a95]">
            保存できませんでした。端末の空き容量やブラウザの設定を確認してください。
          </p>
        )}

        {confirmingDelete && memo ? (
          <div className="flex flex-col gap-2">
            <p className="text-sm">このメモを削除しますか？元には戻せません。</p>
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={() => setConfirmingDelete(false)}>やめる</Button>
              <Button variant="danger" onClick={() => finish(deleteMemo(memo.id))}>
                削除する
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex gap-2">
            {memo && (
              <Button variant="danger" onClick={() => setConfirmingDelete(true)}>
                削除
              </Button>
            )}
            <Button type="submit" variant="primary" disabled={!text.trim()} className="flex-1">
              保存
            </Button>
          </div>
        )}
      </form>
    </Modal>
  )
}
