import { Button } from '../../../components/Button'

interface Props {
  text: string
  /** 省略すると、タップで閉じるだけの吹き出しになる */
  actionLabel?: string
  onAction: () => void
  onDismiss: () => void
}

export function SpeechBubble({ text, actionLabel, onAction, onDismiss }: Props) {
  return (
    <div className="double-frame absolute inset-x-3 bottom-3 z-20 font-serif">
      <button type="button" onClick={onDismiss} className="block w-full px-5 py-4 text-left -outline-offset-4">
        <span className="mb-1 block text-xs text-sakura">桜色の魔女</span>
        <span role="status" className="block text-[15px] leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap">
          {text}
        </span>
        <span className="sr-only">（タップで閉じる）</span>
      </button>
      {actionLabel && (
        <div className="px-5 pb-4">
          <Button variant="primary" onClick={onAction} className="w-full font-sans">
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  )
}
