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

export function saveData<T>(key: string, value: T): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch (error) {
    console.warn(`保存に失敗しました: ${key}`, error)
  }
}
