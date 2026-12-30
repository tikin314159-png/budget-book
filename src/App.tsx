import type { ComponentType } from 'react'
import type { TabId, TabScreenProps } from './app/tabs'
import { useHashTab } from './app/useHashTab'
import { BottomNav } from './components/BottomNav'
import { ErrorBoundary } from './components/ErrorBoundary'
import { BudgetScreen } from './features/budget/BudgetScreen'
import { useFinanceAutomation } from './features/budget/useFinanceAutomation'
import { useDailyTalks } from './features/dailyTalks/useDailyTalks'
import { GoalsScreen } from './features/goals/GoalsScreen'
import { useReportTalks } from './features/goals/reports/useReportTalks'
import { useGoalsRollover } from './features/goals/useGoalsRollover'
import { HomeScreen } from './features/home/HomeScreen'
import { MemoScreen } from './features/memo/MemoScreen'
import { useReminderTalks } from './features/memo/reminders/useReminderTalks'
import { NewsScreen } from './features/news/NewsScreen'
import { useNewsRefresh } from './features/news/useNewsRefresh'

const SCREENS: Record<TabId, ComponentType<TabScreenProps>> = {
  home: HomeScreen,
  goals: GoalsScreen,
  memo: MemoScreen,
  budget: BudgetScreen,
  news: NewsScreen,
}

export function App() {
  const [tab, navigate] = useHashTab()
  const Screen = SCREENS[tab]
  useReminderTalks()
  useReportTalks()
  useGoalsRollover()
  useFinanceAutomation()
  useNewsRefresh()
  useDailyTalks()

  return (
    <div className="flex h-dvh items-center justify-center">
      <div className="flex h-full w-full max-w-[430px] flex-col overflow-hidden sm:max-h-[932px] sm:border-x sm:border-brass/50">
        <main className="night-backdrop min-h-0 flex-1">
          {/* key により、エラー表示はタブを切り替えると解除される */}
          <ErrorBoundary key={tab}>
            <Screen onNavigate={navigate} />
          </ErrorBoundary>
        </main>
        <BottomNav current={tab} onNavigate={navigate} />
      </div>
    </div>
  )
}
