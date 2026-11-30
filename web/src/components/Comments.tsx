import { useCallback, useEffect, useState } from 'react'
import type { Dispatch, FormEvent, SetStateAction } from 'react'
import { supabase } from '@/lib/supabase'
import { timeAgo } from '@/lib/time'
import Avatar from '@/components/Avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export type CommentItem = {
  id: string
  body: string
  created_at: string
  user_id: string
  profiles: { display_name: string; avatar_url: string | null } | null
}

type Props = {
  logId: string
  userId: string
  count: number
  last: CommentItem | null
  open: boolean
  onOpenChange: Dispatch<SetStateAction<boolean>>
  onCountChange: Dispatch<SetStateAction<number>>
}

export default function Comments({
  logId,
  userId,
  count,
  last,
  open,
  onOpenChange,
  onCountChange,
}: Props) {
  // null = a lista completa ainda não foi carregada
  const [comments, setComments] = useState<CommentItem[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const { data, error } = await supabase
      .from('comments')
      .select('id, body, created_at, user_id, profiles(display_name, avatar_url)')
      .eq('study_log_id', logId)
      .order('created_at', { ascending: true })
    setLoading(false)
    if (error) return setError(error.message)
    const list = (data ?? []) as unknown as CommentItem[]
    setComments(list)
    onCountChange(list.length)
  }, [logId, onCountChange])

  useEffect(() => {
    if (open) load()
  }, [open, load])

  async function send(e: FormEvent) {
    e.preventDefault()
    if (sending || !body.trim()) return
    setError(null)
    setSending(true)
    const { error } = await supabase
      .from('comments')
      .insert({ study_log_id: logId, user_id: userId, body: body.trim() })
    setSending(false)
    if (error) return setError(error.message)
    setBody('')
    load()
  }

  async function remove(id: string) {
    setError(null)
    const { error } = await supabase.from('comments').delete().eq('id', id)
    if (error) return setError(error.message)
    load()
  }

  // Depois de carregar, a prévia vem da lista (reflete envios e exclusões)
  const preview = comments ? (comments[comments.length - 1] ?? null) : last

  if (!open) {
    if (!preview) return null
    return (
      <button type="button" className="flex flex-col gap-1 text-left" onClick={() => onOpenChange(true)}>
        <span className="line-clamp-2 break-words text-sm">
          <strong>{preview.profiles?.display_name ?? 'Usuário'}</strong> {preview.body}
        </span>
        {count > 1 && (
          <span className="text-xs text-muted-foreground">Ver todos os {count} comentários</span>
        )}
      </button>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {loading && !comments && <p className="text-sm text-muted-foreground">Carregando...</p>}

      {!loading && comments?.length === 0 && (
        <p className="text-sm text-muted-foreground">Nenhum comentário ainda.</p>
      )}

      {comments?.map((c) => (
        <div key={c.id} className="text-sm">
          <p className="flex items-center gap-2">
            <Avatar
              path={c.profiles?.avatar_url}
              name={c.profiles?.display_name ?? 'Usuário'}
              size={22}
            />
            <strong>{c.profiles?.display_name ?? 'Usuário'}</strong>{' '}
            <span className="text-xs text-muted-foreground">{timeAgo(c.created_at)}</span>
          </p>
          <p className="break-words">{c.body}</p>
          {c.user_id === userId && (
            <button
              type="button"
              className="text-xs text-muted-foreground underline"
              onClick={() => remove(c.id)}
            >
              Apagar
            </button>
          )}
        </div>
      ))}

      <form onSubmit={send} className="flex gap-2">
        <Input
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Escreva um comentário"
          maxLength={500}
        />
        <Button type="submit" size="sm" disabled={sending || !body.trim()}>
          Enviar
        </Button>
      </form>

      {error && <p className="text-sm text-red-500">{error}</p>}
    </div>
  )
}