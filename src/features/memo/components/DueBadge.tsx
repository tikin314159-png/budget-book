import { daysBetween, type DateKey } from '../../../lib/date'

function formatDue(dueDate: DateKey, today: DateKey): string {
  const [year, month, day] = dueDate.split('-').map(Number)
  const monthDay = `${month}/${day}`
  return dueDate.slice(0, 4) === today.slice(0, 4) || daysBetween(today, dueDate) < 180
    ? `期限 ${monthDay}`
    : `期限 ${year}/${monthDay}`
}

export function DueBadge({ dueDate, done, today }: { dueDate: DateKey; done: boolean; today: DateKey }) {
  const daysLeft = daysBetween(today, dueDate)
  let label = formatDue(dueDate, today)
  let color = 'border-brass/60 text-muted'

  if (!done) {
    if (daysLeft < 0) label = '期限切れ'
    else if (daysLeft === 0) label = '今日まで'
    else label += `（あと${daysLeft}日）`

    if (daysLeft < 0) color = 'border-[#b0605f] bg-[#b0605f]/20 text-[#e59a95]'
    else if (daysLeft <= 3) color = 'border-sakura/70 text-sakura'
  }

  return <span className={`self-start rounded-sm border px-1.5 py-0.5 text-[10px] ${color}`}>{label}</span>
}
