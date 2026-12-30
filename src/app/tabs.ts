import { House, Newspaper, NotebookPen, Target, Wallet, type LucideIcon } from 'lucide-react'

export type TabId = 'home' | 'goals' | 'memo' | 'budget' | 'news'

export interface TabScreenProps {
  onNavigate: (tab: TabId) => void
}

export interface TabDefinition {
  id: TabId
  label: string
  icon: LucideIcon
}

export const TABS: readonly TabDefinition[] = [
  { id: 'home', label: 'ホーム', icon: House },
  { id: 'goals', label: '目標達成', icon: Target },
  { id: 'memo', label: 'メモ', icon: NotebookPen },
  { id: 'budget', label: '家計簿', icon: Wallet },
  { id: 'news', label: 'ニュース', icon: Newspaper },
]
