import type { TaskTag } from '../daily/dailyRules'

/** 一覧で見分けるための小さな札。「なし」には札を付けない */
export const TAG_CHIPS: Record<TaskTag, { label: string; className: string } | null> = {
  exploit: { label: '活用', className: 'border-gold/70 text-gold' },
  explore: { label: '探索', className: 'border-[#9ab4c4]/70 text-[#9ab4c4]' },
  none: null,
}
