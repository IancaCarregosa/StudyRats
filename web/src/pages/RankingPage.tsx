import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { daysLeftLabel, formatHMin, formatPeriodRange } from '@/lib/time'
import Avatar from '@/components/Avatar'

type Scope = 'global' | 'group'
type Period = 'week' | 'month'

type Row = {
  pos: number
  user_id: string
  display_name: string
  avatar_url: string | null
  logs_count: number
  total_minutes: number
}

type PeriodInfo = { period_start: string; period_end: string; days_left: number }
type Group = { id: string; name: string }

const SCOPES: { value: Scope; label: string }[] = [
  { value: 'global', label: 'Mundial' },
  { value: 'group', label: 'Por grupo' },
]
const PERIODS: { value: Period; label: string }[] = [
  { value: 'week', label: 'Semanal' },
  { value: 'month', label: 'Mensal' },
]

// estilo dos três primeiros cartões
const PODIUM = [
  {
    card: 'border-primary bg-primary/10 dark:border-brand dark:bg-card',
    badge: 'bg-primary text-primary-foreground dark:bg-brand dark:text-brand-foreground',
    count: 'text-primary',
  },
  {
    card: 'border-brand bg-brand/15 dark:border-border dark:bg-card',
    badge: 'bg-brand text-brand-foreground dark:bg-primary/30 dark:text-foreground',
    count: 'text-foreground',
  },
  {
    card: 'bg-card',
    badge: 'bg-secondary text-foreground',
    count: 'text-foreground',
  },
]

const records = (n: number) => `${n} ${n === 1 ? 'registro' : 'registros'}`

