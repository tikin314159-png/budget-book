import { TABS, type TabId } from '../app/tabs'

interface Props {
  current: TabId
  onNavigate: (tab: TabId) => void
}

export function BottomNav({ current, onNavigate }: Props) {
  return (
    <nav
      aria-label="メインメニュー"
      className="shrink-0 border-t border-brass bg-night pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="grid h-16 grid-cols-5">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = id === current
          return (
            <li key={id}>
              <button
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onNavigate(id)}
                className={`relative flex h-full w-full flex-col items-center justify-center gap-1 -outline-offset-4 ${
                  active ? 'text-sakura' : 'text-muted'
                }`}
              >
                {active && <span aria-hidden className="absolute -top-px h-0.5 w-7 bg-sakura" />}
                <Icon size={21} strokeWidth={1.5} aria-hidden />
                <span className="text-[11px] whitespace-nowrap">{label}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
