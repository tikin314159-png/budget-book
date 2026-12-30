import { Modal } from '../../../components/Modal'
import type { DateKey } from '../../../lib/date'
import { LogList } from '../progress/LogList'
import { useDailyLogs } from './dailyRepository'

const DATE_FORMAT = new Intl.DateTimeFormat('ja-JP', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  weekday: 'short',
})

const formatDate = (date: DateKey) => DATE_FORMAT.format(new Date(`${date}T00:00:00`))

export function DailyLogModal({ onClose }: { onClose: () => void }) {
  const logs = useDailyLogs()

  return (
    <Modal title="履歴" onClose={onClose}>
      {logs.length === 0 ? (
        <p className="text-[13px] leading-relaxed text-muted">
          まだ記録はありません。「記録を送信（確定）」を押すか、翌朝10時を過ぎると、ここに残ります。
        </p>
      ) : (
        <LogList entries={logs.map(({ id, date, tasks }) => ({ id, heading: formatDate(date), items: tasks }))} />
      )}
    </Modal>
  )
}
