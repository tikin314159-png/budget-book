import { createPersistentStore, useStore } from '../persistentStore'
import { GasError, gasPost } from './gasClient'
import { getGasSettings, type GasSettings } from './gasSettings'

/** Discordへの通知。Webhook URL は GAS 側だけが持ち、アプリは GAS に本文を渡すだけ */

/** task は #タスク、report は #月次レポート */
export type DiscordChannel = 'task' | 'report'

/** Discordの1投稿の上限は2000文字。GAS側で見出しなどが足されても収まるよう余裕を持たせる */
const MAX_LENGTH = 1900

/** 長い本文を、なるべく改行の位置で分ける */
export function splitContent(content: string, max = MAX_LENGTH): string[] {
  const parts: string[] = []
  let rest = content.trim()
  while (rest.length > max) {
    const newline = rest.lastIndexOf('\n', max)
    let end = newline > 0 ? newline : max
    // 絵文字などを途中で切らない
    if (/[\uD800-\uDBFF]/.test(rest[end - 1])) end -= 1
    parts.push(rest.slice(0, end).trimEnd())
    rest = rest.slice(end).trimStart()
  }
  return [...parts, rest].filter((part) => part !== '')
}

export const canNotifyDiscord = ({ url, token }: GasSettings) => url !== '' && token !== ''

/** 送れなかったときは GasError を投げる。長い本文は順番に分けて送る */
export async function notifyDiscord(channel: DiscordChannel, content: string): Promise<void> {
  if (!canNotifyDiscord(getGasSettings())) throw new GasError('歯車設定からGAS URLと合言葉を設定してください。')
  for (const part of splitContent(content)) await gasPost('notifyDiscord', { channel, content: part })
}

/** 「記録を送信（確定）」のときに、Discordへも自動で送るか */
export const DISCORD_AUTO_SEND_KEY = 'discordAutoSend'
export const isAutoSend = (value: unknown): value is boolean => typeof value === 'boolean'

const autoSendStore = createPersistentStore<boolean>(DISCORD_AUTO_SEND_KEY, true, isAutoSend)
export const useAutoSend = () => useStore(autoSendStore)
export const saveAutoSend = (enabled: boolean) => autoSendStore.update(() => enabled)

/** 自動送信がオンで、GASの設定も済んでいるか */
export const shouldAutoSend = () => autoSendStore.get() && canNotifyDiscord(getGasSettings())
