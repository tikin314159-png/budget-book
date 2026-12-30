import { useEffect, useState } from 'react'

const INTERVAL_MS = 6000
const JITTER_MS = 500
const CLOSED_MS = 150

/** 約6秒ごとに一瞬だけ true になる。enabled が false の間はまばたきしない */
export function useBlink(enabled: boolean): boolean {
  const [closed, setClosed] = useState(false)

  useEffect(() => {
    if (!enabled) return
    let timer: number
    const open = () => {
      setClosed(false)
      timer = window.setTimeout(close, INTERVAL_MS + (Math.random() * 2 - 1) * JITTER_MS)
    }
    const close = () => {
      setClosed(true)
      timer = window.setTimeout(open, CLOSED_MS)
    }
    open()
    return () => window.clearTimeout(timer)
  }, [enabled])

  return enabled && closed
}
