import { Bell, Hourglass, Lightbulb, Link, type LucideIcon } from 'lucide-react'
import type { MemoTagId } from '../data/memo'

export interface MemoTag {
  id: MemoTagId
  label: string
  icon: LucideIcon
  /** 小マークと文字の色 */
  textClass: string
  /** カード左端の線の色 */
  edgeClass: string
}

export const MEMO_TAGS: Record<MemoTagId, MemoTag> = {
  reminder: { id: 'reminder', label: '忘れ防止', icon: Bell, textClass: 'text-[#dba3ae]', edgeClass: 'border-l-[#dba3ae]' },
  idea: { id: 'idea', label: 'アイデア', icon: Lightbulb, textClass: 'text-[#d0b983]', edgeClass: 'border-l-[#d0b983]' },
  article: { id: 'article', label: '記事・SNS', icon: Link, textClass: 'text-[#9ab4c4]', edgeClass: 'border-l-[#9ab4c4]' },
  hold: { id: 'hold', label: '保留アイデア', icon: Hourglass, textClass: 'text-[#b5a8cd]', edgeClass: 'border-l-[#b5a8cd]' },
}
