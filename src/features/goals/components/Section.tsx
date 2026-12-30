import type { ReactNode } from 'react'

interface Props {
  title: string
  /** 見出しの横に添える小さな補足 */
  note?: string
  actions?: ReactNode
  children: ReactNode
}

export function Section({ title, note, actions, children }: Props) {
  return (
    <section aria-label={title}>
      <header className="flex min-h-11 items-center gap-2">
        <h2 className="text-[15px] whitespace-nowrap text-sakura">{title}</h2>
        {note && <span className="min-w-0 truncate text-[11px] text-muted">{note}</span>}
        <div className="ml-auto flex shrink-0 gap-2">{actions}</div>
      </header>
      {children}
    </section>
  )
}

export function EmptyNote({ children }: { children: ReactNode }) {
  return <p className="rounded border border-dashed border-brass/40 px-3 py-3 text-xs text-muted">{children}</p>
}

/** 見出し横に置く小さめのボタン */
export const SMALL_BUTTON_CLASS =
  'flex h-9 items-center justify-center gap-1 rounded border border-brass/60 bg-panel px-3 text-xs text-parchment'
