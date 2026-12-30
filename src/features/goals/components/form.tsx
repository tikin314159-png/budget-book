import { useId, useState, type ReactNode } from 'react'
import { Button } from '../../../components/Button'

export const FIELD_CLASS = 'w-full rounded border border-brass/60 bg-ink px-3 py-2 text-base text-parchment'

/** 見出し付きの入力欄。children には id を付ける入力要素を返す関数を渡す */
export function Field({ label, children }: { label: string; children: (id: string) => ReactNode }) {
  const id = useId()
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block text-xs text-muted">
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
  value: T
  onChange: (value: T) => void
}

/** 横並びのボタンから1つを選ぶ入力欄 */
export function ChoiceField<T extends string>({ label, options, labels, value, onChange }: ChoiceFieldProps<T>) {
  const name = useId()
  return (
    <fieldset>
      <legend className="mb-1 text-xs text-muted">{label}</legend>
      <div className="flex gap-2">
        {options.map((option) => (
          <label
            key={option}
            className="flex h-11 flex-1 cursor-pointer items-center justify-center rounded border border-brass/50 text-[13px] text-muted has-checked:border-sakura/80 has-checked:bg-sakura/15 has-checked:text-sakura has-focus-visible:outline-2 has-focus-visible:outline-sakura"
          >
            <input
              type="radio"
              name={name}
              checked={option === value}
              onChange={() => onChange(option)}
              className="sr-only"
            />
            {labels[option]}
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
  canSave: boolean
  failed: boolean
  /** 編集のときだけ渡す。確認してから呼ばれる */
  onDelete?: () => void
}

/** 入力モーダル共通の、保存・削除ボタンと失敗時の表示 */
export function FormFooter({ canSave, failed, onDelete }: FormFooterProps) {
  const [confirming, setConfirming] = useState(false)

  return (
    <>
      {failed && <SaveError />}
      {confirming ? (
        <DeleteConfirm onCancel={() => setConfirming(false)} onDelete={() => onDelete?.()} />
      ) : (
        <div className="flex gap-2">
          {onDelete && (
            <Button variant="danger" onClick={() => setConfirming(true)}>
              削除
            </Button>
          )}
          <Button type="submit" variant="primary" disabled={!canSave} className="flex-1">
            保存
          </Button>
        </div>
      )}
    </>
  )
}

export function DeleteConfirm({ onCancel, onDelete }: { onCancel: () => void; onDelete: () => void }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm">削除しますか？元には戻せません。</p>
      <div className="grid grid-cols-2 gap-2">
        <Button onClick={onCancel}>やめる</Button>
        <Button variant="danger" onClick={onDelete}>
          削除する
        </Button>
      </div>
    </div>
  )
}
