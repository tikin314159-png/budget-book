import { loadData, replaceAllData } from '../../lib/storage'
import { BACKUP_SECTIONS } from './sections'

const APP_ID = 'portal-app'
/** 形式を互換性のない形に変えたら上げる */
const BACKUP_VERSION = 1

export interface Backup {
  app: typeof APP_ID
  version: number
  exportedAt: string
  data: Record<string, unknown>
}

export type ParseResult = { ok: true; backup: Backup } | { ok: false; error: string }

export function createBackup(): Backup {
  const data: Record<string, unknown> = {}
  for (const { key, fallback } of BACKUP_SECTIONS) {
    const value = loadData<unknown>(key, fallback)
    if (value !== undefined) data[key] = value
  }
  return { app: APP_ID, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), data }
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** 形式を検証し、このアプリが知っているデータだけを取り出す。ここでは何も書き換えない */
export function parseBackup(text: string): ParseResult {
  let raw: unknown
  try {
    raw = JSON.parse(text.replace(/^\uFEFF/, '').trim())
  } catch {
    return { ok: false, error: 'JSONとして読み取れませんでした。途中で切れていないか確認してください。' }
  }
  if (!isObject(raw) || raw.app !== APP_ID || !isObject(raw.data)) {
    return { ok: false, error: 'このアプリのバックアップではないようです。' }
  }
  if (typeof raw.version !== 'number' || !Number.isInteger(raw.version) || raw.version < 1) {
    return { ok: false, error: 'バックアップのバージョンが正しくありません。' }
  }
  if (raw.version > BACKUP_VERSION) {
    return { ok: false, error: '新しいバージョンのアプリで作られたバックアップのため、復元できません。' }
  }
  if (typeof raw.exportedAt !== 'string' || Number.isNaN(Date.parse(raw.exportedAt))) {
    return { ok: false, error: 'バックアップの出力日時が正しくありません。' }
  }

  const data: Record<string, unknown> = {}
  for (const { key, label, isValid } of BACKUP_SECTIONS) {
    if (!Object.hasOwn(raw.data, key)) continue
    if (!isValid(raw.data[key])) return { ok: false, error: `「${label}」のデータが壊れているため、復元できません。` }
    data[key] = raw.data[key]
  }
  if (Object.keys(data).length === 0) return { ok: false, error: '復元できるデータが入っていません。' }

  return { ok: true, backup: { app: APP_ID, version: raw.version, exportedAt: raw.exportedAt, data } }
}

/** 成功したら、全機能に反映するためページの再読み込みが必要 */
export const restoreBackup = (backup: Backup): boolean => replaceAllData(backup.data)
