import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'

interface Props {
  title: string
  onClose: () => void
  /** 入力中の内容を誤タップで失わないよう、入力モーダルでは false にする */
  closeOnBackdrop?: boolean
  children: ReactNode
}

/**
 * 表示したい間だけマウントして使う。Escキー・背景タップ・×ボタンで閉じる。
 * data-autofocus を付けた要素があれば、開いたときに選択する。
 */
export function Modal({ title, onClose, closeOnBackdrop = true, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const pressedBackdrop = useRef(false)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current!
    if (!dialog.open) dialog.showModal()
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={(event) => {
        // 重ねて開いた内側のモーダルの close もここへ届くため、自分の分だけ処理する
        if (event.target === ref.current) onClose()
      }}
      onPointerDown={(event) => {
        pressedBackdrop.current = event.target === ref.current
      }}
      onClick={(event) => {
        // 文字を選択したまま枠外で指を離した場合は閉じない
        if (closeOnBackdrop && pressedBackdrop.current && event.target === ref.current) onClose()
      }}
      className="m-auto w-[calc(100%-3rem)] max-w-[360px] rounded border border-brass bg-panel text-parchment backdrop:bg-black/65"
    >
      <div className="p-5">
        <header className="mb-4 flex items-center justify-between">
          <h2 id={titleId} className="text-lg text-sakura">
            {title}
          </h2>
          <button
            type="button"
            aria-label="閉じる"
            onClick={onClose}
            className="-m-2 flex size-11 items-center justify-center text-muted"
          >
            <X size={20} aria-hidden />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
