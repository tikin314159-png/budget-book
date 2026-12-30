import { useCallback, useSyncExternalStore } from 'react'
import { TABS, type TabId } from './tabs'

function readTab(): TabId {
  const id = window.location.hash.slice(1)
  return TABS.find((tab) => tab.id === id)?.id ?? 'home'
}

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

/** 表示中のタブを URL の # と同期する（スマホの「戻る」操作でも前のタブへ戻れる） */
export function useHashTab() {
  const tab = useSyncExternalStore(subscribe, readTab)
  const navigate = useCallback((next: TabId) => {
    window.location.hash = next
  }, [])
  return [tab, navigate] as const
}
