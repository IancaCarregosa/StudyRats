import { useCallback, useEffect, useState } from 'react'
import { ChevronLeft, Copy, Flame, MoreHorizontal } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { enrichFeed, FEED_COLUMNS } from '@/lib/feed'
import Avatar from '@/components/Avatar'
import FeedCard, { type FeedItem } from '@/components/FeedCard'
import EditGroupSheet from '@/components/EditGroupSheet'

type Group = {
  id: string
  name: string
  description: string | null
  code: string
  banner_path: string | null
  topics: string[] | null
  owner_id: string
}

type Member = {
  user_id: string
  display_name: string
  avatar_url: string | null
  logs_count: number
  streak: number
}

const MAX_AVATARS = 4

export default function GroupPage({
  groupId,
  userId,
  onBack,
}: {
  groupId: string
  userId: string
  onBack: () => void
}) {
  const [group, setGroup] = useState<Group | null>(null)
  const [members, setMembers] = useState<Member[]>([])
  const [items, setItems] = useState<FeedItem[]>([])
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [copied, setCopied] = useState(false)

  const load = useCallback(async () => {
    const [g, ov, sp] = await Promise.all([
      supabase
        .from('groups')
        .select('id, name, description, code, banner_path, topics, owner_id')
        .eq('id', groupId)
        .single(),
      supabase.rpc('get_group_overview', { p_group_id: groupId }),
      supabase.rpc('get_group_spotlight', { p_group_id: groupId }),
    ])

    const firstError = g.error ?? ov.error ?? sp.error
    if (firstError) {
      setError(firstError.message)
      setLoading(false)
      return
    }

    setGroup(g.data as Group)
    setMembers((ov.data ?? []) as Member[])

    // o último registro de cada membro
    const ids = ((sp.data ?? []) as { study_log_id: string }[]).map((r) => r.study_log_id)
    let list: FeedItem[] = []
    if (ids.length > 0) {
      const { data, error } = await supabase
        .from('study_logs')
        .select(FEED_COLUMNS)
        .in('id', ids)
        .order('created_at', { ascending: false })
      if (error) {
        setError(error.message)
      } else {
        list = (data ?? []) as unknown as FeedItem[]
        setUrls(await enrichFeed(list))
      }
    }
    setItems(list)
    setLoading(false)
  }, [groupId])

  useEffect(() => {
    load()
  }, [load])

  async function copyCode() {
    if (!group) return
    try {
      await navigator.clipboard.writeText(group.code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // sem permissão: o código continua visível na tela
    }
  }

  async function leave() {
    if (!group) return
    const extra =
      group.owner_id === userId && members.length > 1
        ? '\n\nVocê é o dono: o grupo passa para o membro mais antigo.'
        : group.owner_id === userId
          ? '\n\nVocê é o último membro: o grupo será apagado.'
          : ''
    if (!window.confirm(`Sair do grupo "${group.name}"?${extra}`)) return
    const { error } = await supabase.rpc('leave_group', { p_group_id: group.id })
    if (error) return setError(error.message)
    onBack()
  }

  async function deletePost(item: FeedItem) {
    if (!window.confirm('Apagar este registro?')) return
    const { error } = await supabase.from('study_logs').delete().eq('id', item.id)
    if (error) return setError(error.message)
    await supabase.storage.from('study-photos').remove([item.front_photo_key, item.back_photo_key])
    load()
  }

  // posição com empate: mesma quantidade de registros = mesma posição
  const positions: number[] = []
  members.forEach((m, i) => {
    positions.push(i > 0 && m.logs_count === members[i - 1].logs_count ? positions[i - 1] : i + 1)
  })

  const withoutLog = members.filter((m) => !items.some((i) => i.user_id === m.user_id))
  const isOwner = group?.owner_id === userId
  const shown = members.slice(0, MAX_AVATARS)
  const extra = members.length - shown.length

  return (
    <div className="flex flex-col gap-6 px-6 pt-6">
      {/* cabeçalho */}
      <header className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Voltar"
          className="flex size-11 shrink-0 items-center justify-center rounded-full border bg-card"
        >
          <ChevronLeft className="size-5" />
        </button>
        <h1 className="flex-1 truncate text-lg font-semibold">Grupo</h1>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Mais opções"
            className="flex size-11 shrink-0 items-center justify-center rounded-full border bg-card"
          >
            <MoreHorizontal className="size-5" />
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 top-12 z-20 w-48 rounded-xl border bg-popover p-1 shadow-lg">
                {isOwner && (
                  <button
                    type="button"
                    className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-accent"
                    onClick={() => {
                      setMenuOpen(false)
                      setEditing(true)
                    }}
                  >
                    Editar grupo
                  </button>
                )}
                <button
                  type="button"
                  className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-accent"
                  onClick={() => {
                    setMenuOpen(false)
                    leave()
                  }}
                >
                  Sair do grupo
                </button>
              </div>
            </>
          )}
        </div>
      </header>

      {error && <p className="text-sm text-red-500">{error}</p>}

      {loading ? (
        <p className="text-sm text-muted-foreground">Carregando...</p>
      ) : (
        group && (
          <>
            {/* capa */}
            <div className="h-32 w-full overflow-hidden rounded-2xl bg-gradient-to-br from-primary/30 to-brand/30">
              {group.banner_path && (
                <img
                  src={supabase.storage.from('group-banners').getPublicUrl(group.banner_path).data.publicUrl}
                  alt=""
                  className="h-full w-full object-cover"
                />
              )}
            </div>

            {/* nome, descrição e membros */}
            <section className="flex flex-col gap-3">
              <div>
                <h2 className="text-2xl font-bold leading-tight">{group.name}</h2>
                {group.description && (
                  <p className="mt-1 text-sm text-muted-foreground">{group.description}</p>
                )}
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center -space-x-2">
                  {shown.map((m) => (
                    <span key={m.user_id} className="rounded-full ring-2 ring-background">
                      <Avatar path={m.avatar_url} name={m.display_name} size={28} />
                    </span>
                  ))}
                  {extra > 0 && (
                    <span className="flex size-7 items-center justify-center rounded-full bg-chip text-[10px] font-semibold text-chip-foreground ring-2 ring-background">
                      +{extra}
                    </span>
                  )}
                </div>
                <span className="text-sm text-muted-foreground">
                  {members.length} {members.length === 1 ? 'membro' : 'membros'}
                </span>
              </div>
            </section>

            {/* código */}
            <div className="flex items-center justify-between rounded-2xl border bg-card px-4 py-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Código do grupo
                </p>
                <p className="font-mono text-lg font-bold tracking-wider text-primary">{group.code}</p>
              </div>
              <button
                type="button"
                onClick={copyCode}
                className="inline-flex h-10 items-center gap-2 rounded-xl border bg-secondary px-4 text-sm font-semibold text-primary"
              >
                <Copy className="size-4" />
                {copied ? 'Copiado!' : 'Copiar'}
              </button>
            </div>

            {/* ranking */}
            <section className="flex flex-col gap-3">
              <div>
                <h2 className="text-xl font-bold">Ranking do grupo</h2>
                <p className="text-sm text-muted-foreground">Total de registros</p>
              </div>

              <div className="rounded-2xl border bg-card p-2">
                <div className="grid grid-cols-[2.5rem_1fr_auto] px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  <span>Pos.</span>
                  <span>Membro</span>
                  <span>Logs</span>
                </div>

                {members.map((m, i) => {
                  const me = m.user_id === userId
                  return (
                    <div
                      key={m.user_id}
                      className={`grid grid-cols-[2.5rem_1fr_auto] items-center rounded-xl px-3 py-2.5 ${
                        me ? 'bg-accent' : ''
                      }`}
                    >
                      <span className="text-sm text-muted-foreground">{positions[i]}º</span>
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar path={m.avatar_url} name={m.display_name} size={44} />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">{m.display_name}</p>
                          <p className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Flame
                              className={`size-3.5 ${m.streak > 0 ? 'text-primary' : ''}`}
                            />
                            {m.streak > 0
                              ? `${m.streak} ${m.streak === 1 ? 'dia seguido' : 'dias seguidos'}`
                              : 'Sem sequência'}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-xl font-bold ${positions[i] === 1 && m.logs_count > 0 ? 'text-primary' : ''}`}
                      >
                        {m.logs_count}
                      </span>
                    </div>
                  )
                })}
              </div>
            </section>

            {/* o grupo em foco */}
            <section className="flex flex-col gap-4">
              <div>
                <h2 className="text-xl font-bold">O grupo em foco</h2>
                <p className="text-sm text-muted-foreground">
                  O último registro de cada membro, sem repetição.
                </p>
              </div>

              {items.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Ninguém deixou um registro neste grupo ainda.
                </p>
              ) : (
                items.map((item) => (
                  <FeedCard
                    key={item.id}
                    item={item}
                    frontUrl={urls[item.front_photo_key]}
                    backUrl={urls[item.back_photo_key]}
                    userId={userId}
                    onDelete={deletePost}
                  />
                ))
              )}

              {items.length > 0 && (
                <p className="text-sm text-muted-foreground">
                  {withoutLog.length === 0
                    ? 'Todo mundo por aqui já deixou seu último log.'
                    : `Ainda sem registro: ${withoutLog.map((m) => m.display_name).join(', ')}.`}
                </p>
              )}
            </section>

            {editing && (
              <EditGroupSheet
                group={group}
                onClose={() => setEditing(false)}
                onSaved={load}
              />
            )}
          </>
        )
      )}
    </div>
  )
}