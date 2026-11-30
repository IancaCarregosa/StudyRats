import { Check, Clock } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { tagLabel } from '@/lib/tags'
import { formatDuration } from '@/lib/time'
import { useObjectUrl } from '@/lib/useObjectUrl'
import Avatar from '@/components/Avatar'
import StepFooter from '@/components/study/StepFooter'
import { Button } from '@/components/ui/button'

export type StudyGroup = { id: string; name: string; banner_path: string | null }

export default function ReviewStep({
  profile,
  title,
  tag,
  minutes,
  front,
  back,
  groups,
  selected,
  onToggle,
  onEditPhotos,
  onEditDetails,
  onPublish,
  busy,
  error,
}: {
  profile: { name: string; avatar: string | null }
  title: string
  tag: string
  minutes: number
  front: Blob | null
  back: Blob | null
  groups: StudyGroup[] | null
  selected: string[]
  onToggle: (id: string) => void
  onEditPhotos: () => void
  onEditDetails: () => void
  onPublish: () => void
  busy: boolean
  error: string | null
}) {
  const frontUrl = useObjectUrl(front)
  const backUrl = useObjectUrl(back)

  return (
    <>
      <div className="flex flex-col gap-6 px-6 pt-6">
        {/* prévia do post */}
        <section className="flex flex-col gap-2">
          <p className="text-sm font-semibold">Prévia do post</p>
          <article className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
            <div className="flex items-center gap-3">
              <Avatar path={profile.avatar} name={profile.name || '?'} size={40} />
              <div className="min-w-0">
                <p className="truncate font-semibold">{profile.name}</p>
                <p className="text-xs text-muted-foreground">Agora</p>
              </div>
            </div>

            <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-muted">
              {backUrl && (
                <img src={backUrl} alt="Foto do ambiente" className="h-full w-full object-cover" />
              )}
              {frontUrl && (
                <img
                  src={frontUrl}
                  alt="Sua foto"
                  className="absolute left-2 top-2 h-20 w-[3.75rem] rounded-lg border-2 border-card object-cover shadow"
                />
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-chip px-3 py-1.5 text-xs font-semibold text-chip-foreground">
                <Clock className="size-3.5" />
                {formatDuration(minutes)} de estudo
              </span>
              <span className="text-xs text-muted-foreground">{tagLabel(tag)}</span>
            </div>

            <p className="whitespace-pre-line break-words text-sm">{title}</p>
          </article>

          <div className="flex gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={onEditDetails} disabled={busy}>
              Editar dados
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={onEditPhotos} disabled={busy}>
              Refazer fotos
            </Button>
          </div>
        </section>

        {/* onde publicar */}
        <section className="flex flex-col gap-3">
          <div>
            <h2 className="text-xl font-bold">Publicar em</h2>
            <p className="text-xs text-muted-foreground">
              O registro sempre conta no ranking mundial e na sua sequência.
            </p>
          </div>

          {groups === null ? (
            <p className="text-sm text-muted-foreground">Carregando grupos...</p>
          ) : groups.length === 0 ? (
            <p className="rounded-2xl border bg-card p-4 text-sm text-muted-foreground">
              Você ainda não está em nenhum grupo, então o registro não vai aparecer no feed de
              ninguém. Entre em um grupo na aba Grupos.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {groups.map((g) => {
                const on = selected.includes(g.id)
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onToggle(g.id)}
                    aria-pressed={on}
                    disabled={busy}
                    className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition-colors ${
                      on ? 'border-primary bg-primary/10' : 'bg-card'
                    }`}
                  >
                    <span className="size-10 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-primary/30 to-brand/30">
                      {g.banner_path && (
                        <img
                          src={supabase.storage.from('group-banners').getPublicUrl(g.banner_path).data.publicUrl}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      )}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold">{g.name}</span>
                    <span
                      className={`flex size-6 shrink-0 items-center justify-center rounded-full border ${
                        on ? 'border-primary bg-primary text-primary-foreground' : ''
                      }`}
                    >
                      {on && <Check className="size-3.5" strokeWidth={3} />}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </section>
      </div>

      <StepFooter>
        {error && <p className="text-center text-sm text-red-500">{error}</p>}
        <Button
          onClick={onPublish}
          disabled={busy}
          className="h-[52px] w-full rounded-xl text-base font-semibold"
        >
          {busy ? 'Enviando...' : 'Publicar registro'}
        </Button>
      </StepFooter>
    </>
  )
}