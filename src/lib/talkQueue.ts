import { useSyncExternalStore } from 'react'
import { loadData, saveData } from './storage'

/**
 * 優先度付き「…」キュー。
 * 各タブの機能が enqueueTalk() / syncTalks() で未読のリマインド・雑談を積み、
 * ホーム画面が dequeueTalk() で1件ずつ取り出して再生する。
 */
const EMOTIONS = ['normal', 'smile', 'scold', 'worry'] as const
export type Emotion = (typeof EMOTIONS)[number]

/** high は最優先の「忘れ防止」リマインド用 */
const PRIORITIES = ['high', 'normal', 'low'] as const
export type TalkPriority = (typeof PRIORITIES)[number]

/** 吹き出しに添えるボタン。target ごとの開き方はホーム画面が決める */
export interface TalkAction {
  target: 'monthlyReports'
  label: string
}

export interface TalkItem {
  /** '種類:名前' の形。同じ id の未読は1件にまとめる（内容は新しい方で上書き） */
  id: string
  text: string
  emotion: Emotion
  priority: TalkPriority
  action?: TalkAction
}

export const TALK_QUEUE_KEY = 'talkQueue'

const isTalkAction = (action: TalkAction | null) =>
  action?.target === 'monthlyReports' && typeof action.label === 'string'

export function isTalkItems(value: unknown): value is TalkItem[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        typeof item?.id === 'string' &&
        typeof item.text === 'string' &&
        EMOTIONS.includes(item.emotion) &&
        PRIORITIES.includes(item.priority) &&
        (item.action === undefined || isTalkAction(item.action)),
    )
  )
}

function loadQueue(): readonly TalkItem[] {
  const stored = loadData<unknown>(TALK_QUEUE_KEY, [])
  return isTalkItems(stored) ? stored : []
}

let queue = loadQueue()
const listeners = new Set<() => void>()
const playedListeners = new Set<(item: TalkItem) => void>()

function update(next: readonly TalkItem[]) {
  queue = next
  saveData(TALK_QUEUE_KEY, next)
  listeners.forEach((notify) => notify())
}

/** sort は安定なので、同じ優先度の中では積んだ順が保たれる */
function sorted(items: readonly TalkItem[]): TalkItem[] {
  return [...items].sort((a, b) => PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority))
}

export function enqueueTalk(item: TalkItem): void {
  update(sorted([...queue.filter((queued) => queued.id !== item.id), item]))
}

/** 指定した種類（id の ':' より前）の未読を、渡した一覧とそっくり入れ替える */
export function syncTalks(kind: string, items: readonly TalkItem[]): void {
  const others = queue.filter((queued) => !queued.id.startsWith(`${kind}:`))
  const next = sorted([...others, ...items])
  if (JSON.stringify(next) !== JSON.stringify(queue)) update(next)
}

export function dequeueTalk(): TalkItem | undefined {
  const [next, ...rest] = queue
  if (!next) return undefined
  update(rest)
  playedListeners.forEach((listener) => listener(next))
  return next
}

/** 再生された（＝ユーザーが聞いた）ことを、積んだ側の機能が受け取る */
export function onTalkPlayed(listener: (item: TalkItem) => void): () => void {
  playedListeners.add(listener)
  return () => playedListeners.delete(listener)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useUnreadTalkCount(): number {
  return useSyncExternalStore(subscribe, () => queue.length)
}
