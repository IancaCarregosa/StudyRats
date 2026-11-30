import { useEffect, useRef, useState } from 'react'
import { Camera } from 'lucide-react'
import { photoBlob } from '@/lib/image'
import { Button } from '@/components/ui/button'

type Props = {
  facing: 'user' | 'environment'
  onCapture: (blob: Blob) => void
}

const MAX_SIZE = 1280 // lado maior da imagem final, em pixels

// Abre UMA câmera por vez (no iOS não dá para abrir duas ao mesmo tempo).
// Quem usa decide a ordem: frente, depois verso. Use key={facing} para trocar de câmera.
export default function CameraCapture({ facing, onCapture }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let stream: MediaStream | null = null
    let cancelled = false

    setReady(false)
    setError(null)

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Câmera indisponível. O navegador exige HTTPS (ou localhost).')
      return
    }

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: facing }, audio: false })
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop())
          return
        }
        stream = s
        if (videoRef.current) {
          videoRef.current.srcObject = s
          videoRef.current.play().catch(() => {})
        }
        setReady(true)
      })
      .catch(() => {
        setError('Não foi possível acessar a câmera. Verifique a permissão do navegador.')
      })

    // desliga a câmera ao trocar de câmera ou sair da tela
    return () => {
      cancelled = true
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [facing, attempt])

  function capture() {
    const video = videoRef.current
    if (!video || !video.videoWidth) return

    const scale = Math.min(1, MAX_SIZE / Math.max(video.videoWidth, video.videoHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(video.videoWidth * scale)
    canvas.height = Math.round(video.videoHeight * scale)
    canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height)

    // JPEG funciona em todos os navegadores (WebP não é garantido no Safari)
    canvas.toBlob(
      (blob) => {
        if (blob) onCapture(blob)
      },
      'image/jpeg',
      0.8
    )
  }

  // saída alternativa: abre o app de câmera do aparelho
  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      onCapture(await photoBlob(file, MAX_SIZE))
    } catch {
      setError('Não foi possível ler essa foto. Tente de novo.')
    }
  }

  return (
    <div className="relative aspect-[3/4] w-full overflow-hidden rounded-3xl bg-black">
      {error ? (
        <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center text-white">
          <Camera className="size-10 opacity-70" />
          <p className="text-sm">{error}</p>
          <div className="flex w-full flex-col gap-2">
            <Button onClick={() => setAttempt((a) => a + 1)}>Tentar de novo</Button>
            <Button variant="outline" onClick={() => fileRef.current?.click()}>
              Usar a câmera do aparelho
            </Button>
          </div>
        </div>
      ) : (
        <>
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className={`h-full w-full object-cover ${facing === 'user' ? '-scale-x-100' : ''}`}
          />
          <div className="absolute inset-x-0 bottom-5 flex justify-center">
            <button
              type="button"
              onClick={capture}
              disabled={!ready}
              aria-label="Tirar foto"
              className="flex size-[72px] items-center justify-center rounded-full border-4 border-white bg-white/20 transition-opacity disabled:opacity-40"
            >
              <span className="size-14 rounded-full bg-white" />
            </button>
          </div>
        </>
      )}

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture={facing}
        className="hidden"
        onChange={handleFile}
      />
    </div>
  )
}