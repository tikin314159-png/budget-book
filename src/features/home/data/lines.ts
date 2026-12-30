import type { Emotion, TalkAction } from '../../../lib/talkQueue'

export interface Line {
  text: string
  emotion: Emotion
  action?: TalkAction
}

export type TimeSlot = 'morning' | 'daytime' | 'evening' | 'night' | 'asleep'

/** 'asleep'（02:00〜05:59）はキャラクター・吹き出し・合図を表示しない時間帯 */
export function getTimeSlot(hour: number): TimeSlot {
  if (hour >= 2 && hour < 6) return 'asleep'
  if (hour >= 6 && hour < 11) return 'morning'
  if (hour >= 11 && hour < 17) return 'daytime'
  if (hour >= 17 && hour < 22) return 'evening'
  return 'night'
}

export const GREETINGS: Record<Exclude<TimeSlot, 'asleep'>, readonly Line[]> = {
  morning: [
    { text: 'おはようございます。よく眠れましたか？', emotion: 'smile' },
    { text: 'おはようございます。あなたの一日が穏やかでありますように。', emotion: 'smile' },
  ],
  daytime: [
    { text: 'こんにちは。私は薬草の整理をしていました。', emotion: 'normal' },
    { text: 'こんにちは。少し休憩していきませんか？', emotion: 'smile' },
  ],
  evening: [
    { text: 'こんばんは。今日もお疲れさまでした。', emotion: 'smile' },
    { text: 'こんばんは。灯りをともしておきましたよ。', emotion: 'normal' },
  ],
  night: [
    { text: 'もう遅い時間です。無理をしていませんか？', emotion: 'worry' },
    { text: '夜更かしは肌にも魔力にもよくありませんよ。', emotion: 'scold' },
  ],
}

export const TAP_REACTIONS: readonly Line[] = [
  { text: '何か用です？', emotion: 'scold' },
  { text: 'くすぐったいです……。', emotion: 'worry' },
  { text: 'ふふ、私に会いに来てくれたんですか？', emotion: 'smile' },
  {
    text: '用がなくても構いませんよ。私はここで本を読んでいますから、あなたも好きなだけゆっくりしていってください。',
    emotion: 'smile',
  },
]

/** 直前と同じセリフを避けて1つ選ぶ */
export function pickLine(lines: readonly Line[], previousText?: string): Line {
  const candidates = lines.filter((line) => line.text !== previousText)
  return candidates[Math.floor(Math.random() * candidates.length)] ?? lines[0]
}
