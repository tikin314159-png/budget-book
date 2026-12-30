import { daysBetween, isDateKey, type DateKey } from '../../../lib/date'
import type { Emotion, TalkItem } from '../../../lib/talkQueue'
import type { Memo } from '../data/memo'

/**
 * 忘れ防止リマインドの判定と文面。
 * 画面にも保存にも依存しない関数だけを置く（後で GAS 側へ移植しやすくするため）。
 */
export const REMINDER_KIND = 'memo'
const NO_DUE_TALK_ID = `${REMINDER_KIND}:nodue`
const DUE_TALK_PREFIX = `${REMINDER_KIND}:due:`

/** その日にすでに聞いたメモ。値は聞いた時点の期限日で、期限を変えたら未確認に戻る */
export interface SeenReminders {
  date: DateKey | null
  memos: Record<string, DateKey | null>
}

export const NOTHING_SEEN: SeenReminders = { date: null, memos: {} }

export function isSeenReminders(value: unknown): value is SeenReminders {
  const seen = value as SeenReminders | null
  return (
    typeof seen === 'object' &&
    seen !== null &&
    (seen.date === null || isDateKey(seen.date)) &&
    typeof seen.memos === 'object' &&
    seen.memos !== null &&
    Object.values(seen.memos).every((due) => due === null || isDateKey(due))
  )
}

interface Phrase {
  emotion: Emotion
  say: (name: string) => string
}

const MILESTONES: Record<number, Phrase> = {
  30: { emotion: 'normal', say: (name) => `${name}の期限まであと30日です。まだ余裕がありますよ。` },
  14: { emotion: 'normal', say: (name) => `${name}の期限まであと14日です。そろそろ予定に入れておきましょうか。` },
  7: { emotion: 'normal', say: (name) => `${name}の期限まであと1週間です。少しずつ進めておくと、あなたも楽ですよ。` },
  3: { emotion: 'worry', say: (name) => `${name}の期限まであと3日です。準備は進んでいますか？私、少し心配です。` },
  1: { emotion: 'worry', say: (name) => `${name}の期限は明日です。今日のうちに済ませておくと安心ですよ。` },
  0: { emotion: 'scold', say: (name) => `${name}は今日が期限です。忘れないうちに済ませてしまいましょう。` },
}

const OVERDUE: Phrase = {
  emotion: 'scold',
  say: (name) => `${name}の期限が過ぎています。私は何度でもお伝えしますからね。`,
}

const NAME_MAX = 18

/** メモの1行目を、吹き出しに収まる長さの「」付きの名前にする */
function nameOf(memo: Memo): string {
  const chars = [...memo.text.trim().split('\n')[0]]
  return `「${chars.length > NAME_MAX ? `${chars.slice(0, NAME_MAX).join('')}…` : chars.join('')}」`
}

function phraseFor(daysLeft: number): Phrase | undefined {
  return daysLeft < 0 ? OVERDUE : MILESTONES[daysLeft]
}

function unseenReminders(memos: readonly Memo[], seen: SeenReminders, today: DateKey): Memo[] {
  const seenToday = seen.date === today ? seen.memos : {}
  return memos.filter(
    (memo) =>
      memo.tag === 'reminder' &&
      !memo.done &&
      !(Object.hasOwn(seenToday, memo.id) && seenToday[memo.id] === memo.dueDate),
  )
}

function noDueText(memos: readonly Memo[]): string {
  const names = memos.slice(0, 2).map(nameOf).join('')
  if (memos.length === 1) return `${names}がまだのようです。お忘れではありませんか？`
  const rest = memos.length > 2 ? `など${memos.length}件` : 'の2件'
  return `${names}${rest}がまだのようです。あなたの手が空いたときにお願いしますね。`
}

/** 今日キャラクターが伝えるべき未確認リマインドを、急ぐものから順に作る */
export function buildReminderTalks(memos: readonly Memo[], seen: SeenReminders, today: DateKey): TalkItem[] {
  const unseen = unseenReminders(memos, seen, today)

  const dueTalks = unseen
    .filter((memo): memo is Memo & { dueDate: DateKey } => memo.dueDate !== null)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .flatMap((memo): TalkItem[] => {
      const phrase = phraseFor(daysBetween(today, memo.dueDate))
      if (!phrase) return []
      return [
        { id: DUE_TALK_PREFIX + memo.id, text: phrase.say(nameOf(memo)), emotion: phrase.emotion, priority: 'high' },
      ]
    })

  const noDue = unseen.filter((memo) => memo.dueDate === null)
  if (noDue.length === 0) return dueTalks
  return [...dueTalks, { id: NO_DUE_TALK_ID, text: noDueText(noDue), emotion: 'normal', priority: 'high' }]
}

/** 聞き終えたリマインドを「今日は確認済み」にした、新しい記録を返す */
export function markSeen(
  seen: SeenReminders,
  talkId: string,
  memos: readonly Memo[],
  today: DateKey,
): SeenReminders {
  const heard = memos.filter((memo) =>
    talkId === NO_DUE_TALK_ID
      ? memo.tag === 'reminder' && !memo.done && memo.dueDate === null
      : talkId === DUE_TALK_PREFIX + memo.id,
  )
  return {
    date: today,
    memos: {
      ...(seen.date === today ? seen.memos : {}),
      ...Object.fromEntries(heard.map((memo) => [memo.id, memo.dueDate])),
    },
  }
}
