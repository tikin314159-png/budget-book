import { createPersistentStore, useStore } from '../../../lib/persistentStore'
import type { DateKey } from '../../../lib/date'
import { newRecord, patchRecord } from '../../../lib/record'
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

export const useMemos = () => useStore(store)

export const getMemos = () => store.get()

export const addMemo = (tag: MemoTagId, input: MemoInput) =>
  store.update((memos) => [newRecord({ tag, ...input, done: false }), ...memos])

export const editMemo = (id: string, input: MemoInput) => store.update((memos) => patchRecord(memos, id, input))

export const setMemoDone = (id: string, done: boolean) => store.update((memos) => patchRecord(memos, id, { done }))

export const deleteMemo = (id: string) => store.update((memos) => memos.filter((memo) => memo.id !== id))
