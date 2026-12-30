import type { ComponentType } from 'react'
import type { TabId, TabScreenProps } from './app/tabs'
import { useHashTab } from './app/useHashTab'
import { BottomNav } from './components/BottomNav'
import { ErrorBoundary } from './components/ErrorBoundary'
import { BudgetScreen } from './features/budget/BudgetScreen'
import { useDailyRollover } from './features/goals/daily/useDailyRollover'
import { GoalsScreen } from './features/goals/GoalsScreen'
import { useReportTalks } from './features/goals/reports/useReportTalks'
import { HomeScreen } from './features/home/HomeScreen'
import { MemoScreen } from './features/memo/MemoScreen'
import { useReminderTalks } from './features/memo/reminders/useReminderTalks'
import { NewsScreen } from './features/news/NewsScreen'

const SCREENS: Record<TabId, ComponentType<TabScreenProps>> = {
  home: HomeScreen,
  goals: GoalsScreen,
  memo: MemoScreen,
  budget: BudgetScreen,
  news: NewsScreen,
}

/** 下部ナビも含めて配色を変えるタブ。書いていないタブは標準の配色になる */
const TAB_THEMES: Partial<Record<TabId, string>> = { goals: 'theme-night' }

export function App() {
  const [tab, navigate] = useHashTab()
  const Screen = SCREENS[tab]
  useReminderTalks()
  useReportTalks()
  useDailyRollover()

  return (
    <div className="flex h-dvh items-center justify-center">
      <div
        className={`flex h-full w-full max-w-[430px] flex-col overflow-hidden bg-ink sm:max-h-[932px] sm:border-x sm:border-brass/50 ${TAB_THEMES[tab] ?? ''}`}
      >
        <main className="min-h-0 flex-1">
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
