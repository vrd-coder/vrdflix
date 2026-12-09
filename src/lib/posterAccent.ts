const accentCache = new Map<string, Promise<string>>()

function titleFallback(title: string) {
  const normalized = title.toLowerCase()
  if (normalized.includes('doomsday')) return '#4ade80'
  if (normalized.includes('dune') && /\b(3|three)\b/.test(normalized)) return '#d4af37'
  let hash = 0
  for (const char of title) hash = (hash * 31 + char.charCodeAt(0)) | 0
  return `hsl(${Math.abs(hash) % 360} 72% 58%)`
}

function sampleImage(url: string, fallback: string): Promise<string> {
  return new Promise(resolve => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 28
        const context = canvas.getContext('2d', { willReadFrequently: true })
        if (!context) return resolve(fallback)
        context.drawImage(image, 0, 0, 28, 28)
        const pixels = context.getImageData(0, 0, 28, 28).data
        const bins = Array.from({ length: 12 }, () => ({ weight: 0, r: 0, g: 0, b: 0, count: 0 }))
        for (let index = 0; index < pixels.length; index += 16) {
          const r = pixels[index], g = pixels[index + 1], b = pixels[index + 2]
          const max = Math.max(r, g, b), min = Math.min(r, g, b)
          const saturation = max ? (max - min) / max : 0
          const light = (r * .2126 + g * .7152 + b * .0722)
          if (saturation < .24 || light < 24 || light > 236) continue
          let hue = max === r ? 60 * (((g - b) / (max - min)) % 6) : max === g ? 60 * ((b - r) / (max - min) + 2) : 60 * ((r - g) / (max - min) + 4)
          if (hue < 0) hue += 360
          const bin = bins[Math.floor(hue / 30) % 12]
          const weight = saturation * (1 - Math.abs(light - 135) / 220)
          bin.weight += weight; bin.r += r * weight; bin.g += g * weight; bin.b += b * weight; bin.count++
        }
        const dominant = bins.reduce((best, bin) => bin.weight > best.weight ? bin : best, bins[0])
        if (!dominant.count || !dominant.weight) return resolve(fallback)
        const r = Math.round(dominant.r / dominant.weight), g = Math.round(dominant.g / dominant.weight), b = Math.round(dominant.b / dominant.weight)
        resolve(`rgb(${r} ${g} ${b})`)
      } catch {
        resolve(fallback)
      }
    }
    image.onerror = () => resolve(fallback)
    image.src = url
  })
}

export function getPosterAccent(url: string, title: string): Promise<string> {
  const fallback = titleFallback(title)
  if (!url) return Promise.resolve(fallback)
  let result = accentCache.get(url)
  if (!result) {
    result = sampleImage(url, fallback)
    accentCache.set(url, result)
  }
  return result
}
