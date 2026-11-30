import { useCallback, useEffect, useState } from 'react'
import { ChevronRight, Link2, Plus, Users } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import Avatar from '@/components/Avatar'
import NotificationBell from '@/components/NotificationBell'
import CreateGroupSheet from '@/components/CreateGroupSheet'
import JoinGroupSheet from '@/components/JoinGroupSheet'
import { Button } from '@/components/ui/button'

type GroupRow = {
  id: string
  name: string
  banner_path: string | null
  topics: string[] | null
}

type MemberRow = {
  group_id: string
  profiles: { display_name: string; avatar_url: string | null } | null
}

type SheetId = 'create' | 'join' | null

const MAX_AVATARS = 3

function bannerUrl(path: string) {
  return supabase.storage.from('group-banners').getPublicUrl(path).data.publicUrl
}

function GroupCard({
  group,
  members,
  onOpen,
}: {
  group: GroupRow
  members: MemberRow[]
  onOpen: () => void
}) {
  const shown = members.slice(0, MAX_AVATARS)
  const extra = members.length - shown.length
  const topics = (group.topics ?? []).join(' • ')

  return (
    <button
      type="button"
      onClick={onOpen}
      className="block w-full overflow-hidden rounded-2xl border bg-card text-left"
    >
      {/* capa */}
      <div className="relative h-32 w-full bg-gradient-to-br from-primary/30 to-brand/30">
        {group.banner_path && (
          <img
            src={bannerUrl(group.banner_path)}
            alt=""
            className="h-full w-full object-cover"
          />
        )}
        {topics && (
          <span className="absolute left-3 top-3 max-w-[80%] truncate rounded-full bg-card/90 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide">
            {topics}
          </span>
        )}
      </div>

      {/* corpo */}
      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-xl font-bold">{group.name}</h3>
            <p className="text-sm text-muted-foreground">
              {members.length} {members.length === 1 ? 'membro' : 'membros'}
            </p>
          </div>
          <ChevronRight className="mt-1 size-4 shrink-0 text-muted-foreground" />
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center -space-x-2">
            {shown.map((m, i) => (
              <span key={i} className="rounded-full ring-2 ring-card">
                <Avatar
                  path={m.profiles?.avatar_url}
                  name={m.profiles?.display_name ?? '?'}
                  size={36}
                />
              </span>
            ))}
            {extra > 0 && (
              <span className="flex size-9 items-center justify-center rounded-full bg-chip text-xs font-semibold text-chip-foreground ring-2 ring-card">
                +{extra}
              </span>
            )}
          </div>
          <span className="text-sm font-semibold text-primary">Ver grupo</span>
        </div>
      </div>
    </button>
  )
}

export default function GroupsPage({
  userId,
  focus,
  unread,
  onOpenNotifications,
  onOpenGroup,
}: {
  userId: string
  focus?: 'create' | 'join'
  unread: number
  onOpenNotifications: () => void
  onOpenGroup: (id: string) => void
}) {
  const [groups, setGroups] = useState<GroupRow[]>([])
  const [members, setMembers] = useState<Record<string, MemberRow[]>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [sheet, setSheet] = useState<SheetId>(focus ?? null)

  const load = useCallback(async () => {
    // 1) meus grupos
    const { data, error } = await supabase
      .from('group_members')
      .select('joined_at, group:groups(id, name, banner_path, topics)')
      .eq('user_id', userId)
      .order('joined_at', { ascending: false })

    if (error) {
      setError(error.message)
      setLoading(false)
      return
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const list = (data ?? []).map((r: any) => r.group).filter(Boolean) as GroupRow[]
    setGroups(list)

    // 2) membros de todos esses grupos (para contar e mostrar os avatares)
    if (list.length > 0) {
      const { data: ms, error: msError } = await supabase
        .from('group_members')
        .select('group_id, profiles(display_name, avatar_url)')
        .in('group_id', list.map((g) => g.id))
        .order('joined_at', { ascending: true })

      if (msError) {
        setError(msError.message)
      } else {
        const by: Record<string, MemberRow[]> = {}
        ;((ms ?? []) as unknown as MemberRow[]).forEach((m) => {
          ;(by[m.group_id] ??= []).push(m)
        })
        setMembers(by)
        setError(null)
      }
    } else {
      setMembers({})
      setError(null)
    }
    setLoading(false)
  }, [userId])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div className="flex flex-col gap-6 px-6 pt-6">
      {/* cabeçalho */}
      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Modo coletivo
          </p>
          <h1 className="text-3xl font-bold leading-tight">Seus grupos</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Um pouco de foco. Muita força em grupo.
          </p>
        </div>
        <NotificationBell unread={unread} onClick={onOpenNotifications} />
      </header>

      {error && <p className="text-sm text-red-500">{error}</p>}

      {/* grupos ativos */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Grupos ativos</h2>
          <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-secondary px-2 text-xs font-semibold text-primary dark:bg-brand/70 dark:text-brand-foreground">
            {groups.length}
          </span>
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground">Carregando...</p>
        ) : groups.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Você ainda não está em nenhum grupo. Crie o seu ou entre com um código.
          </p>
        ) : (
          groups.map((g) => (
            <GroupCard
              key={g.id}
              group={g}
              members={members[g.id] ?? []}
              onOpen={() => onOpenGroup(g.id)}
            />
          ))
        )}
      </section>

      {/* criar ou entrar */}
      <section className="flex flex-col gap-4 rounded-2xl border bg-card p-4">
        <div className="flex items-center gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand/20 text-brand">
            <Users className="size-6" />
          </span>
          <div>
            <p className="font-semibold">Juntos rende mais</p>
            <p className="text-sm text-muted-foreground">Crie sua turma ou entre com um código.</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Button className="h-11 rounded-xl" onClick={() => setSheet('create')}>
            <Plus className="size-4" />
            Criar grupo
          </Button>
          <Button variant="outline" className="h-11 rounded-xl" onClick={() => setSheet('join')}>
            <Link2 className="size-4" />
            Entrar por código
          </Button>
        </div>
      </section>

      {sheet === 'create' && (
        <CreateGroupSheet onClose={() => setSheet(null)} onCreated={load} />
      )}
      {sheet === 'join' && <JoinGroupSheet onClose={() => setSheet(null)} onJoined={load} />}
    </div>
  )
}