import { TABS, type TabId } from '../app/tabs'

interface Props {
  current: TabId
  onNavigate: (tab: TabId) => void
}

export function BottomNav({ current, onNavigate }: Props) {
  return (
    <nav
      aria-label="メインメニュー"
      className="shrink-0 border-t border-brass/60 bg-panel pb-[env(safe-area-inset-bottom)]"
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
                className={`flex h-full w-full flex-col items-center justify-center gap-1 border-t-2 -outline-offset-4 ${
                  active ? 'border-sakura text-sakura' : 'border-transparent text-muted'
                }`}
              >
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
