// Recorta o centro da imagem em um quadrado e reduz para size x size (JPEG).
// Um avatar de 256 px fica com ~20-40 KB.
export async function squareAvatarBlob(file: File, size = 256): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const sx = (bitmap.width - side) / 2
  const sy = (bitmap.height - side) / 2

  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  canvas.getContext('2d')?.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size)
  bitmap.close()

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Falha ao processar a imagem'))),
      'image/jpeg',
      0.85
    )
  })
}

// Recorta o centro da imagem em formato largo (3:1) com 1200 px de largura.
// Fica com ~80-150 KB em JPEG.
export async function bannerBlob(file: File, width = 1200, ratio = 3): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const height = Math.round(width / ratio)

  // maior retângulo 3:1 que cabe dentro da imagem original
  let sw = bitmap.width
  let sh = Math.round(sw / ratio)
  if (sh > bitmap.height) {
    sh = bitmap.height
    sw = Math.round(sh * ratio)
  }
  const sx = (bitmap.width - sw) / 2
  const sy = (bitmap.height - sh) / 2

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.getContext('2d')?.drawImage(bitmap, sx, sy, sw, sh, 0, 0, width, height)
  bitmap.close()

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Falha ao processar a imagem'))),
      'image/jpeg',
      0.8
    )
  })
}