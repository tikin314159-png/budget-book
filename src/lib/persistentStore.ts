import { useSyncExternalStore } from 'react'
import { loadData, onExternalChange, saveData } from './storage'

export interface PersistentStore<T> {
  get: () => T
  /** 保存に成功したときだけ反映し、成否を返す */
  update: (change: (current: T) => T) => boolean
  subscribe: (listener: () => void) => () => void
}

/** 保存データと画面表示を同期させる小さなストア */
export function createPersistentStore<T>(
  key: string,
  fallback: T,
  isValid: (value: unknown) => value is T,
): PersistentStore<T> {
  const read = (): T => {
    const stored = loadData<unknown>(key, fallback)
    return isValid(stored) ? stored : fallback
  }

  let value = read()
  const listeners = new Set<() => void>()
  const notify = () => listeners.forEach((listener) => listener())

  onExternalChange(key, () => {
    value = read()
    notify()
  })

  return {
    get: () => value,
    update(change) {
      // 別タブでの変更を消さないよう、必ず最新の保存内容を元に書き換える
      const next = change(read())
      if (!saveData(key, next)) return false
      value = next
      notify()
      return true
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

export function useStore<T>(store: PersistentStore<T>): T {
  return useSyncExternalStore(store.subscribe, store.get)
}
