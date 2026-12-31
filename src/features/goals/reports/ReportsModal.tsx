import { ChevronLeft, ChevronRight, Plus, Send } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button } from '../../../components/Button'
import { DeleteConfirm, Field, FIELD_CLASS, FormFooter, SaveError } from '../../../components/form'
import { Modal } from '../../../components/Modal'
import { canNotifyDiscord, notifyDiscord } from '../../../lib/gas/discord'
import { errorText } from '../../../lib/gas/gasClient'
import { useGasSettings } from '../../../lib/gas/gasSettings'
import { EndedGoalsOfMonth } from '../medium/EndedGoalSummary'
import { formatMonth, isMonthKey, reportMessage, type Report, type ReportInput } from './report'
import { addReport, deleteReport, markReportRead, useReports } from './reportRepository'

type View = { name: 'list' } | { name: 'add' } | { name: 'detail'; id: string }

const LIST_VIEW: View = { name: 'list' }

/** レポートは前の月を振り返るものなので、対象月の初期値は先月にする */
function lastMonth(): string {
  const now = new Date()
  const date = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="-mt-2 mb-2 -ml-1 flex h-11 items-center gap-1 text-xs text-muted">
      <ChevronLeft size={16} aria-hidden />
      一覧へ戻る
    </button>
  )
}

