import { ClipboardCopy, ClipboardPaste, Download, Upload } from 'lucide-react'
import { useId, useRef, useState, type ChangeEvent } from 'react'
import { Button } from '../../components/Button'
import { FIELD_CLASS } from '../../components/form'
import { Modal } from '../../components/Modal'
import { createBackup, parseBackup, restoreBackup, type Backup } from './backup'
import { BACKUP_SECTIONS } from './sections'

const DATE_TIME_FORMAT = new Intl.DateTimeFormat('ja-JP', { dateStyle: 'medium', timeStyle: 'short' })
const TEXTAREA_CLASS = `${FIELD_CLASS} block resize-none py-2 font-mono`

interface Message {
  text: string
  isError?: boolean
}

function downloadBackup() {
  const now = new Date()
  const stamp = [now.getFullYear(), now.getMonth() + 1, now.getDate(), now.getHours(), now.getMinutes()]
    .map((part) => String(part).padStart(2, '0'))
    .join('')
  const url = URL.createObjectURL(new Blob([JSON.stringify(createBackup(), null, 2)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `portal-backup-${stamp}.json`
  link.click()
  // すぐ破棄すると保存が始まらないブラウザがあるため、少し待つ
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

/** 復元で置き換わる内容の要約（例：メモ 12件、衣装） */
function summarize(data: Backup['data']): string {
  return BACKUP_SECTIONS.filter(({ key }) => Object.hasOwn(data, key))
    .map(({ key, label }) => {
      const value = data[key]
      return Array.isArray(value) ? `${label} ${value.length}件` : label
    })
    .join('、')
}

export function BackupModal({ onClose }: { onClose: () => void }) {
  const [message, setMessage] = useState<Message | null>(null)
  const [manualCopyText, setManualCopyText] = useState<string | null>(null)
  const [pasted, setPasted] = useState('')
  const [pending, setPending] = useState<Backup | null>(null)
  const [restored, setRestored] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const pasteId = useId()

  const handleDownload = () => {
    downloadBackup()
    setMessage({ text: 'バックアップファイルを書き出しました。保存先に届いているか確認してください。' })
  }

  const handleCopy = async () => {
    const text = JSON.stringify(createBackup())
    try {
      await navigator.clipboard.writeText(text)
      setManualCopyText(null)
      setMessage({ text: 'コピーしました。メモアプリなどに貼り付けて保管してください。' })
    } catch {
      // https 以外で開いている場合などは自動コピーが使えない
      setManualCopyText(text)
      setMessage({ text: '自動でコピーできませんでした。下の文字をすべて選択してコピーしてください。', isError: true })
    }
  }

  const review = (text: string) => {
    const result = parseBackup(text)
    setMessage(result.ok ? null : { text: result.error, isError: true })
    if (result.ok) setPending(result.backup)
  }

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target
    const file = input.files?.[0]
    if (!file) return
    try {
      review(await file.text())
    } catch {
      setMessage({ text: 'ファイルを読み込めませんでした。', isError: true })
    } finally {
      input.value = '' // 同じファイルをもう一度選べるようにする
    }
  }

  const handleRestore = () => {
    if (!pending) return
    const succeeded = restoreBackup(pending)
    setPending(null)
    if (succeeded) setRestored(true)
    else setMessage({ text: '復元できませんでした。データは元のままです。', isError: true })
  }

  if (restored) {
    const reload = () => window.location.reload()
    return (
      <Modal title="復元しました" onClose={reload}>
        <p className="mb-4 text-sm">アプリを開き直して、復元した内容を反映します。</p>
        <Button variant="primary" onClick={reload} className="w-full">
          開き直す
        </Button>
      </Modal>
    )
  }

  return (
    <Modal title="データ管理" onClose={onClose} closeOnBackdrop={false}>
      <div className="flex flex-col gap-5">
        <section className="flex flex-col gap-2">
          <h3 className="font-serif text-sm tracking-wider">バックアップ</h3>
          <Button onClick={handleDownload}>
            <Download size={16} aria-hidden />
            JSONファイルに保存
          </Button>
          <Button onClick={handleCopy}>
            <ClipboardCopy size={16} aria-hidden />
            バックアップテキストをコピー
          </Button>
          {manualCopyText !== null && (
            <textarea
              readOnly
              rows={3}
              aria-label="バックアップテキスト"
              value={manualCopyText}
              onFocus={(event) => event.target.select()}
              className={TEXTAREA_CLASS}
            />
          )}
        </section>

        <section className="flex flex-col gap-2 border-t border-brass/70 pt-4">
          <h3 className="font-serif text-sm tracking-wider">復元</h3>
          <Button onClick={() => fileInput.current?.click()}>
            <Upload size={16} aria-hidden />
            JSONファイルを読み込む
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept=".json,.txt,application/json,text/plain"
            aria-label="バックアップファイル"
            onChange={handleFile}
            className="hidden"
          />
          <label htmlFor={pasteId} className="mt-1 text-xs text-muted">
            またはバックアップテキストを貼り付け
          </label>
          <textarea
            id={pasteId}
            rows={3}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            value={pasted}
            onChange={(event) => setPasted(event.target.value)}
            className={TEXTAREA_CLASS}
          />
          <Button disabled={!pasted.trim()} onClick={() => review(pasted)}>
            <ClipboardPaste size={16} aria-hidden />
            貼り付けた内容で復元
          </Button>
        </section>

        {message && (
          <p role={message.isError ? 'alert' : 'status'} className={`text-xs ${message.isError ? 'text-[#e59a95]' : 'text-sakura'}`}>
            {message.text}
          </p>
        )}
      </div>

      {pending && (
        <Modal title="上書きの確認" onClose={() => setPending(null)}>
          <div className="flex flex-col gap-3 text-sm">
            <p>今のデータを、次のバックアップで上書きします。元には戻せません。</p>
            <dl className="rounded-md border border-brass bg-ink p-3 text-xs">
              <dt className="text-muted">バックアップの日時</dt>
              <dd className="mb-2">{DATE_TIME_FORMAT.format(new Date(pending.exportedAt))}</dd>
              <dt className="text-muted">バックアップの内容</dt>
              <dd className="mb-2">{summarize(pending.data)}</dd>
              <dt className="text-muted">今のデータ</dt>
              <dd>{summarize(createBackup().data)}</dd>
            </dl>
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={() => setPending(null)}>やめる</Button>
              <Button variant="danger" onClick={handleRestore}>
                上書きする
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </Modal>
  )
}
