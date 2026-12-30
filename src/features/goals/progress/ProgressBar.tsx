/** 数値は必ず文字でも添えるため、読み上げの対象にはしない */
export function ProgressBar({ percent, className = 'h-1' }: { percent: number; className?: string }) {
  return (
    <div aria-hidden className={`overflow-hidden rounded-full bg-parchment/15 ${className}`}>
      <div className="h-full rounded-full bg-sakura" style={{ width: `${percent}%` }} />
    </div>
  )
}
