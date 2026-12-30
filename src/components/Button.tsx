import type { ButtonHTMLAttributes } from 'react'

const VARIANTS = {
  primary: 'border-sakura/80 bg-sakura/15 text-sakura',
  secondary: 'border-brass/70 text-parchment',
  danger: 'border-[#b0605f] text-[#e59a95]',
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof VARIANTS
}

export function Button({ variant = 'secondary', className = '', ...props }: Props) {
  return (
    <button
      type="button"
      {...props}
      className={`flex min-h-11 items-center justify-center gap-2 rounded border px-4 text-sm disabled:cursor-default disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
    />
  )
}
