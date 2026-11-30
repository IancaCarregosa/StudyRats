import { useEffect, useState } from 'react'
import { ChevronLeft } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'

type Group = {
  id: string
  name: string
  code: string
  banner_path: string | null
  topics: string[] | null
}

// Tela PROVISÓRIA: a tela completa do grupo (membros, sequência e últimos posts)
// será construída a partir do design. Por enquanto mostra o código e permite sair.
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
  const [members, setMembers] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    Promise.all([
      supabase
        .from('groups')
        .select('id, name, code, banner_path, topics')
        .eq('id', groupId)
        .single(),
      supabase
        .from('group_members')
        .select('user_id', { count: 'exact', head: true })
        .eq('group_id', groupId),
    ]).then(([g, m]) => {
      if (g.error) setError(g.error.message)
      else setGroup(g.data as Group)
      setMembers(m.count ?? 0)
      setLoading(false)
    })
  }, [groupId])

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
    if (!group || !window.confirm(`Sair do grupo "${group.name}"?`)) return
    const { error } = await supabase
      .from('group_members')
      .delete()
      .eq('group_id', group.id)
      .eq('user_id', userId)
    if (error) return setError(error.message)
    onBack()
  }

  return (
    <div className="flex flex-col gap-6 px-6 pt-6">
      <header className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Voltar"
          className="flex size-11 shrink-0 items-center justify-center rounded-full border bg-card"
        >
          <ChevronLeft className="size-5" />
        </button>
        <h1 className="truncate text-2xl font-bold">{group?.name ?? 'Grupo'}</h1>
      </header>

      {error && <p className="text-sm text-red-500">{error}</p>}

      {loading ? (
        <p className="text-sm text-muted-foreground">Carregando...</p>
      ) : (
        group && (
          <>
            <div className="relative h-32 w-full overflow-hidden rounded-2xl bg-gradient-to-br from-primary/30 to-brand/30">
              {group.banner_path && (
                <img
                  src={supabase.storage.from('group-banners').getPublicUrl(group.banner_path).data.publicUrl}
                  alt=""
                  className="h-full w-full object-cover"
                />
              )}
            </div>

            <div className="flex flex-col gap-4 rounded-2xl border bg-card p-4">
              <p className="text-sm text-muted-foreground">
                {members} {members === 1 ? 'membro' : 'membros'}
                {group.topics && group.topics.length > 0 ? ` · ${group.topics.join(' • ')}` : ''}
              </p>

              <div>
                <p className="text-xs text-muted-foreground">Código para convidar</p>
                <p className="font-mono text-3xl font-bold tracking-widest text-primary">
                  {group.code}
                </p>
              </div>

              <div className="flex gap-2">
                <Button variant="outline" onClick={copyCode}>
                  {copied ? 'Copiado!' : 'Copiar código'}
                </Button>
                <Button variant="ghost" onClick={leave}>
                  Sair do grupo
                </Button>
              </div>
            </div>

            <p className="text-sm text-muted-foreground">
              Em breve: membros com a sequência do dia e o último post de cada um.
            </p>
          </>
        )
      )}
    </div>
  )
}