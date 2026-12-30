import type { ButtonHTMLAttributes } from 'react'

const VARIANTS = {
  frame: 'double-frame',
  filled: 'rounded-md bg-sakura font-medium text-[#2b1a26]',
  danger: 'rounded-md border border-[#b0605f] text-[#e59a95]',
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof VARIANTS
}

/** 目標達成タブ共通のボタン。高さと文字サイズは className で指定する */
export function ActionButton({ variant = 'frame', className = 'h-11 text-[13px]', ...props }: Props) {
  return (
    <button
      type="button"
      {...props}
      className={`flex items-center justify-center gap-1.5 whitespace-nowrap disabled:cursor-default disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
    />
  )
}
