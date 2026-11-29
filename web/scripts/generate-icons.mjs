// public/icon.svg'den raster ikonları üretir (manifest, Apple ana ekran, Google logo).
// Logo değişirse yeniden çalıştırın:  node scripts/generate-icons.mjs
import path from 'path'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

const pub = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public')
const svg = path.join(pub, 'icon.svg')
const GREEN = '#2fb552' // icon.svg zemin rengi

const targets = [
  // Yuvarlak köşeli, şeffaf zemin (tarayıcı / manifest "any" / schema.org logo)
  { file: 'icon-192.png', size: 192 },
  { file: 'icon-512.png', size: 512 },
  // iOS köşeleri kendisi yuvarlar; şeffaf köşeler siyah görünmesin diye zemin dolu
  { file: 'apple-touch-icon.png', size: 180, flatten: true },
  // Android "maskable": logo güvenli alanda (%80), kenarlar zemin rengi
  { file: 'icon-maskable-512.png', size: 512, flatten: true, pad: 0.1 },
]

for (const t of targets) {
  const inner = Math.round(t.size * (1 - 2 * (t.pad ?? 0)))
  let img = sharp(svg, { density: 72 * (inner / 64) * 2 }).resize(inner, inner)
  if (t.pad) {
    const p = Math.round((t.size - inner) / 2)
    img = sharp(await img.png().toBuffer()).extend({ top: p, bottom: t.size - inner - p, left: p, right: t.size - inner - p, background: GREEN })
  }
  if (t.flatten) img = img.flatten({ background: GREEN })
  await img.png({ compressionLevel: 9 }).toFile(path.join(pub, t.file))
  console.log('✓', t.file)
}
