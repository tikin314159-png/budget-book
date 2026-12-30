import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Modal } from '../../../components/Modal'
import { ActionButton } from '../components/ActionButton'
import { DeleteConfirm, Field, FIELD_CLASS, FormFooter, SaveError } from '../components/form'
import { isMonthKey, type Report } from './report'
import { addReport, deleteReport, markReportRead, useReports } from './reportRepository'

type View = { name: 'list' } | { name: 'add' } | { name: 'detail'; id: string }

const LIST_VIEW: View = { name: 'list' }

function formatMonth(month: string): string {
  const [year, number] = month.split('-').map(Number)
  return `${year}年${number}月`
}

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
      <ActionButton onClick={onAdd}>
        <Plus size={14} aria-hidden />
        貼り付けて追加
      </ActionButton>
    </div>
  )
}

function ReportForm({ onDone }: { onDone: () => void }) {
  const [month, setMonth] = useState(lastMonth)
  const [body, setBody] = useState('')
  const [failed, setFailed] = useState(false)
  const canSave = isMonthKey(month) && body.trim() !== ''

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!canSave) return
    if (addReport({ month, body: body.trim(), source: 'manual' })) onDone()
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
      <FormFooter canSave={canSave} failed={failed} />
    </form>
  )
}

function ReportDetail({ report, onDeleted }: { report: Report; onDeleted: () => void }) {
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
      {failed && <SaveError />}
      {confirming ? (
        <DeleteConfirm onCancel={() => setConfirming(false)} onDelete={handleDelete} />
      ) : (
        <ActionButton variant="danger" onClick={() => setConfirming(true)} className="h-10 self-start px-5 text-xs">
          削除
        </ActionButton>
      )}
    </article>
  )
}

/** 目標達成タブと、ホーム画面のお知らせの両方から開く */
export function ReportsModal({ onClose }: { onClose: () => void }) {
  const reports = useReports()
  const [view, setView] = useState<View>(LIST_VIEW)
  const opened = view.name === 'detail' ? reports.find((report) => report.id === view.id) : undefined
  const showList = () => setView(LIST_VIEW)

  const open = (report: Report) => {
    setView({ name: 'detail', id: report.id })
    if (report.readAt === null) markReportRead(report.id)
  }

  return (
    <Modal variant="sheet" title="月次総評レポート" onClose={onClose} closeOnBackdrop={view.name !== 'add'}>
      {view.name === 'add' ? (
        <>
          <BackButton onClick={showList} />
          <ReportForm onDone={showList} />
        </>
      ) : opened ? (
        <>
          <BackButton onClick={showList} />
          <ReportDetail report={opened} onDeleted={showList} />
        </>
      ) : (
        <ReportList reports={reports} onOpen={open} onAdd={() => setView({ name: 'add' })} />
      )}
    </Modal>
  )
}
