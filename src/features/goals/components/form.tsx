import { useId, useState, type ReactNode } from 'react'
import { ActionButton } from './ActionButton'

export const FIELD_CLASS =
  'w-full rounded-md border border-brass bg-ink px-3 text-base text-parchment placeholder:text-muted/65 focus:border-sakura focus:outline-3 focus:outline-offset-0 focus:outline-sakura/30'

const LABEL_CLASS = 'mb-1 block text-[11px] tracking-wider text-muted'

/** 見出し付きの入力欄。children には id を付ける入力要素を返す関数を渡す */
export function Field({ label, children }: { label: string; children: (id: string) => ReactNode }) {
  const id = useId()
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={LABEL_CLASS}>
        {label}
      </label>
      {children(id)}
    </div>
  )
}

interface ChoiceFieldProps<T extends string> {
  label: string
  options: readonly T[]
  labels: Record<T, string>
  /** 選択肢の2行目に添える小さな文字 */
  notes?: Record<T, string>
  value: T
  onChange: (value: T) => void
}

/** 横並びのカードから1つを選ぶ入力欄 */
export function ChoiceField<T extends string>({ label, options, labels, notes, value, onChange }: ChoiceFieldProps<T>) {
  const name = useId()
  return (
    <fieldset>
      <legend className={LABEL_CLASS}>{label}</legend>
      <div className="flex gap-1.5">
        {options.map((option) => (
          <label
            key={option}
            className="flex min-h-12 flex-1 basis-0 cursor-pointer flex-col items-center justify-center rounded-md border border-brass bg-ink px-1 text-center text-xs leading-snug text-muted has-checked:border-sakura has-checked:bg-sakura has-checked:font-medium has-checked:text-[#2b1a26] has-focus-visible:outline-3 has-focus-visible:outline-sakura/40"
          >
            <input
              type="radio"
              name={name}
              checked={option === value}
              onChange={() => onChange(option)}
              className="sr-only"
            />
            {labels[option]}
            {notes && <span className="text-[10px] tabular-nums opacity-80">{notes[option]}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function SaveError() {
  return (
    <p role="alert" className="text-xs text-[#e59a95]">
      保存できませんでした。端末の空き容量やブラウザの設定を確認してください。
    </p>
  )
}

interface FormFooterProps {
  submitLabel?: string
  canSave: boolean
  failed: boolean
  /** 編集のときだけ渡す。確認してから呼ばれる */
  onDelete?: () => void
  /** 削除の確認に添える説明 */
  deleteNote?: string
}

/** 入力モーダル共通の、保存・削除ボタンと失敗時の表示 */
export function FormFooter({ submitLabel = '保存する', canSave, failed, onDelete, deleteNote }: FormFooterProps) {
  const [confirming, setConfirming] = useState(false)
  const [showProblem, setShowProblem] = useState(false)

  return (
    <>
      {failed && <SaveError />}
      {showProblem && !canSave && (
        <p role="alert" className="text-xs text-[#e59a95]">
          未入力の項目か、正しくない数値があります。
        </p>
      )}
      {confirming ? (
        <DeleteConfirm note={deleteNote} onCancel={() => setConfirming(false)} onDelete={() => onDelete?.()} />
      ) : (
        <div className="flex flex-col gap-2">
          <ActionButton
            type="submit"
            variant="filled"
            onClick={(event) => {
              if (canSave) return
              event.preventDefault()
              setShowProblem(true)
            }}
            className="h-10 w-full text-sm"
          >
            {submitLabel}
          </ActionButton>
          {onDelete && (
            <button type="button" onClick={() => setConfirming(true)} className="h-10 text-xs text-[#e59a95]">
              削除
            </button>
          )}
        </div>
      )}
    </>
  )
}

interface DeleteConfirmProps {
  note?: string
  onCancel: () => void
  onDelete: () => void
}

export function DeleteConfirm({ note, onCancel, onDelete }: DeleteConfirmProps) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-[13px]">削除しますか？元には戻せません。{note}</p>
      <div className="grid grid-cols-2 gap-2">
        <ActionButton onClick={onCancel}>やめる</ActionButton>
        <ActionButton variant="danger" onClick={onDelete}>
          削除する
        </ActionButton>
      </div>
    </div>
  )
}
