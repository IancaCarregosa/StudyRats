import { useEffect, useState } from 'react'
import { ChevronLeft, X } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { TAGS } from '@/lib/tags'
import DetailsStep from '@/components/study/DetailsStep'
import PhotosStep from '@/components/study/PhotosStep'
import ReviewStep, { type StudyGroup } from '@/components/study/ReviewStep'
import SuccessStep from '@/components/study/SuccessStep'

type Step = 'details' | 'photos' | 'review' | 'done'

const STEPS: Record<Exclude<Step, 'done'>, { index: number; title: string }> = {
  details: { index: 1, title: 'O que você estudou?' },
  photos: { index: 2, title: 'Hora da foto' },
  review: { index: 3, title: 'Revise e publique' },
}

export default function StudyPage({
  userId,
  onClose,
  onPublished,
}: {
  userId: string
  onClose: () => void
  onPublished: () => void
}) {
  const [step, setStep] = useState<Step>('details')

  // o id do registro é criado antes, para montar o caminho das fotos
  const [logId, setLogId] = useState(() => crypto.randomUUID())
  const [title, setTitle] = useState('')
  const [tag, setTag] = useState<string>(TAGS[0].value)
  const [minutes, setMinutes] = useState(30)
  const [front, setFront] = useState<Blob | null>(null)
  const [back, setBack] = useState<Blob | null>(null)

  const [profile, setProfile] = useState<{ name: string; avatar: string | null }>({
    name: '',
    avatar: null,
  })
  const [groups, setGroups] = useState<StudyGroup[] | null>(null)
  const [selected, setSelected] = useState<string[]>([])

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedMinutes, setSavedMinutes] = useState(0)

  // dados para a prévia (seu nome e foto) e para a lista de grupos (todos já marcados)
  useEffect(() => {
    supabase
      .from('profiles')
      .select('display_name, avatar_url')
      .eq('id', userId)
      .single()
      .then(({ data }) => {
        if (data) setProfile({ name: data.display_name, avatar: data.avatar_url })
      })

    supabase
      .from('group_members')
      .select('group:groups(id, name, banner_path)')
      .eq('user_id', userId)
      .then(({ data }) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const list = (data ?? []).map((r: any) => r.group).filter(Boolean) as StudyGroup[]
        setGroups(list)
        setSelected(list.map((g) => g.id))
      })
  }, [userId])

  function toggleGroup(id: string) {
    setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))
  }

  function resetAll() {
    setLogId(crypto.randomUUID())
    setTitle('')
    setTag(TAGS[0].value)
    setMinutes(30)
    setFront(null)
    setBack(null)
    setError(null)
    setStep('details')
  }

  function handleBack() {
    if (step === 'photos') return setStep('details')
    if (step === 'review') return setStep('photos')
    if (step === 'done') return onPublished()

    // primeiro passo: sair da tela
    if ((title.trim() || front || back) && !window.confirm('Descartar este registro?')) return
    onClose()
  }

  async function publish() {
    if (!front || !back) return
    setError(null)
    setBusy(true)

    const base = `${userId}/${logId}`
    const frontKey = `${base}/front.jpg`
    const backKey = `${base}/back.jpg`
    const bucket = supabase.storage.from('study-photos')

    // upsert: se uma tentativa anterior falhou no meio, reenviar não dá erro
    const up1 = await bucket.upload(frontKey, front, { contentType: 'image/jpeg', upsert: true })
    if (up1.error) {
      setBusy(false)
      return setError(`Falha ao enviar a foto da frente: ${up1.error.message}`)
    }
    const up2 = await bucket.upload(backKey, back, { contentType: 'image/jpeg', upsert: true })
    if (up2.error) {
      setBusy(false)
      return setError(`Falha ao enviar a foto de trás: ${up2.error.message}`)
    }

    const { error } = await supabase.rpc('create_study_log', {
      p_id: logId,
      p_title: title,
      p_tag: tag,
      p_duration_minutes: minutes,
      p_front_key: frontKey,
      p_back_key: backKey,
      p_group_ids: selected,
    })

    setBusy(false)
    if (error) return setError(error.message)

    setSavedMinutes(minutes)
    setStep('done')
  }

  const meta = step === 'done' ? null : STEPS[step]

  return (
    <div>
      {/* cabeçalho */}
      <header className="flex items-start gap-3 px-6 pt-6">
        <button
          type="button"
          onClick={handleBack}
          aria-label={step === 'details' || step === 'done' ? 'Fechar' : 'Voltar'}
          className="flex size-11 shrink-0 items-center justify-center rounded-full border bg-card"
        >
          {step === 'details' || step === 'done' ? (
            <X className="size-5" />
          ) : (
            <ChevronLeft className="size-5" />
          )}
        </button>

        {meta && (
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Novo registro · Passo {meta.index} de 3
            </p>
            <h1 className="text-2xl font-bold leading-tight">{meta.title}</h1>
          </div>
        )}
      </header>

      {/* progresso */}
      {meta && (
        <div className="mt-4 flex gap-2 px-6" role="progressbar" aria-valuemin={1} aria-valuemax={3} aria-valuenow={meta.index}>
          {[1, 2, 3].map((n) => (
            <span
              key={n}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                n <= meta.index ? 'bg-primary' : 'bg-border'
              }`}
            />
          ))}
        </div>
      )}

      {step === 'details' && (
        <DetailsStep
          title={title}
          onTitle={setTitle}
          tag={tag}
          onTag={setTag}
          minutes={minutes}
          onMinutes={setMinutes}
          onContinue={() => setStep('photos')}
        />
      )}

      {step === 'photos' && (
        <PhotosStep
          front={front}
          back={back}
          onFront={setFront}
          onBack={setBack}
          onContinue={() => setStep('review')}
        />
      )}

      {step === 'review' && (
        <ReviewStep
          profile={profile}
          title={title.trim()}
          tag={tag}
          minutes={minutes}
          front={front}
          back={back}
          groups={groups}
          selected={selected}
          onToggle={toggleGroup}
          onEditPhotos={() => setStep('photos')}
          onEditDetails={() => setStep('details')}
          onPublish={publish}
          busy={busy}
          error={error}
        />
      )}

      {step === 'done' && (
        <SuccessStep minutes={savedMinutes} onHome={onPublished} onAnother={resetAll} />
      )}
    </div>
  )
}