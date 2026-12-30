import { Eye, EyeOff, LoaderCircle, MessageCircle, PlugZap } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../components/Button'
import { Field, FIELD_CLASS } from '../../components/form'
import { notifyDiscord, saveAutoSend, useAutoSend } from '../../lib/gas/discord'
import { errorText, gasGet } from '../../lib/gas/gasClient'
import { getGasSettings, normalizeGasUrl, saveGasSettings } from '../../lib/gas/gasSettings'

type TestKind = 'ping' | 'discord'

const TESTS: Record<TestKind, { run: () => Promise<unknown>; done: string }> = {
  ping: { run: () => gasGet('ping'), done: '接続できました。設定も保存しました。' },
  discord: {
    run: () => notifyDiscord('task', '🌸 桜色の魔女のお部屋からの通知テストです。'),
    done: 'Discordの #タスク へテスト文を送信しました。設定も保存しました。',
  },
}

interface Message {
  text: string
  isError?: boolean
}

/** 外部連携（GAS）の接続先と合言葉の設定。値は端末内にだけ保存する */
export function GasSettingsSection() {
  const [url, setUrl] = useState(() => getGasSettings().url)
  const [token, setToken] = useState(() => getGasSettings().token)
  const [tokenShown, setTokenShown] = useState(false)
  const [testing, setTesting] = useState<TestKind | null>(null)
  const autoSend = useAutoSend()
  const [message, setMessage] = useState<Message | null>(null)

  /** 保存できたら true */
  const save = (): boolean => {
    const normalized = url.trim() === '' ? '' : normalizeGasUrl(url)
    if (normalized === null) {
      setMessage({
        text: 'URLの形が正しくありません。「https://script.google.com/」で始まり「/exec」で終わるURLを入れてください。',
        isError: true,
      })
      return false
    }
    if (!saveGasSettings({ url: normalized, token: token.trim() })) {
      setMessage({ text: '保存できませんでした。', isError: true })
      return false
    }
    setUrl(normalized)
    setMessage({ text: normalized ? '保存しました。' : '保存しました。GASとは連携しません。' })
    return true
  }

  const handleTest = async (kind: TestKind) => {
    if (!save()) return
    setTesting(kind)
    setMessage(null)
    try {
      await TESTS[kind].run()
      setMessage({ text: TESTS[kind].done })
    } catch (error) {
      setMessage({ text: errorText(error), isError: true })
    } finally {
      setTesting(null)
    }
  }

  return (
    <section aria-label="外部連携" className="flex flex-col gap-3 border-t border-brass/70 pt-4">
      <h3 className="font-serif text-sm tracking-wider">外部連携（Google Apps Script）</h3>
      <Field label="GAS ウェブアプリURL">
        {(id) => (
          <input
            id={id}
            type="url"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="https://script.google.com/…/exec"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            className={`${FIELD_CLASS} h-11`}
          />
        )}
      </Field>
      <Field label="合言葉（APIトークン）">
        {(id) => (
          <div className="flex gap-2">
            <input
              id={id}
              type={tokenShown ? 'text' : 'password'}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              value={token}
              onChange={(event) => setToken(event.target.value)}
              className={`${FIELD_CLASS} h-11 min-w-0 flex-1`}
            />
            <Button
              aria-label={tokenShown ? '合言葉を隠す' : '合言葉を表示'}
              onClick={() => setTokenShown(!tokenShown)}
              className="w-11 shrink-0"
            >
              {tokenShown ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
            </Button>
          </div>
        )}
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Button onClick={save}>保存する</Button>
        <Button disabled={testing !== null || url.trim() === ''} onClick={() => void handleTest('ping')}>
          {testing === 'ping' ? (
            <LoaderCircle size={16} aria-hidden className="animate-spin" />
          ) : (
            <PlugZap size={16} aria-hidden />
          )}
          接続テスト
        </Button>
        <Button
          disabled={testing !== null || url.trim() === ''}
          onClick={() => void handleTest('discord')}
          className="col-span-2"
        >
          {testing === 'discord' ? (
            <LoaderCircle size={16} aria-hidden className="animate-spin" />
          ) : (
            <MessageCircle size={16} aria-hidden />
          )}
          Discord通知テスト
        </Button>
      </div>
      {message && (
        <p role={message.isError ? 'alert' : 'status'} className={`text-xs ${message.isError ? 'text-[#e59a95]' : 'text-sakura'}`}>
          {message.text}
        </p>
      )}
      <button
        type="button"
        role="switch"
        aria-checked={autoSend}
        onClick={() => {
          if (!saveAutoSend(!autoSend)) setMessage({ text: '保存できませんでした。', isError: true })
        }}
        className="flex min-h-11 items-center justify-between gap-3 text-left text-[13px]"
      >
        記録の確定時にDiscordへ自動送信
        <span
          aria-hidden
          className={`flex h-7 w-11 shrink-0 items-center rounded-full p-1 ${autoSend ? 'justify-end bg-mint' : 'bg-brass'}`}
        >
          <span className="size-5 rounded-full bg-white" />
        </span>
      </button>
      <p className="text-[11px] leading-relaxed text-muted">
        URLと合言葉はこの端末にだけ保存し、バックアップには含めません。
      </p>
    </section>
  )
}