function ReportList({ reports, onOpen, onAdd }: { reports: Report[]; onOpen: (report: Report) => void; onAdd: () => void }) {
  return (
    <div className="flex flex-col gap-3">
      {reports.length > 0 ? (
        <ul className="flex max-h-[55dvh] flex-col gap-2 overflow-y-auto">
          {reports.map((report) => (
            <li key={report.id}>
              <button
                type="button"
                onClick={() => onOpen(report)}
                className="flex min-h-14 w-full items-center gap-2 rounded-md border border-brass bg-ink px-3 py-2 text-left -outline-offset-2"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-sm">
                    {formatMonth(report.month)}
                    {report.readAt === null && (
                      <span className="rounded-sm border border-sakura/70 px-1 text-[10px] leading-4 text-sakura">
                        未読
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-muted">{report.body}</span>
                </span>
                <ChevronRight size={16} aria-hidden className="shrink-0 text-muted" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">レポートはまだありません。</p>
      )}
      <Button onClick={onAdd}>
        <Plus size={14} aria-hidden />
        貼り付けて追加
      </Button>
    </div>
  )
}

interface ReportFormProps {
  /** send は、続けてDiscordへ送るか */
  onSaved: (input: ReportInput, send: boolean) => void
}

function ReportForm({ onSaved }: ReportFormProps) {
  const canSend = canNotifyDiscord(useGasSettings())
  const [send, setSend] = useState(true)
  const [month, setMonth] = useState(lastMonth)
  const [body, setBody] = useState('')
  const [failed, setFailed] = useState(false)
  const canSave = isMonthKey(month) && body.trim() !== ''

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!canSave) return
    const input: ReportInput = { month, body: body.trim(), source: 'manual' }
    if (addReport(input)) onSaved(input, canSend && send)
    else setFailed(true)
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Field label="対象の月">
        {(id) => (
          <input
            id={id}
            type="month"
            max="9999-12"
            placeholder="2026-01"
            value={month}
            onChange={(event) => setMonth(event.target.value)}
            className={`${FIELD_CLASS} h-11 scheme-dark`}
          />
        )}
      </Field>
      <EndedGoalsOfMonth month={month} />
      <Field label="レポート本文">
        {(id) => (
          <textarea
            id={id}
            rows={8}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            className={`${FIELD_CLASS} block resize-none py-2.5`}
          />
        )}
      </Field>
      {canSend && (
        <label className="flex min-h-11 items-center gap-2.5 text-[13px]">
          <input
            type="checkbox"
            checked={send}
            onChange={(event) => setSend(event.target.checked)}
            className="size-5 accent-sakura"
          />
          保存したらDiscordへも送る
        </label>
      )}
      <FormFooter canSave={canSave} failed={failed} />
    </form>
  )
}

interface ReportDetailProps {
  report: Report
  sending: boolean
  onSend: () => void
  onDeleted: () => void
}

function ReportDetail({ report, sending, onSend, onDeleted }: ReportDetailProps) {
  const [confirming, setConfirming] = useState(false)
  const [failed, setFailed] = useState(false)

  const handleDelete = () => {
    if (deleteReport(report.id)) onDeleted()
    else setFailed(true)
  }

  return (
    <article className="flex flex-col gap-4">
      <h3 className="text-base">{formatMonth(report.month)}</h3>
      <p
        data-testid="report-body"
        className="max-h-[50dvh] overflow-y-auto text-sm leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap"
      >
        {report.body}
      </p>
      <EndedGoalsOfMonth month={report.month} />
      <Button disabled={sending} onClick={onSend}>
        <Send size={15} strokeWidth={1.75} aria-hidden />
        Discordへ送る
      </Button>
      {failed && <SaveError />}
      {confirming ? (
        <DeleteConfirm onCancel={() => setConfirming(false)} onDelete={handleDelete} />
      ) : (
        <Button variant="danger" size="sm" onClick={() => setConfirming(true)} className="self-start">
          削除
        </Button>
      )}
    </article>
  )
}

/** 目標達成タブと、ホーム画面のお知らせの両方から開く */
export function ReportsModal({ onClose }: { onClose: () => void }) {
  const reports = useReports()
  const [view, setView] = useState<View>(LIST_VIEW)
  const opened = view.name === 'detail' ? reports.find((report) => report.id === view.id) : undefined
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState<{ text: string; isError?: boolean } | null>(null)

  /** 前の画面の結果を持ち越さない。送信中の表示だけは残す */
  const show = (next: View) => {
    setView(next)
    if (!sending) setMessage(null)
  }
  const showList = () => show(LIST_VIEW)

  /** saved は、保存に続けて送るとき true。送信に失敗しても、保存した内容は残っている */
  const send = async (report: Pick<Report, 'month' | 'body'>, saved: boolean) => {
    const label = `${formatMonth(report.month)}のレポート`
    setSending(true)
    setMessage({ text: `${label}をDiscordへ送信中です…` })
    try {
      await notifyDiscord('report', reportMessage(report))
      setMessage({ text: `${label}を${saved ? '保存し、' : ''}Discordへ送信しました` })
    } catch (error) {
      setMessage(
        saved
          ? { text: `${label}を保存しました（Discord送信失敗）` }
          : { text: `Discordへ送信できませんでした。${errorText(error)}`, isError: true },
      )
    } finally {
      setSending(false)
    }
  }

  const handleSaved = (input: ReportInput, sendNow: boolean) => {
    showList()
    if (sendNow) void send(input, true)
    else setMessage({ text: `${formatMonth(input.month)}のレポートを保存しました` })
  }

  const open = (report: Report) => {
    show({ name: 'detail', id: report.id })
    if (report.readAt === null) markReportRead(report.id)
  }

  return (
    <Modal title="月次総評レポート" onClose={onClose} closeOnBackdrop={view.name !== 'add'}>
      {view.name === 'add' ? (
        <>
          <BackButton onClick={showList} />
          <ReportForm onSaved={handleSaved} />
        </>
      ) : opened ? (
        <>
          <BackButton onClick={showList} />
          <ReportDetail
            key={opened.id}
            report={opened}
            sending={sending}
            onSend={() => void send(opened, false)}
            onDeleted={showList}
          />
        </>
      ) : (
        <ReportList reports={reports} onOpen={open} onAdd={() => show({ name: 'add' })} />
      )}
      {message && (
        <p
          role={message.isError ? 'alert' : 'status'}
          className={`mt-3 text-center text-xs ${message.isError ? 'text-[#e59a95]' : 'text-sakura'}`}
        >
          {message.text}
        </p>
      )}
    </Modal>
  )
}
