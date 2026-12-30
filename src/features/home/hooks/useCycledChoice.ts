import { useState } from 'react'
import { loadData, saveData } from '../../../lib/storage'

/** 選択肢を順番に切り替え、選んだものを保存する（衣装・背景用） */
export function useCycledChoice<T extends { id: string }>(storageKey: string, options: readonly T[]) {
  const [id, setId] = useState(() => loadData(storageKey, options[0].id))
  // 保存済みの選択肢が後から削除されていた場合は先頭に戻す
  const index = Math.max(0, options.findIndex((option) => option.id === id))

  const next = () => {
    const nextId = options[(index + 1) % options.length].id
    setId(nextId)
    saveData(storageKey, nextId)
  }

  return [options[index], next] as const
}
