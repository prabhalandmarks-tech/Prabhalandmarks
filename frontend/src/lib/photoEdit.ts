/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
/**
 * Photo editing done in the browser before upload: crop, rotate, light/colour adjustments and
 * sharpening, all on a canvas with plain pixel maths (works the same in every browser).
 */

export interface Adjust {
  brightness: number // -50..50
  contrast: number // -50..50
  saturation: number // -50..50
  warmth: number // -30..30
  sharpness: number // 0..100
  /** Auto levels: darkest and brightest points stretched to full range (0 and 255 = off). */
  black: number
  white: number
}

export interface Edit {
  rotate: 0 | 90 | 180 | 270
  /** Width / height of the crop; null keeps the photo's own shape. */
  aspect: number | null
  zoom: number // 1..3
  panX: number // -1..1
  panY: number // -1..1
  adjust: Adjust
}

export const NO_ADJUST: Adjust = { brightness: 0, contrast: 0, saturation: 0, warmth: 0, sharpness: 0, black: 0, white: 255 }
export const NO_EDIT: Edit = { rotate: 0, aspect: null, zoom: 1, panX: 0, panY: 0, adjust: NO_ADJUST }

export async function loadBitmap(src: Blob | string): Promise<ImageBitmap> {
  if (typeof src !== 'string') return createImageBitmap(src)
  const res = await fetch(src, { mode: 'cors', credentials: 'omit' })
  if (!res.ok) throw new Error('Could not load the photo')
  return createImageBitmap(await res.blob())
}

/** The crop rectangle, in the rotated photo's pixels. */
function cropRect(w: number, h: number, e: Edit) {
  let cw = w
  let ch = h
  if (e.aspect) {
    if (w / h > e.aspect) cw = h * e.aspect
    else ch = w / e.aspect
  }
  cw /= e.zoom
  ch /= e.zoom
  const x = (w - cw) / 2 + (e.panX * (w - cw)) / 2
  const y = (h - ch) / 2 + (e.panY * (h - ch)) / 2
  return { x, y, w: cw, h: ch }
}

/** Draws the edited photo into a new canvas whose longer side is at most maxSide. */
export function render(bmp: ImageBitmap, e: Edit, maxSide: number, applyAdjust = true): HTMLCanvasElement {
  const turned = e.rotate === 90 || e.rotate === 270
  const rw = turned ? bmp.height : bmp.width
  const rh = turned ? bmp.width : bmp.height
  const c = cropRect(rw, rh, e)
  const scale = Math.min(1, maxSide / Math.max(c.w, c.h))
  const out = document.createElement('canvas')
  out.width = Math.max(1, Math.round(c.w * scale))
  out.height = Math.max(1, Math.round(c.h * scale))
  const ctx = out.getContext('2d', { willReadFrequently: true })!
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, out.width, out.height)
  ctx.imageSmoothingQuality = 'high'
  ctx.save()
  ctx.scale(scale, scale)
  ctx.translate(-c.x, -c.y)
  // rotate the whole photo about its new top-left corner
  ctx.translate(rw / 2, rh / 2)
  ctx.rotate((e.rotate * Math.PI) / 180)
  ctx.drawImage(bmp, -bmp.width / 2, -bmp.height / 2)
  ctx.restore()
  if (applyAdjust && !isNeutral(e.adjust)) adjustPixels(ctx, out.width, out.height, e.adjust, scale)
  return out
}

export function isNeutral(a: Adjust) {
  return a.brightness === 0 && a.contrast === 0 && a.saturation === 0 && a.warmth === 0 && a.sharpness === 0 && a.black === 0 && a.white === 255
}

function adjustPixels(ctx: CanvasRenderingContext2D, w: number, h: number, a: Adjust, scale: number) {
  const img = ctx.getImageData(0, 0, w, h)
  const d = img.data
  // one lookup table per channel: levels -> brightness -> contrast -> warmth
  const lut = [new Uint8ClampedArray(256), new Uint8ClampedArray(256), new Uint8ClampedArray(256)]
  const range = Math.max(1, a.white - a.black)
  const bright = a.brightness * 1.6
  const k = (259 * (a.contrast * 2.2 + 255)) / (255 * (259 - a.contrast * 2.2))
  for (let v = 0; v < 256; v++) {
    let x = ((v - a.black) * 255) / range
    x += bright
    x = k * (x - 128) + 128
    lut[0][v] = x + a.warmth * 0.9
    lut[1][v] = x + a.warmth * 0.15
    lut[2][v] = x - a.warmth * 0.9
  }
  const sat = 1 + a.saturation / 50
  for (let i = 0; i < d.length; i += 4) {
    let r = lut[0][d[i]]
    let g = lut[1][d[i + 1]]
    let b = lut[2][d[i + 2]]
    if (sat !== 1) {
      const l = 0.299 * r + 0.587 * g + 0.114 * b
      r = l + (r - l) * sat
      g = l + (g - l) * sat
      b = l + (b - l) * sat
    }
    d[i] = r
    d[i + 1] = g
    d[i + 2] = b
  }
  if (a.sharpness > 0) sharpen(d, w, h, (a.sharpness / 100) * 0.9 * Math.max(0.5, scale))
  ctx.putImageData(img, 0, 0)
}

/** Unsharp mask with a 3x3 blur: adds back a share of the detail the blur removes. */
function sharpen(d: Uint8ClampedArray, w: number, h: number, amount: number) {
  const src = new Uint8ClampedArray(d)
  const row = w * 4
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * row + x * 4
      for (let c = 0; c < 3; c++) {
        const j = i + c
        const blur = (src[j - row - 4] + 2 * src[j - row] + src[j - row + 4] + 2 * src[j - 4] + 4 * src[j] + 2 * src[j + 4]
          + src[j + row - 4] + 2 * src[j + row] + src[j + row + 4]) / 16
        d[j] = src[j] + (src[j] - blur) * amount * 2
      }
    }
  }
}

/** Settings that make a typical phone photo of a property look clearer and brighter, kept gentle. */
export function autoEnhance(bmp: ImageBitmap, e: Edit): Adjust {
  const c = render(bmp, { ...e, adjust: NO_ADJUST }, 400, false)
  const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
  const hist = new Uint32Array(256)
  let sum = 0
  let satSum = 0
  const n = d.length / 4
  for (let i = 0; i < d.length; i += 4) {
    const l = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2])
    hist[l]++
    sum += l
    satSum = satSum + Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2])
  }
  const pct = (p: number) => {
    let acc = 0
    for (let v = 0; v < 256; v++) {
      acc += hist[v]
      if (acc >= n * p) return v
    }
    return 255
  }
  const black = Math.min(40, pct(0.005))
  const white = Math.max(205, pct(0.995))
  const mean = sum / n
  const avgSat = satSum / n
  return {
    black,
    white,
    brightness: mean < 95 ? 10 : mean < 115 ? 5 : mean > 175 ? -4 : 0,
    contrast: 8,
    saturation: avgSat < 40 ? 14 : avgSat < 70 ? 8 : 0,
    warmth: 2,
    sharpness: 35,
  }
}

export function toJpeg(canvas: HTMLCanvasElement, quality = 0.9): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not save the photo'))), 'image/jpeg', quality),
  )
}
