// Draws the app icons, favicons and share image from codex.svg: pnpm icons
import { readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const PUBLIC = new URL('../../public/', import.meta.url)
const source = await readFile(new URL('codex.svg', import.meta.url), 'utf8')

const style = source.match(/<style>(.*?)<\/style>/s)?.[1]
if (!style) throw new Error('codex.svg has no <style>')
const light = `${style}.bg{fill:#f6f6f3}`
// Only the SVG favicon follows the theme: launchers keep the light icon
const dark =
  '@media (prefers-color-scheme:dark){.bg{fill:#1c1f1e}.ink{fill:#f1f3f0}.acc{fill:#7ce6b0}}'

type Mark = 'wordmark' | 'mark'

function group(mark: Mark) {
  const found = source.match(
    new RegExp(`<g id="${mark}" data-box="([^"]+)">(.*?)</g>`, 's'),
  )
  if (!found?.[1] || !found[2]) throw new Error(`codex.svg has no #${mark}`)
  const [, , width = 0, height = 0] = found[1].split(' ').map(Number)
  return { body: found[2], box: found[1], height, width }
}

type Fit = { by: 'width' | 'height' | 'diagonal'; share: number }

type Canvas = { width: number; height: number; style?: string }

const square = (size: number): Canvas => ({ height: size, width: size })

/** The mark centred on paper, its width, height or diagonal a share of the canvas width. */
function draw(mark: Mark, fit: Fit, { height, style = light, width }: Canvas) {
  const shape = group(mark)
  const side =
    fit.by === 'diagonal'
      ? Math.hypot(shape.width, shape.height)
      : shape[fit.by]
  const scale = (fit.share * width) / side
  const [w, h] = [shape.width * scale, shape.height * scale]
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><style>${style}</style><rect class="bg" width="${width}" height="${height}"/><svg x="${(width - w) / 2}" y="${(height - h) / 2}" width="${w}" height="${h}" viewBox="${shape.box}">${shape.body}</svg></svg>`
}

const favicon: Fit = { by: 'height', share: 0.84 }

// The launcher crops a maskable icon to the 80 % circle at worst
const icons = {
  any: (size: number) =>
    draw('wordmark', { by: 'width', share: 0.8 }, square(size)),
  favicon: (size: number) => draw('mark', favicon, square(size)),
  maskable: (size: number) =>
    draw('wordmark', { by: 'diagonal', share: 0.72 }, square(size)),
}

const png = (svg: string) => sharp(Buffer.from(svg)).png().toBuffer()

async function write(path: string, data: Buffer | string) {
  await writeFile(new URL(path, PUBLIC), data)
}

/** A .ico of PNG images, as every browser since Vista reads it. */
function ico(images: { size: number; data: Buffer }[]) {
  const header = Buffer.alloc(6 + 16 * images.length)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(images.length, 4)
  let offset = header.length
  images.forEach(({ data, size }, index) => {
    const entry = 6 + 16 * index
    header.writeUInt8(size % 256, entry)
    header.writeUInt8(size % 256, entry + 1)
    header.writeUInt16LE(1, entry + 4)
    header.writeUInt16LE(32, entry + 6)
    header.writeUInt32LE(data.length, entry + 8)
    header.writeUInt32LE(offset, entry + 12)
    offset += data.length
  })
  return Buffer.concat([header, ...images.map(({ data }) => data)])
}

await write('icons/icon-192.png', await png(icons.any(192)))
await write('icons/icon-512.png', await png(icons.any(512)))
await write('icons/maskable-192.png', await png(icons.maskable(192)))
await write('icons/maskable-512.png', await png(icons.maskable(512)))
await write('icons/apple-180.png', await png(icons.any(180)))
await write('icons/icon-32.png', await png(icons.favicon(32)))
await write(
  'images/share.png',
  await png(
    draw('wordmark', { by: 'width', share: 0.6 }, { height: 630, width: 1200 }),
  ),
)
await write(
  'icons/favicon.svg',
  draw('mark', favicon, { ...square(32), style: light + dark }),
)
await write(
  'favicon.ico',
  ico(
    await Promise.all(
      [16, 32, 48].map(async (size) => ({
        data: await png(icons.favicon(size)),
        size,
      })),
    ),
  ),
)
