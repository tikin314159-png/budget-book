import { useSyncExternalStore } from 'react'
import { loadData, saveData } from './storage'

/**
 * 優先度付き「…」キュー。
 * 各タブの機能が enqueueTalk() で未読のリマインド・雑談を積み、
 * ホーム画面が dequeueTalk() で1件ずつ取り出して再生する。
 */
export type Emotion = 'normal' | 'smile' | 'scold' | 'worry'
export type TalkPriority = 'high' | 'normal' | 'low'

export interface TalkItem {
  /** 同じ id の未読は1件にまとめる（内容は新しい方で上書き） */
  id: string
  text: string
  emotion: Emotion
  priority: TalkPriority
}

const STORAGE_KEY = 'talkQueue'
const PRIORITY_ORDER: Record<TalkPriority, number> = { high: 0, normal: 1, low: 2 }

let queue: readonly TalkItem[] = loadData<TalkItem[]>(STORAGE_KEY, [])
const listeners = new Set<() => void>()

function update(next: readonly TalkItem[]) {
  queue = next
  saveData(STORAGE_KEY, next)
  listeners.forEach((notify) => notify())
}

export function enqueueTalk(item: TalkItem): void {
  const rest = queue.filter((queued) => queued.id !== item.id)
  // sort は安定なので、同じ優先度の中では積んだ順が保たれる
  update([...rest, item].sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]))
}

export function dequeueTalk(): TalkItem | undefined {
  const [next, ...rest] = queue
  if (next) update(rest)
  return next
}

/** 用件が済んだリマインドなどを、再生前に取り下げる */
export function removeTalk(id: string): void {
  if (queue.some((item) => item.id === id)) update(queue.filter((item) => item.id !== id))
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useUnreadTalkCount(): number {
  return useSyncExternalStore(subscribe, () => queue.length)
}
