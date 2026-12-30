/// <reference types="node" />
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BACKGROUNDS } from '../src/features/home/data/backgrounds'
import { OUTFITS } from '../src/features/home/data/outfits'

/** 透過つきWebP（VP8X・VP8L）のキャンバスサイズを読む */
function webpSize(path: string): string {
  const file = readFileSync(path)
  const kind = file.toString('latin1', 12, 16)
  if (kind === 'VP8X') return `${file.readUIntLE(24, 3) + 1}x${file.readUIntLE(27, 3) + 1}`
  if (kind !== 'VP8L') throw new Error(`透過のないWebPです: ${path}`)
  const bits = file.readUInt32LE(21)
  return `${(bits & 0x3fff) + 1}x${((bits >>> 14) & 0x3fff) + 1}`
}

describe('画像', () => {
  it.each(OUTFITS)('$label：立ち絵とお面が同じキャンバスサイズ', ({ base, faces }) => {
    for (const src of [base, ...Object.values(faces)]) expect([src, webpSize(`public${src}`)]).toEqual([src, '1536x2540'])
  })

  it('背景があり、重いPNG・JPEGが残っていない', () => {
    for (const { src } of BACKGROUNDS) expect(existsSync(`public${src}`)).toBe(true)
    const files = readdirSync('public/images', { recursive: true, encoding: 'utf8' })
    expect(files.filter((file) => /\.(png|jpe?g)$/i.test(file))).toEqual([])
  })
})

it('manifest のパスは相対で、アイコンが揃っている', () => {
  const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'))
  expect(manifest).toMatchObject({ display: 'standalone', start_url: './', scope: './' })
  for (const { src } of manifest.icons) expect(existsSync(`public/${src}`)).toBe(true)
})
