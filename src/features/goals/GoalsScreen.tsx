import { Lamp, ScrollText, Star, Telescope } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../components/Button'
import { DailySection } from './daily/DailySection'
import { KpiSection } from './kpi/KpiSection'
import { useReports } from './reports/reportRepository'
import { ReportsModal } from './reports/ReportsModal'
import { GoalEditModal } from './vision/GoalEditModal'
import { goalText, useGoals } from './vision/goalRepository'

type OpenModal = 'value' | 'thisYear' | 'future' | 'reports'

export function GoalsScreen() {
  const goals = useGoals()
  const hasUnreadReport = useReports().some((report) => report.readAt === null)
  const [modal, setModal] = useState<OpenModal | null>(null)
  const [saveFailed, setSaveFailed] = useState(false)
  const value = goalText(goals, 'value')
  const thisYear = goalText(goals, 'thisYear')

  const close = () => setModal(null)
  const handleSaved = (saved: boolean) => setSaveFailed(!saved)

  return (
    <section aria-label="目標達成" className="flex h-full flex-col">
      <h1 className="sr-only">目標達成</h1>

      <div className="shrink-0 border-b border-brass/40 pt-[env(safe-area-inset-top)]">
        <button
          type="button"
          aria-label={`バリューランタンを編集：${value || '未設定'}`}
          onClick={() => setModal('value')}
          className="flex h-11 w-full items-center justify-center gap-2 px-4 text-xs -outline-offset-4"
        >
          <Lamp size={14} strokeWidth={1.5} aria-hidden className="shrink-0 text-[#d0b983]" />
          <span className={`truncate ${value ? '' : 'text-muted'}`}>{value || '大切にしたい価値観を灯す'}</span>
        </button>
      </div>

      {saveFailed && (
        <p role="alert" className="shrink-0 px-3 pt-2 text-xs text-[#e59a95]">
          変更を保存できませんでした。
        </p>
      )}

      <div data-testid="goals-scroll" className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-3 pb-6">
        <section aria-label="北極星" className="flex flex-col gap-2">
          <button
            type="button"
            aria-label={`今年の目標を編集：${thisYear || '未設定'}`}
            onClick={() => setModal('thisYear')}
            className="antique-frame rounded bg-panel px-5 py-4 text-left"
          >
            <span className="mb-1.5 flex items-center gap-1.5 text-xs text-sakura">
              <Star size={13} strokeWidth={1.5} aria-hidden />
              今年の目標
            </span>
            <span
              className={`block text-[15px] leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap ${thisYear ? '' : 'text-muted'}`}
            >
              {thisYear || 'タップして目標を書く'}
            </span>
          </button>
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={() => setModal('future')} className="px-2 text-[13px]">
              <Telescope size={15} strokeWidth={1.5} aria-hidden />
              5年後・3年後
            </Button>
            <Button onClick={() => setModal('reports')} className="px-2 text-[13px]">
              <ScrollText size={15} strokeWidth={1.5} aria-hidden />
              月次総評
              {hasUnreadReport && (
                <span className="rounded-sm border border-sakura/70 px-1 text-[10px] leading-4 text-sakura">未読</span>
              )}
            </Button>
          </div>
        </section>

        <KpiSection period="month" onSaved={handleSaved} />
        <KpiSection period="week" onSaved={handleSaved} />
        <DailySection onSaved={handleSaved} />
      </div>

      {modal === 'value' && <GoalEditModal title="バリューランタン" kinds={['value']} onClose={close} />}
      {modal === 'thisYear' && <GoalEditModal title="北極星" kinds={['thisYear']} onClose={close} />}
      {modal === 'future' && (
        <GoalEditModal title="5年後・3年後" kinds={['fiveYears', 'threeYears']} onClose={close} />
      )}
      {modal === 'reports' && <ReportsModal onClose={close} />}
    </section>
  )
}
