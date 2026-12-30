import { useCallback, useEffect, useState } from 'react'
import type { Line } from '../data/lines'

const SHORT_TEXT_MAX = 35
const SHORT_MS = 6000
const LONG_MS = 10000

function durationOf(text: string): number {
  return [...text].length <= SHORT_TEXT_MAX ? SHORT_MS : LONG_MS
}

/** 吹き出しの表示と自動消去。speech が null に戻ると表情も通常顔へ戻る */
export function useSpeech() {
  const [speech, setSpeech] = useState<Line | null>(null)

  useEffect(() => {
    if (!speech) return
    const timer = window.setTimeout(() => setSpeech(null), durationOf(speech.text))
    return () => window.clearTimeout(timer)
  }, [speech])

  // 毎回新しいオブジェクトにして、同じセリフでも表示時間を数え直す
  const speak = useCallback((line: Line) => setSpeech({ ...line }), [])
  const dismiss = useCallback(() => setSpeech(null), [])

  return { speech, speak, dismiss }
}
