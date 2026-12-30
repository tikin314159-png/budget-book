const DATE_FORMAT = new Intl.DateTimeFormat('ja-JP', { month: 'long', day: 'numeric', weekday: 'short' })

const pad = (value: number) => String(value).padStart(2, '0')

export function Clock({ now }: { now: Date }) {
  return (
    <div>
      <p className="text-xs whitespace-nowrap text-muted">{DATE_FORMAT.format(now)}</p>
      <time dateTime={now.toISOString()} className="flex items-baseline gap-1 font-serif tabular-nums">
        <span className="text-3xl leading-tight">
          {pad(now.getHours())}:{pad(now.getMinutes())}
        </span>
        <span className="text-xs text-muted">{pad(now.getSeconds())}</span>
      </time>
    </div>
  )
}
