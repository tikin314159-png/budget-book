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
  blink: `${IMAGES}/faces/face_blink.png`,
  smile: `${IMAGES}/faces/face_smile.png`,
  scold: `${IMAGES}/faces/face_scold.png`,
  worry: `${IMAGES}/faces/face_worry.png`,
}

const FACES_HAT: FaceSet = {
  blink: `${IMAGES}/faces_hat/facehat_blink.png`,
  smile: `${IMAGES}/faces_hat/facehat_smile.png`,
  scold: `${IMAGES}/faces_hat/facehat_scold.png`,
  worry: `${IMAGES}/faces_hat/facehat_worry.png`,
}

/** 新しい衣装は、画像を public/images/ に置いてここへ1行足すだけで増やせる */
export const OUTFITS: readonly Outfit[] = [
  { id: 'short_base', label: '帽子なし', base: `${IMAGES}/short_base.png`, faces: FACES },
  { id: 'short_hat', label: '帽子あり', base: `${IMAGES}/short_hat.png`, faces: FACES_HAT },
  { id: 'pajama', label: 'パジャマ', base: `${IMAGES}/pajama.png`, faces: FACES },
]
