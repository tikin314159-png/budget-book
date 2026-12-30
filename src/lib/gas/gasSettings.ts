import { createPersistentStore, useStore } from '../persistentStore'

/**
 * GAS（Google Apps Script）の接続先。端末の localStorage にだけ保存する。
 * 秘密情報なので、バックアップの対象（sections.ts）には加えないこと。
 */
export const GAS_SETTINGS_KEY = 'gasSettings'

export interface GasSettings {
  url: string
  token: string
}

const EMPTY: GasSettings = { url: '', token: '' }

const isGasSettings = (value: unknown): value is GasSettings => {
  const settings = value as GasSettings | null
  return typeof settings?.url === 'string' && typeof settings.token === 'string'
}

const store = createPersistentStore<GasSettings>(GAS_SETTINGS_KEY, EMPTY, isGasSettings)

export const getGasSettings = () => store.get()
export const useGasSettings = () => useStore(store)
export const saveGasSettings = (settings: GasSettings) => store.update(() => settings)

export const isGasConfigured = ({ url }: GasSettings) => url !== ''

/** 合言葉を別の相手に送らないよう、GASの公開URLだけを受け付ける。正しくなければ null */
export function normalizeGasUrl(input: string): string | null {
  try {
    const url = new URL(input.trim())
    const valid = url.protocol === 'https:' && url.host === 'script.google.com' && url.pathname.endsWith('/exec')
    return valid ? url.origin + url.pathname : null
  } catch {
    return null
  }
}
