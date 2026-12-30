interface Props {
  text: string
  onDismiss: () => void
}

export function SpeechBubble({ text, onDismiss }: Props) {
  return (
    <button
      type="button"
      onClick={onDismiss}
      className="antique-frame absolute inset-x-3 bottom-3 z-20 rounded bg-panel/95 px-5 py-4 text-left"
    >
      <span className="mb-1 block text-xs text-sakura">桜色の魔女</span>
      <span role="status" className="block text-[15px] leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap">
        {text}
      </span>
      <span className="sr-only">（タップで閉じる）</span>
    </button>
  )
}
