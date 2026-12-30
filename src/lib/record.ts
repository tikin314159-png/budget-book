/**
 * 一覧で保存するデータの共通部分。
 * id と updatedAt は、将来の GAS（スプレッドシート）同期で突き合わせと新旧比較に使う。
 */
export interface StoredRecord {
  id: string
  /** ISO 8601 */
  createdAt: string
  updatedAt: string
}

// crypto.randomUUID は https 以外（PCのIPアドレスでスマホから開く場合など）で使えないため自前で作る
export const createId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

export function newRecord<T extends object>(fields: T): T & StoredRecord {
  const now = new Date().toISOString()
  return { ...fields, id: createId(), createdAt: now, updatedAt: now }
}

export function patchRecord<T extends StoredRecord>(records: readonly T[], id: string, patch: Partial<T>): T[] {
  const updatedAt = new Date().toISOString()
  return records.map((record) => (record.id === id ? { ...record, ...patch, updatedAt } : record))
}

export const isTimestamp = (value: unknown): value is string =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value))

/** 共通部分と、機能ごとの項目（isFields）の両方が正しい一覧かどうか */
export function isRecordsOf<T extends StoredRecord>(value: unknown, isFields: (record: T) => boolean): value is T[] {
  return (
    Array.isArray(value) &&
    value.every(
      (record) =>
        typeof record?.id === 'string' &&
        isTimestamp(record.createdAt) &&
        isTimestamp(record.updatedAt) &&
        isFields(record),
    )
  )
}
