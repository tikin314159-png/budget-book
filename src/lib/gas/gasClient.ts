import { getGasSettings, isGasConfigured, type GasSettings } from './gasSettings'

/** GASとの通信窓口。失敗はすべて、そのまま画面に出せる文面の GasError にする */
export class GasError extends Error {}

export type GasResponse = Record<string, unknown> & { ok: true }

const TIMEOUT_MS = 60_000

async function fetchText(url: string, init: RequestInit): Promise<string> {
  try {
    const response = await fetch(url, {
      ...init,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!response.ok) throw new GasError(`GASに接続できませんでした（${response.status}）。URLを確認してください。`)
    return await response.text()
  } catch (error) {
    if (error instanceof GasError) throw error
    if (error instanceof DOMException && error.name === 'TimeoutError') {
      throw new GasError('GASの応答がありませんでした。時間をおいてもう一度お試しください。')
    }
    throw new GasError('GASと通信できませんでした。電波の状態と、GASの公開設定を確認してください。')
  }
}

async function request(url: string, init: RequestInit): Promise<GasResponse> {
  const text = await fetchText(url, init)
  let body: { ok?: unknown; error?: unknown } | null
  try {
    body = JSON.parse(text)
  } catch {
    // ログイン画面やエラー画面のHTMLが返った場合など
    throw new GasError('GASから想定外の応答が返りました。URLと公開設定を確認してください。')
  }
  if (body?.ok !== true) {
    const reason = typeof body?.error === 'string' ? `：${body.error.slice(0, 100)}` : '。合言葉を確認してください。'
    throw new GasError(`GASがエラーを返しました${reason}`)
  }
  return body as GasResponse
}

function requireConfigured(settings: GasSettings): GasSettings {
  if (!isGasConfigured(settings)) throw new GasError('歯車設定からGAS URLを設定してください。')
  return settings
}

export async function gasGet(action: string, params: Record<string, string> = {}): Promise<GasResponse> {
  const { url, token } = requireConfigured(getGasSettings())
  return request(`${url}?${new URLSearchParams({ action, token, ...params })}`, { method: 'GET' })
}

/** fields は、token・action と同じ階層に並べて送る */
export async function gasPost(action: string, fields: Record<string, unknown>): Promise<GasResponse> {
  const { url, token } = requireConfigured(getGasSettings())
  return request(url, {
    method: 'POST',
    // application/json にするとCORSプリフライトが発生し、GASでは失敗する
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ ...fields, token, action }),
  })
}

export const errorText = (error: unknown): string =>
  error instanceof GasError ? error.message : '処理中に問題が起きました。もう一度お試しください。'
