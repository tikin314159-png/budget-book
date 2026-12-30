import { useEffect, useEffectEvent } from 'react'

const CHECK_MS = 60 * 1000

/**
 * 表示したとき・画面を開き直したとき・一定時間ごとに refresh を呼ぶ。
 * source（取得元）が変わるとすぐ取り直し、null の間は何もしない。
 */
export function useRefreshWhileVisible(source: string | null, intervalMs: number, refresh: () => void): void {
  const onRefresh = useEffectEvent(refresh)

  useEffect(() => {
    if (source === null) return
    let lastAttempt = 0
    const check = () => {
      if (document.hidden || Date.now() - lastAttempt < intervalMs) return
      lastAttempt = Date.now()
      onRefresh()
    }
    check()
    const timer = window.setInterval(check, CHECK_MS)
    document.addEventListener('visibilitychange', check)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [source, intervalMs])
}
