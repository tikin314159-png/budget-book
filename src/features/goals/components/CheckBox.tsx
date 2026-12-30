import { Check } from 'lucide-react'

interface Props {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}

export function CheckBox({ label, checked, onChange }: Props) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`flex size-11 shrink-0 items-center justify-center ${checked ? 'text-sakura' : 'text-brass'}`}
    >
      <span className="flex size-5 items-center justify-center rounded-sm border border-current">
        {checked && <Check size={15} strokeWidth={2.5} aria-hidden />}
      </span>
    </button>
  )
}
