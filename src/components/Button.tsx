import type { ButtonHTMLAttributes } from 'react'

const VARIANTS = {
  primary: 'rounded-md bg-sakura font-medium text-plum',
  secondary: 'double-frame',
  danger: 'rounded-md border border-[#b0605f] text-[#e59a95]',
}

const SIZES = {
  md: 'min-h-11 px-3 text-[13px]',
  sm: 'min-h-9 px-2.5 text-xs',
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof VARIANTS
  size?: keyof typeof SIZES
}

export function Button({ variant = 'secondary', size = 'md', className = '', ...props }: Props) {
  return (
    <button
      type="button"
      {...props}
      className={`flex items-center justify-center gap-1.5 whitespace-nowrap disabled:cursor-default disabled:opacity-40 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
    />
  )
}
