/**
 * データ保存の窓口。各機能は localStorage を直接触らず、必ずここを通す。
 * （将来 Google Apps Script 等への同期を足すときの差し替え点）
 */
const PREFIX = 'portal:'

export function loadData<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

/** 保存できたら true。容量不足などで失敗したら false */
export function saveData<T>(key: string, value: T): boolean {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
    return true
  } catch (error) {
    console.warn(`保存に失敗しました: ${key}`, error)
    return false
  }
}

/** 複数のデータをまとめて書き換える。途中で失敗したら全て元に戻して false を返す */
export function replaceAllData(entries: Record<string, unknown>): boolean {
  const previous: [string, string | null][] = []
  try {
    for (const [key, value] of Object.entries(entries)) {
      previous.push([PREFIX + key, localStorage.getItem(PREFIX + key)])
      localStorage.setItem(PREFIX + key, JSON.stringify(value))
    }
    return true
  } catch (error) {
    console.warn('一括保存に失敗したため元に戻します', error)
    // 先に全て消して空きを作ってから書き戻す（容量不足での書き戻し失敗を防ぐ）
    for (const [key] of previous) localStorage.removeItem(key)
    for (const [key, raw] of previous) if (raw !== null) localStorage.setItem(key, raw)
    return false
  }
}

/** ブラウザの別タブでデータが変わったときに知らせる */
export function onExternalChange(key: string, listener: () => void): () => void {
  const handle = (event: StorageEvent) => {
    if (event.key === null || event.key === PREFIX + key) listener()
  }
  window.addEventListener('storage', handle)
  return () => window.removeEventListener('storage', handle)
}
