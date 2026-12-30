import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'

const VARIANTS = {
  dialog: {
    dialog: 'm-auto w-[calc(100%-3rem)] max-w-[360px] rounded border border-brass',
    body: 'p-5',
    header: 'mb-4',
    title: 'text-lg text-sakura',
    close: '-m-2 size-11 text-muted',
  },
  /** 画面下からせり上がる、目標達成タブの配色のモーダル */
  sheet: {
    dialog: 'theme-night double-frame mx-auto mt-auto mb-0 w-full max-w-[430px] max-h-[96dvh] sm:my-auto',
    body: 'px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]',
    header: 'mb-2',
    title: 'font-serif text-lg tracking-wider',
    close: 'size-10 shrink-0 rounded-md border border-brass bg-ink',
  },
}

interface Props {
  title: string
  variant?: keyof typeof VARIANTS
  onClose: () => void
  /** 入力中の内容を誤タップで失わないよう、入力モーダルでは false にする */
  closeOnBackdrop?: boolean
  children: ReactNode
}

/**
 * 表示したい間だけマウントして使う。Escキー・背景タップ・×ボタンで閉じる。
 * data-autofocus を付けた要素があれば、開いたときに選択する。
 */
export function Modal({ title, variant = 'dialog', onClose, closeOnBackdrop = true, children }: Props) {
  const styles = VARIANTS[variant]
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
      className={`bg-panel text-parchment backdrop:bg-black/65 ${styles.dialog}`}
    >
      <div className={styles.body}>
        <header className={`flex items-center justify-between ${styles.header}`}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <button
            type="button"
            aria-label="閉じる"
            onClick={onClose}
            className={`flex items-center justify-center ${styles.close}`}
          >
            <X size={20} aria-hidden />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
