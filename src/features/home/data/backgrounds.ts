export interface Background {
  id: string
  label: string
  src: string
}

const HAIKEI = `${import.meta.env.BASE_URL}images/haikei`

/** 背景は、画像を public/images/haikei/ に置いてここへ1行足すと増やせる（2枚以上で切替ボタンが有効になる） */
export const BACKGROUNDS: readonly Background[] = [
  { id: 'haikei1', label: '魔女の書庫', src: `${HAIKEI}/haikei1.jpeg` },
]
