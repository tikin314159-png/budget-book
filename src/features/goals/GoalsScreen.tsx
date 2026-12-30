import { Flame, Sparkle } from 'lucide-react'
import { useState } from 'react'
import { useToday } from '../../lib/date'
import { ActionButton } from './components/ActionButton'
import { useDailyLogs, useDailyState } from './daily/dailyRepository'
import { countResults, DAY_START_HOUR } from './daily/dailyRules'
import { DailySection } from './daily/DailySection'
import { KpiCard } from './kpi/KpiCard'
import type { GoalKind } from './vision/goal'
import { GoalEditModal } from './vision/GoalEditModal'
import { goalText, useGoals } from './vision/goalRepository'

const VALUE_KINDS = ['value', 'value2'] as const

const GLOW_CLASS = 'shrink-0 text-gold drop-shadow-[0_0_5px_rgb(217_179_128/45%)]'

function MonthlyResults() {
  const logs = useDailyLogs()
  const state = useDailyState()
  const month = useToday(DAY_START_HOUR).slice(0, 7)
  const { exploit, explore } = countResults(logs, state, month)
  const total = exploit + explore
  const rate = total === 0 ? 0 : Math.round((explore / total) * 100)

  return (
    <p className="mt-2 text-center text-[11px] text-muted tabular-nums">
      今月の実績：活用 {exploit} / 探索 {explore}（探索 {rate}%）
    </p>
  )
}

export function GoalsScreen() {
  const goals = useGoals()
  const [editing, setEditing] = useState<{ title: string; kinds: readonly GoalKind[] } | null>(null)
  const thisYear = goalText(goals, 'thisYear')

  return (
    <section aria-label="目標達成" className="night-backdrop h-full">
      <h1 className="sr-only">目標達成</h1>

      <div
        data-testid="goals-scroll"
        className="flex h-full flex-col gap-4 overflow-y-auto px-3.5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-5"
      >
        <button
          type="button"
          aria-label={`バリューランタンを編集：${VALUE_KINDS.map((kind) => goalText(goals, kind)).join('、')}`}
          onClick={() => setEditing({ title: 'バリューランタン', kinds: VALUE_KINDS })}
          className="double-frame grid h-12 shrink-0 grid-cols-2 items-center gap-2 px-3 font-serif text-sm tracking-wider"
        >
          {VALUE_KINDS.map((kind) => {
            const text = goalText(goals, kind)
            return (
              <span key={kind} className="flex min-w-0 items-center justify-center gap-2">
                <Flame size={15} strokeWidth={1.75} aria-hidden className={GLOW_CLASS} />
                <span className={`truncate ${text ? '' : 'text-muted'}`}>{text || '未設定'}</span>
              </span>
            )
          })}
        </button>

        <section aria-label="北極星・長期目標">
          <h2 className="mb-2 flex items-center gap-2 font-serif text-[15px] tracking-wider">
            <Sparkle size={15} strokeWidth={1.75} aria-hidden className={GLOW_CLASS} />
            北極星・長期目標
          </h2>
          <button
            type="button"
            onClick={() => setEditing({ title: '今年の目標', kinds: ['thisYear'] })}
            className="double-frame block w-full px-4 py-3 text-left"
          >
            <span className="block text-[11px] tracking-widest text-muted">今年の目標</span>
            <span
              className={`mt-1 block font-serif text-base leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap ${thisYear ? '' : 'text-muted'}`}
            >
              {thisYear || 'タップして今年の目標を書く'}
            </span>
          </button>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <ActionButton
              onClick={() => setEditing({ title: '5年後', kinds: ['fiveYears'] })}
              className="h-9 text-[13px]"
            >
              <Sparkle size={11} fill="currentColor" aria-hidden className={GLOW_CLASS} />
              5年後
            </ActionButton>
            <ActionButton
              onClick={() => setEditing({ title: '3年後', kinds: ['threeYears'] })}
              className="h-9 text-[13px]"
            >
              <Sparkle size={11} fill="currentColor" aria-hidden className={GLOW_CLASS} />
              3年後
            </ActionButton>
          </div>
        </section>

        <section aria-label="KPI">
          <div className="grid grid-cols-2 gap-2">
            <KpiCard period="month" />
            <KpiCard period="week" />
          </div>
          <MonthlyResults />
        </section>

        <DailySection />
      </div>

      {editing && <GoalEditModal title={editing.title} kinds={editing.kinds} onClose={() => setEditing(null)} />}
    </section>
  )
}
