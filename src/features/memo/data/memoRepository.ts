import { createPersistentStore, useStore } from '../../../lib/persistentStore'
import type { DateKey } from '../../../lib/date'
import { isMemos, type Memo, type MemoTagId } from './memo'

/**
 * メモの読み書き窓口。画面側はここの関数だけを使い、保存方法を知らない。
 * GAS（スプレッドシート）との同期は、このファイルの中に足す。
 * 書き込み系の関数は、保存できたら true を返す。
 */
export const MEMOS_KEY = 'memos'

export interface MemoInput {
  text: string
  dueDate: DateKey | null
}

const store = createPersistentStore<Memo[]>(MEMOS_KEY, [], isMemos)

// crypto.randomUUID は https 以外（PCのIPアドレスでスマホから開く場合など）で使えないため自前で作る
const createId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

function patchMemo(id: string, patch: Partial<Memo>): boolean {
  const updatedAt = new Date().toISOString()
  return store.update((memos) => memos.map((memo) => (memo.id === id ? { ...memo, ...patch, updatedAt } : memo)))
}

export const useMemos = () => useStore(store)

export const getMemos = () => store.get()

export function addMemo(tag: MemoTagId, input: MemoInput): boolean {
  const now = new Date().toISOString()
  const memo: Memo = { id: createId(), tag, ...input, done: false, createdAt: now, updatedAt: now }
  return store.update((memos) => [memo, ...memos])
}

export const editMemo = (id: string, input: MemoInput) => patchMemo(id, input)

export const setMemoDone = (id: string, done: boolean) => patchMemo(id, { done })

export const deleteMemo = (id: string) => store.update((memos) => memos.filter((memo) => memo.id !== id))
