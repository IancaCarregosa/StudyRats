import { useState } from 'react'
import { Camera, Check } from 'lucide-react'
import { useObjectUrl } from '@/lib/useObjectUrl'
import CameraCapture from '@/components/CameraCapture'
import StepFooter from '@/components/study/StepFooter'
import { Button } from '@/components/ui/button'

type Slot = 'front' | 'back'

function SlotButton({
  label,
  hint,
  url,
  active,
  onClick,
}: {
  label: string
  hint: string
  url: string | null
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`relative flex flex-1 items-center gap-3 rounded-2xl border p-2 text-left transition-colors ${
        active ? 'border-primary bg-primary/10' : 'bg-card'
      }`}
    >
      <span className="flex h-16 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
        {url ? (
          <img src={url} alt="" className="h-full w-full object-cover" />
        ) : (
          <Camera className="size-5 text-muted-foreground" />
        )}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold">{label}</span>
        <span className="block text-xs text-muted-foreground">{url ? 'Toque para refazer' : hint}</span>
      </span>
      {url && (
        <span className="absolute right-2 top-2 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Check className="size-3" strokeWidth={3} />
        </span>
      )}
    </button>
  )
}

export default function PhotosStep({
  front,
  back,
  onFront,
  onBack,
  onContinue,
}: {
  front: Blob | null
  back: Blob | null
  onFront: (b: Blob) => void
  onBack: (b: Blob) => void
  onContinue: () => void
}) {
  // qual câmera está aberta agora (nenhuma = as duas fotos já foram tiradas)
  const [active, setActive] = useState<Slot | null>(!front ? 'front' : !back ? 'back' : null)

  const frontUrl = useObjectUrl(front)
  const backUrl = useObjectUrl(back)

  function handleCapture(slot: Slot, blob: Blob) {
    if (slot === 'front') {
      onFront(blob)
      setActive(back ? null : 'back')
    } else {
      onBack(blob)
      setActive(front ? null : 'front')
    }
  }

  const both = !!front && !!back

  return (
    <>
      <div className="flex flex-col gap-4 px-6 pt-6">
        <div className="flex gap-3">
          <SlotButton
            label="Você"
            hint="Câmera frontal"
            url={frontUrl}
            active={active === 'front'}
            onClick={() => setActive('front')}
          />
          <SlotButton
            label="Ambiente"
            hint="Câmera traseira"
            url={backUrl}
            active={active === 'back'}
            onClick={() => setActive('back')}
          />
        </div>

        {active ? (
          <CameraCapture
            key={active}
            facing={active === 'front' ? 'user' : 'environment'}
            onCapture={(b) => handleCapture(active, b)}
          />
        ) : (
          <div className="relative aspect-[3/4] w-full overflow-hidden rounded-3xl bg-muted">
            {backUrl && <img src={backUrl} alt="Foto do ambiente" className="h-full w-full object-cover" />}
            {frontUrl && (
              <img
                src={frontUrl}
                alt="Sua foto"
                className="absolute left-3 top-3 w-1/3 rounded-xl border-2 border-card object-cover shadow"
              />
            )}
          </div>
        )}

        <p className="text-center text-xs text-muted-foreground">
          {active === 'front' && 'Primeiro, uma foto sua. Depois, o ambiente onde você estuda.'}
          {active === 'back' && 'Agora, uma foto do ambiente onde você está estudando.'}
          {!active && 'Tudo certo. Toque em uma das fotos acima se quiser refazer.'}
        </p>
      </div>

      {both && !active && (
        <StepFooter>
          <Button onClick={onContinue} className="h-[52px] w-full rounded-xl text-base font-semibold">
            Continuar para a publicação
          </Button>
        </StepFooter>
      )}
    </>
  )
}