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
 * 画面下に開くモーダル（PCでは中央）。表示したい間だけマウントして使う。
 * Escキー・背景タップ・×ボタンで閉じる。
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
      className="double-frame mx-auto mt-auto mb-0 max-h-[96dvh] w-full max-w-[430px] font-sans text-parchment backdrop:bg-black/65 sm:my-auto"
    >
      <div className="px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <header className="mb-2 flex items-center justify-between">
          <h2 id={titleId} className="font-serif text-lg tracking-wider">
            {title}
          </h2>
          <button
            type="button"
            aria-label="閉じる"
            onClick={onClose}
            className="flex size-10 shrink-0 items-center justify-center rounded-md border border-brass bg-ink"
          >
            <X size={20} aria-hidden />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
