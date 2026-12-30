import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'

interface Props {
  title: string
  onClose: () => void
  children: ReactNode
}

/** 表示したい間だけマウントして使う。Escキー・背景タップ・×ボタンで閉じる */
export function Modal({ title, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current!
    if (!dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose()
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
