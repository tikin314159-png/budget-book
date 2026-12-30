import type { Emotion } from '../../../lib/talkQueue'

/** 'normal' はベース立ち絵そのものなので、お面パーツを持たない */
export type FaceLayer = Exclude<Emotion, 'normal'> | 'blink'
type FaceSet = Record<FaceLayer, string>

export interface Outfit {
  id: string
  label: string
  base: string
  faces: FaceSet
}

const IMAGES = `${import.meta.env.BASE_URL}images`

const FACES: FaceSet = {
  blink: `${IMAGES}/faces/face_blink.webp`,
  smile: `${IMAGES}/faces/face_smile.webp`,
  scold: `${IMAGES}/faces/face_scold.webp`,
  worry: `${IMAGES}/faces/face_worry.webp`,
}

const FACES_HAT: FaceSet = {
  blink: `${IMAGES}/faces_hat/facehat_blink.webp`,
  smile: `${IMAGES}/faces_hat/facehat_smile.webp`,
  scold: `${IMAGES}/faces_hat/facehat_scold.webp`,
  worry: `${IMAGES}/faces_hat/facehat_worry.webp`,
}

/** 新しい衣装は、お面と同じキャンバスサイズ（1536×2540）のWebPを public/images/ に置き、ここへ1行足すだけで増やせる */
export const OUTFITS: readonly Outfit[] = [
  { id: 'short_base', label: '帽子なし', base: `${IMAGES}/short_base.webp`, faces: FACES },
  { id: 'short_hat', label: '帽子あり', base: `${IMAGES}/short_hat.webp`, faces: FACES_HAT },
  { id: 'pajama', label: 'パジャマ', base: `${IMAGES}/pajama.webp`, faces: FACES },
]
