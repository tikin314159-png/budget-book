import type { Emotion } from '../../../lib/talkQueue'
import type { FaceLayer, Outfit } from '../data/outfits'
import { useBlink } from '../hooks/useBlink'

interface Props {
  outfit: Outfit
  emotion: Emotion
  hasUnread: boolean
  onTap: () => void
}

const LAYER_CLASS = 'pointer-events-none absolute inset-0 size-full select-none'

/** お面レイヤー方式：ベース立ち絵の上に、同じキャンバスサイズの表情パーツを重ねる */
export function Character({ outfit, emotion, hasUnread, onTap }: Props) {
  // 表情が付いている間は、まばたきで顔が通常に戻って見えないよう止めておく
  const blinking = useBlink(emotion === 'normal')
  const visibleFace: FaceLayer | null = blinking ? 'blink' : emotion === 'normal' ? null : emotion

  return (
    <div className="character-stage pointer-events-none absolute top-20 right-6 bottom-0 -left-6">
      {/* key により、衣装切替の読み込み中に前の衣装と新しい顔が混ざらない */}
      <div
        key={outfit.id}
        data-testid="character"
        className="character-canvas absolute bottom-0 left-1/2 -translate-x-1/2"
      >
        <img src={outfit.base} alt="桜色の魔女" draggable={false} className={LAYER_CLASS} />
        {/* 全表情を先に読み込んでおき、切り替え時のちらつきを防ぐ */}
        {(Object.keys(outfit.faces) as FaceLayer[]).map((face) => (
          <img
            key={face}
            src={outfit.faces[face]}
            alt=""
            draggable={false}
            data-face={face}
            className={`${LAYER_CLASS} ${face === visibleFace ? 'opacity-100' : 'opacity-0'}`}
          />
        ))}
        <button
          type="button"
          aria-label="桜色の魔女に話しかける"
          onClick={onTap}
          className="pointer-events-auto absolute inset-x-[22%] top-[8%] bottom-0 rounded-3xl"
        />
        {hasUnread && (
          <button
            type="button"
            aria-label="未読の話を聞く"
            onClick={onTap}
            className="pointer-events-auto absolute top-[22%] left-[72%] flex size-11 items-center justify-center"
          >
            <span className="flex h-6 w-9 items-center justify-center rounded-full border border-sakura/70 bg-panel/90 text-sm leading-none text-sakura">
              …
            </span>
          </button>
        )}
      </div>
    </div>
  )
}
