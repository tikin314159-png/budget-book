import { useSyncExternalStore } from 'react'
import { loadData, onExternalChange, replaceAllData, saveData } from './storage'

/** まだ保存していない変更。commitAll に渡すと保存される */
export interface StagedChange {
  key: string
  value: unknown
  apply: () => void
}

export interface PersistentStore<T> {
  get: () => T
  /** 別タブでの変更も含めた、最新の保存内容 */
  latest: () => T
  /** 保存に成功したときだけ反映し、成否を返す */
  update: (change: (current: T) => T) => boolean
  stage: (next: T) => StagedChange
  subscribe: (listener: () => void) => () => void
}

/**
 * 保存データと画面表示を同期させる小さなストア。
 * 保存形式を変えたときは、upgrade で古い形式を今の形式に直してから読む。
 */
export function createPersistentStore<T>(
  key: string,
  fallback: T,
  isValid: (value: unknown) => value is T,
  upgrade: (value: unknown) => unknown = (value) => value,
): PersistentStore<T> {
  const read = (): T => {
    const stored = upgrade(loadData<unknown>(key, fallback))
    return isValid(stored) ? stored : fallback
  }

  let value = read()
  const listeners = new Set<() => void>()
  const set = (next: T) => {
    value = next
    listeners.forEach((listener) => listener())
  }

  onExternalChange(key, () => set(read()))

  return {
    get: () => value,
    latest: read,
    update(change) {
      // 別タブでの変更を消さないよう、必ず最新の保存内容を元に書き換える
      const next = change(read())
      if (!saveData(key, next)) return false
      set(next)
      return true
    },
    stage: (next) => ({ key, value: next, apply: () => set(next) }),
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

/** 複数のデータをまとめて保存する。1つでも失敗したら、どれも変更せず false を返す */
export function commitAll(changes: readonly StagedChange[]): boolean {
  if (!replaceAllData(Object.fromEntries(changes.map(({ key, value }) => [key, value])))) return false
  changes.forEach((change) => change.apply())
  return true
}

export function useStore<T>(store: PersistentStore<T>): T {
  return useSyncExternalStore(store.subscribe, store.get)
}
