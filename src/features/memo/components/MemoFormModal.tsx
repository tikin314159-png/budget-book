import { useState, type FormEvent } from 'react'
import { Button } from '../../../components/Button'
import { Field, FIELD_CLASS, FormFooter } from '../../../components/form'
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

export function MemoFormModal({ tag, memo, onClose }: Props) {
  const [text, setText] = useState(memo?.text ?? '')
  const [dueDate, setDueDate] = useState(memo?.dueDate ?? '')
  const [failed, setFailed] = useState(false)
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
        <Field label="内容">
          {(id) => (
            <textarea
              id={id}
              data-autofocus={memo ? undefined : ''}
              rows={5}
              value={text}
              onChange={(event) => setText(event.target.value)}
              className={`${FIELD_CLASS} block resize-none py-2`}
            />
          )}
        </Field>

        {tag === 'reminder' && (
          <Field label="期限日（任意）">
            {(id) => (
              <div className="flex gap-2">
                <input
                  id={id}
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
            )}
          </Field>
        )}

        <FormFooter
          submitLabel={memo ? '保存する' : '追加する'}
          canSave={text.trim() !== ''}
          failed={failed}
          onDelete={memo && (() => finish(deleteMemo(memo.id)))}
        />
      </form>
    </Modal>
  )
}
