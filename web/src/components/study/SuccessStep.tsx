import { useEffect, useState } from 'react'
import { Check, Flame, Target } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { formatDuration } from '@/lib/time'
import StepFooter from '@/components/study/StepFooter'
import { Button } from '@/components/ui/button'

type Stats = {
  streak: number
  best_streak: number
  today_minutes: number
  goal_minutes: number | null
}

export default function SuccessStep({
  minutes,
  onHome,
  onAnother,
}: {
  minutes: number
  onHome: () => void
  onAnother: () => void
}) {
  const [stats, setStats] = useState<Stats | null>(null)

  useEffect(() => {
    supabase.rpc('get_my_stats').then(({ data }) => {
      setStats(((data ?? [])[0] ?? null) as Stats | null)
    })
  }, [])

  const goal = stats?.goal_minutes ?? null
  const today = stats?.today_minutes ?? 0
  const goalDone = goal !== null && today >= goal
  const pct = goal ? Math.min(100, Math.round((today / goal) * 100)) : 0
  const streak = stats?.streak ?? 0

  return (
    <>
      <div className="flex flex-col items-center gap-6 px-6 pt-6 text-center">
        <span className="flex size-20 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Check className="size-10" strokeWidth={3} />
        </span>

        <div>
          <h1 className="text-3xl font-bold leading-tight">Registro publicado!</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatDuration(minutes)} de estudo registrados.
          </p>
        </div>

        <div className="flex w-full flex-col gap-3 text-left">
          <div className="flex items-center gap-4 rounded-2xl border border-primary/20 bg-primary/20 p-4">
            <Flame className="size-6 shrink-0 text-primary" />
            <div>
              <p className="text-2xl font-bold leading-none">
                {stats ? `${streak} ${streak === 1 ? 'dia' : 'dias'}` : '—'}
              </p>
              <p className="mt-1 text-sm font-semibold">Sequência atual</p>
              <p className="text-xs text-muted-foreground">
                {stats ? `Seu recorde: ${stats.best_streak} ${stats.best_streak === 1 ? 'dia' : 'dias'}` : ' '}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
            <div className="flex items-center gap-4">
              <Target className="size-6 shrink-0 text-primary" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">Meta de hoje</p>
                <p className="text-xs text-muted-foreground">
                  {!stats
                    ? ' '
                    : goal
                      ? `${formatDuration(today)} de ${formatDuration(goal)}${goalDone ? ' · concluída' : ''}`
                      : 'Defina uma meta diária no seu perfil.'}
                </p>
              </div>
              {goal && <span className="text-lg font-bold text-primary">{pct}%</span>}
            </div>
            {goal && (
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
              </div>
            )}
          </div>
        </div>
      </div>

      <StepFooter>
        <Button onClick={onHome} className="h-[52px] w-full rounded-xl text-base font-semibold">
          Voltar ao início
        </Button>
        <Button variant="ghost" onClick={onAnother}>
          Registrar outro estudo
        </Button>
      </StepFooter>
    </>
  )
}