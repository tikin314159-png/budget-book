import { Image, Shirt, type LucideIcon } from 'lucide-react'
import { TABS, type TabId } from '../../../app/tabs'

interface Props {
  onNavigate: (tab: TabId) => void
  outfitLabel: string
  onNextOutfit: () => void
  canChangeBackground: boolean
  onNextBackground: () => void
}

interface ActionButtonProps {
  icon: LucideIcon
  label: string
  ariaLabel?: string
  disabled?: boolean
  onClick: () => void
}

function ActionButton({ icon: Icon, label, ariaLabel, disabled, onClick }: ActionButtonProps) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onClick}
      className="flex h-11 w-12 flex-col [@media(max-height:600px)]:h-9 items-center justify-center gap-0.5 rounded border border-brass/70 bg-panel/80 text-parchment active:border-sakura active:text-sakura disabled:cursor-default disabled:opacity-45"
    >
      <Icon size={17} strokeWidth={1.5} aria-hidden />
      <span className="text-[9px] leading-none whitespace-nowrap">{label}</span>
    </button>
  )
}

export function QuickActions(props: Props) {
  return (
    <div className="absolute top-24 right-2 z-10 flex flex-col gap-1.5 [@media(max-height:600px)]:gap-1">
      {TABS.filter((tab) => tab.id !== 'home').map(({ id, label, icon }) => (
        <ActionButton key={id} icon={icon} label={label} onClick={() => props.onNavigate(id)} />
      ))}
      <ActionButton
        icon={Shirt}
        label={props.outfitLabel}
        ariaLabel={`衣装・帽子を切り替える（現在：${props.outfitLabel}）`}
        onClick={props.onNextOutfit}
      />
      <ActionButton
        icon={Image}
        label="背景"
        ariaLabel="背景を切り替える"
        disabled={!props.canChangeBackground}
        onClick={props.onNextBackground}
      />
    </div>
  )
}