// Controle de duas ou mais opções (a opção ativa fica preenchida)
function Segmented<T extends string>({
  options,
  value,
  onChange,
  large,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
  large?: boolean
}) {
  return (
    <div
      role="tablist"
      className={
        large
          ? 'flex gap-1 rounded-2xl border bg-card p-1'
          : 'flex gap-1 rounded-xl border bg-secondary p-1'
      }
    >
      {options.map((o) => {
        const active = o.value === value
        const base = large ? 'h-11 rounded-xl text-sm' : 'h-9 rounded-lg text-xs'
        const state = large
          ? active
            ? 'bg-primary text-primary-foreground'
            : 'text-muted-foreground'
          : active
            ? 'bg-card text-primary shadow-sm'
            : 'text-muted-foreground'
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={`flex-1 font-semibold transition-colors ${base} ${state}`}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

export default function RankingPage({ userId }: { userId: string }) {
  const [scope, setScope] = useState<Scope>('global')
  const [period, setPeriod] = useState<Period>('week')
  const [groups, setGroups] = useState<Group[]>([])
  const [groupId, setGroupId] = useState<string | null>(null)

  const [rows, setRows] = useState<Row[]>([])
  const [info, setInfo] = useState<PeriodInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // meus grupos (para a aba "Por grupo")
  useEffect(() => {
    supabase
      .from('group_members')
      .select('group:groups(id, name)')
      .eq('user_id', userId)
      .then(({ data }) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        setGroups((data ?? []).map((r: any) => r.group).filter(Boolean) as Group[])
      })
  }, [userId])

  const activeGroup = groupId ?? groups[0]?.id ?? null
  const needsGroup = scope === 'group' && !activeGroup

  useEffect(() => {
    if (needsGroup) {
      setRows([])
      setLoading(false)
      return
    }

    let cancelled = false
    setLoading(true)
    setError(null)

    Promise.all([
      supabase.rpc('get_ranking', {
        p_period: period,
        p_group_id: scope === 'group' ? activeGroup : null,
      }),
      supabase.rpc('get_ranking_period', { p_period: period }),
    ]).then(([r, p]) => {
      if (cancelled) return
      const firstError = r.error ?? p.error
      if (firstError) setError(firstError.message)
      else {
        setRows((r.data ?? []) as Row[])
        setInfo(((p.data ?? [])[0] ?? null) as PeriodInfo | null)
      }
      setLoading(false)
    })

    return () => {
      cancelled = true
    }
  }, [scope, period, activeGroup, needsGroup])

  const me = rows.find((r) => r.user_id === userId)
  const podium = rows.slice(0, 3)
  const rest = rows.slice(3)
  const inPeriod = period === 'week' ? 'nesta semana' : 'neste mês'

  return (
    <div className="flex flex-col gap-5 px-6 pt-6">
      <header>
        <h1 className="text-3xl font-bold leading-tight">Ranking</h1>
        <p className="mt-1 text-sm text-muted-foreground">Cada registro conta. Cada hora também.</p>
      </header>

      <div className="flex flex-col gap-3">
        <Segmented options={SCOPES} value={scope} onChange={setScope} large />
        <Segmented options={PERIODS} value={period} onChange={setPeriod} />

        {scope === 'group' && groups.length > 0 && (
          <select
            value={activeGroup ?? ''}
            onChange={(e) => setGroupId(e.target.value)}
            aria-label="Escolher grupo"
            className="h-11 w-full rounded-xl border bg-card px-3 text-sm font-medium"
          >
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {info && !needsGroup && (
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold">{formatPeriodRange(info.period_start, info.period_end)}</span>
          <span className="text-muted-foreground">{daysLeftLabel(info.days_left)}</span>
        </div>
      )}

      {error && <p className="text-sm text-red-500">{error}</p>}

      {needsGroup ? (
        <p className="text-sm text-muted-foreground">
          Você ainda não está em nenhum grupo. Entre em um na aba Grupos para ver o ranking dele.
        </p>
      ) : loading ? (
        <p className="text-sm text-muted-foreground">Carregando...</p>
      ) : (
        <>
          {/* sua posição */}
          <section className="rounded-3xl bg-primary p-5 text-primary-foreground">
            <div className="flex items-center gap-5">
              <span className="text-5xl font-bold leading-none">{me ? `${me.pos}º` : '—'}</span>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide opacity-80">
                  Sua posição {period === 'week' ? 'na semana' : 'no mês'}
                </p>
                <p className="mt-1 text-sm font-semibold">
                  {me
                    ? `${records(me.logs_count)} · ${formatHMin(me.total_minutes)} de foco`
                    : `Registre um estudo ${period === 'week' ? 'esta semana' : 'este mês'} para entrar.`}
                </p>
              </div>
            </div>
          </section>

          {/* lista */}
          <section className="flex flex-col gap-3">
            <div>
              <h2 className="text-xl font-bold">Quem está no ritmo</h2>
              <p className="text-xs text-muted-foreground">
                Ranking por horas estudadas · registros como desempate.
              </p>
            </div>

            {rows.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Ninguém registrou estudo {inPeriod} ainda.
              </p>
            ) : (
              <>
                {podium.map((r, i) => {
                  const style = PODIUM[i]
                  const mine = r.user_id === userId
                  const label =
                    r.logs_count === 0
                      ? null
                      : r.pos === 1
                        ? `Líder ${period === 'week' ? 'da semana' : 'do mês'}`
                        : `${r.pos}º lugar`
                  return (
                    <div
                      key={r.user_id}
                      className={`flex items-center gap-3 rounded-2xl border p-4 ${style.card}`}
                    >
                      <span
                        className={`flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${style.badge}`}
                      >
                        {r.pos}
                      </span>
                      <Avatar path={r.avatar_url} name={r.display_name} size={56} />
                      <div className="min-w-0 flex-1">
                        {label && (
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-primary dark:text-brand">
                            {label}
                          </p>
                        )}
                        <p className="truncate font-semibold">
                          {r.display_name}
                          {mine ? ' (você)' : ''}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {r.logs_count === 0
                            ? `Sem registros ${inPeriod}.`
                            : i === 0
                              ? 'Constância que inspira.'
                              : 'No ritmo da conquista.'}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className={`text-sm font-bold ${style.count}`}>{records(r.logs_count)}</p>
                        <p className="text-xs text-muted-foreground">{formatHMin(r.total_minutes)}</p>
                      </div>
                    </div>
                  )
                })}

                {rest.length > 0 && (
                  <div className="divide-y overflow-hidden rounded-2xl border bg-card">
                    {rest.map((r) => {
                      const mine = r.user_id === userId
                      return (
                        <div
                          key={r.user_id}
                          className={`flex items-center gap-3 px-4 py-3 ${mine ? 'bg-accent' : ''}`}
                        >
                          <span
                            className={`w-6 text-center text-sm font-semibold ${
                              mine ? 'text-primary' : 'text-muted-foreground'
                            }`}
                          >
                            {r.pos}
                          </span>
                          <Avatar path={r.avatar_url} name={r.display_name} size={44} />
                          <p
                            className={`min-w-0 flex-1 truncate text-sm ${
                              mine ? 'font-semibold text-primary' : 'font-medium'
                            }`}
                          >
                            {mine ? 'Você' : r.display_name}
                          </p>
                          <div className="shrink-0 text-right">
                            <p className={`text-sm font-bold ${mine ? 'text-primary' : ''}`}>
                              {records(r.logs_count)}
                            </p>
                            <p
                              className={`text-xs ${mine ? 'text-primary' : 'text-muted-foreground'}`}
                            >
                              {formatHMin(r.total_minutes)}
                            </p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </>
            )}
          </section>

          <p className="text-xs text-muted-foreground">
            Seu progresso é maior que uma posição. Continue!
          </p>
        </>
      )}
    </div>
  )
}