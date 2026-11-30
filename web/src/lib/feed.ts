import { supabase } from '@/lib/supabase'
import type { FeedItem } from '@/components/FeedCard'
import type { CommentItem } from '@/components/Comments'

// Colunas de um registro no feed (a mesma consulta serve para a home e para o grupo)
export const FEED_COLUMNS =
  'id, user_id, title, tag, duration_minutes, front_photo_key, back_photo_key, created_at, profiles(display_name, avatar_url), comments(count)'

// Completa os registros com o último comentário de cada um (muda a lista no lugar)
// e devolve os links temporários (1 h) das fotos, que ficam em bucket privado.
export async function enrichFeed(page: FeedItem[]): Promise<Record<string, string>> {
  if (page.length === 0) return {}

  const { data: cs } = await supabase
    .from('comments')
    .select('id, study_log_id, body, created_at, user_id, profiles(display_name, avatar_url)')
    .in('study_log_id', page.map((i) => i.id))
    .order('created_at', { ascending: false })
    .limit(200)

  const lastBy: Record<string, CommentItem> = {}
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ;(cs ?? []).forEach((c: any) => {
    if (!lastBy[c.study_log_id]) lastBy[c.study_log_id] = c as CommentItem
  })
  page.forEach((i) => {
    i.last_comment = lastBy[i.id] ?? null
  })

  const keys = page.flatMap((i) => [i.front_photo_key, i.back_photo_key])
  const { data: signed } = await supabase.storage.from('study-photos').createSignedUrls(keys, 3600)

  const urls: Record<string, string> = {}
  signed?.forEach((s) => {
    if (s.path && s.signedUrl) urls[s.path] = s.signedUrl
  })
  return urls
}