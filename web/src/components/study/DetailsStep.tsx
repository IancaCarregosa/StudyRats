import { useState } from 'react'
import { Flame } from 'lucide-react'
import { TAGS } from '@/lib/tags'
import { formatDuration } from '@/lib/time'
import StepFooter from '@/components/study/StepFooter'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

const PRESETS = [15, 30, 45, 60, 90, 120, 180]
const MAX_MINUTES = 720 // 12 horas, mesmo limite do banco

function NumberBox({
  label,
  unit,
  value,
  max,
  onChange,
}: {
  label: string
  unit: string
  value: string
  max: number
  onChange: (v: string) => void
}) {
  return (
    <label className="flex flex-1 items-center gap-2">
      <input
        type="number"
        inputMode="numeric"
        min={0}
        max={max}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className="h-12 w-full min-w-0 rounded-xl bg-card text-center text-lg font-bold text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground"
      />
      <span className="text-sm font-medium">{unit}</span>
    </label>
  )
}

export default function DetailsStep({
  title,
  onTitle,
  tag,
  onTag,
  minutes,
  onMinutes,
  onContinue,
}: {
  title: string
  onTitle: (v: string) => void
  tag: string
  onTag: (v: string) => void
  minutes: number
  onMinutes: (v: number) => void
  onContinue: () => void
}) {
  const [h, setH] = useState(String(Math.floor(minutes / 60)))
  const [m, setM] = useState(String(minutes % 60))

  function apply(hs: string, ms: string) {
    setH(hs)
    setM(ms)
    onMinutes((parseInt(hs, 10) || 0) * 60 + (parseInt(ms, 10) || 0))
  }

  function preset(total: number) {
    apply(String(Math.floor(total / 60)), String(total % 60))
  }

  const tooLong = minutes > MAX_MINUTES
  const valid = title.trim().length >= 2 && minutes >= 1 && !tooLong
  const countsForStreak = minutes >= 30

  return (
    <>
      <div className="flex flex-col gap-6 px-6 pt-6">
        {/* título */}
        <section className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between">
            <label htmlFor="study-title" className="text-sm font-semibold">
              Título
            </label>
            <span className="text-xs text-muted-foreground">{title.length}/80</span>
          </div>
          <Input
            id="study-title"
            value={title}
            onChange={(e) => onTitle(e.target.value)}
            maxLength={80}
            placeholder="Ex.: Biologia, capítulo 4"
            className="h-12 text-base"
          />
        </section>

        {/* categoria */}
        <section className="flex flex-col gap-2">
          <p className="text-sm font-semibold">Categoria</p>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Categoria">
            {TAGS.map((t) => {
              const active = t.value === tag
              return (
                <button
                  key={t.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onTag(t.value)}
                  className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                    active
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'bg-card text-muted-foreground'
                  }`}
                >
                  {t.label}
                </button>
              )
            })}
          </div>
        </section>

        {/* duração */}
        <section className="rounded-3xl bg-primary p-5 text-primary-foreground">
          <p className="text-[11px] font-semibold uppercase tracking-wide opacity-80">
            Quanto tempo?
          </p>
          <p className="mt-1 text-5xl font-bold leading-none">
            {minutes > 0 ? formatDuration(minutes) : '0 min'}
          </p>

          <div className="mt-4 flex items-center gap-3">
            <NumberBox label="Horas" unit="h" value={h} max={12} onChange={(v) => apply(v, m)} />
            <NumberBox label="Minutos" unit="min" value={m} max={59} onChange={(v) => apply(h, v)} />
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => preset(p)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                  minutes === p
                    ? 'bg-card text-primary'
                    : 'bg-primary-foreground/20 text-primary-foreground'
                }`}
              >
                {formatDuration(p)}
              </button>
            ))}
          </div>

          <p className="mt-4 flex items-center gap-1.5 text-xs opacity-90">
            <Flame className="size-3.5 shrink-0" />
            {countsForStreak
              ? 'Este registro conta para a sua sequência.'
              : 'Registros de 30 min ou mais contam para a sua sequência.'}
          </p>
          {tooLong && <p className="mt-2 text-xs font-semibold">A duração máxima é de 12 horas.</p>}
        </section>
      </div>

      <StepFooter>
        <Button
          onClick={onContinue}
          disabled={!valid}
          className="h-[52px] w-full rounded-xl text-base font-semibold"
        >
          Continuar para as fotos
        </Button>
      </StepFooter>
    </>
  )
}