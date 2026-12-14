const MAX_SIDE = 1200
const MAX_BYTES = 700 * 1024

export function fitWithin(width: number, height: number, max = MAX_SIDE) {
  const scale = Math.min(1, max / Math.max(width, height))

  return {
    height: Math.max(1, Math.round(height * scale)),
    width: Math.max(1, Math.round(width * scale)),
  }
}

function toBlob(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', quality),
  )
}

export async function shrinkImage(file: File): Promise<File> {
  let bitmap: ImageBitmap

  try {
    bitmap = await createImageBitmap(file)
  } catch {
    return file
  }

  const { height, width } = fitWithin(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()

  for (const quality of [0.85, 0.7, 0.5]) {
    const blob = await toBlob(canvas, quality)

    if (blob && blob.size <= MAX_BYTES) {
      return new File([blob], 'cover.jpg', { type: 'image/jpeg' })
    }
  }

  return file
}
