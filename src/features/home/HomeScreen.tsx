import { Settings } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { TabScreenProps } from '../../app/tabs'
import { Modal } from '../../components/Modal'
import { dequeueTalk, useUnreadTalkCount } from '../../lib/talkQueue'
import { Character } from './components/Character'
import { Clock } from './components/Clock'
import { QuickActions } from './components/QuickActions'
import { SpeechBubble } from './components/SpeechBubble'
import { BACKGROUNDS } from './data/backgrounds'
import { getTimeSlot, GREETINGS, pickLine, TAP_REACTIONS, type TimeSlot } from './data/lines'
import { OUTFITS } from './data/outfits'
import { useCycledChoice } from './hooks/useCycledChoice'
import { useNow } from './hooks/useNow'
import { useSpeech } from './hooks/useSpeech'
import { WeatherPanel } from './weather/WeatherPanel'

/** タブを行き来するたびに挨拶を繰り返さないよう、最後に挨拶した時間帯を覚えておく */
let greetedSlot: TimeSlot | null = null

export function HomeScreen({ onNavigate }: TabScreenProps) {
  const now = useNow()
  const slot = getTimeSlot(now.getHours())
  const asleep = slot === 'asleep'

  const [outfit, nextOutfit] = useCycledChoice('outfit', OUTFITS)
  const [background, nextBackground] = useCycledChoice('background', BACKGROUNDS)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const { speech, speak, dismiss } = useSpeech()
  const unreadCount = useUnreadTalkCount()
  const lastReaction = useRef<string>(undefined)

  useEffect(() => {
    if (slot === greetedSlot) return
    greetedSlot = slot
    if (slot === 'asleep') dismiss()
    else speak(pickLine(GREETINGS[slot]))
  }, [slot, speak, dismiss])

  const handleCharacterTap = () => {
    const talk = dequeueTalk()
    if (talk) {
      speak(talk)
      return
    }
    const reaction = pickLine(TAP_REACTIONS, lastReaction.current)
    lastReaction.current = reaction.text
    speak(reaction)
  }

  return (
    <section aria-label="ホーム" className="relative h-full overflow-hidden">
      <img
        src={background.src}
        alt=""
        draggable={false}
        className="absolute inset-0 size-full object-cover select-none"
      />
      <div className="absolute inset-0 bg-linear-to-b from-ink/80 via-ink/15 to-ink/50" />

      {!asleep && (
        <Character
          outfit={outfit}
          emotion={speech?.emotion ?? 'normal'}
          hasUnread={unreadCount > 0}
          onTap={handleCharacterTap}
        />
      )}

      <header className="absolute inset-x-2 top-[max(0.5rem,env(safe-area-inset-top))] z-10 flex items-center gap-4 rounded border border-brass/60 bg-panel/80 py-1.5 pr-1 pl-3">
        <Clock now={now} />
        <div className="min-w-0 flex-1 border-l border-brass/40 pl-4">
          <WeatherPanel />
        </div>
        <button
          type="button"
          aria-label="設定・バックアップ"
          onClick={() => setSettingsOpen(true)}
          className="flex size-11 shrink-0 items-center justify-center text-muted"
        >
          <Settings size={20} strokeWidth={1.5} aria-hidden />
        </button>
      </header>

      <QuickActions
        onNavigate={onNavigate}
        outfitLabel={outfit.label}
        onNextOutfit={nextOutfit}
        canChangeBackground={BACKGROUNDS.length > 1}
        onNextBackground={nextBackground}
      />

      {!asleep && speech && <SpeechBubble text={speech.text} onDismiss={dismiss} />}

      {settingsOpen && (
        <Modal title="設定・バックアップ" onClose={() => setSettingsOpen(false)}>
          <p className="text-sm text-muted">準備中です。</p>
        </Modal>
      )}
    </section>
  )
}
