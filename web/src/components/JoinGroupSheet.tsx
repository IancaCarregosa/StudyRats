import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import Sheet from '@/components/Sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function JoinGroupSheet({
  onClose,
  onJoined,
}: {
  onClose: () => void
  onJoined: () => void
}) {
  const [code, setCode] = useState('')
  const [preview, setPreview] = useState<{ name: string; requires_password: boolean } | null>(null)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    const { data, error } = await supabase.rpc('get_group_preview', { p_code: code })
    setBusy(false)
    if (error) return setError(error.message)
    if (!data || data.length === 0) return setError('Grupo não encontrado.')
    setPreview(data[0])
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    const { error } = await supabase.rpc('join_group', {
      p_code: code,
      p_password: password || null,
    })
    setBusy(false)
    if (error) return setError(error.message)
    onJoined()
    onClose()
  }

  return (
    <Sheet open onClose={onClose} title="Entrar por código">
      {!preview ? (
        <form onSubmit={handleSearch} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="join-code">Código do grupo</Label>
            <Input
              id="join-code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="ABC123"
              maxLength={6}
              required
              autoFocus
              className="font-mono tracking-widest"
            />
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
          <Button type="submit" disabled={busy}>
            {busy ? 'Buscando...' : 'Buscar grupo'}
          </Button>
        </form>
      ) : (
        <form onSubmit={handleJoin} className="flex flex-col gap-4">
          <p className="text-sm">
            Grupo encontrado: <strong>{preview.name}</strong>
          </p>

          {preview.requires_password && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="join-password">Senha do grupo</Label>
              <Input
                id="join-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoFocus
              />
            </div>
          )}

          {error && <p className="text-sm text-red-500">{error}</p>}

          <div className="flex gap-2">
            <Button type="submit" disabled={busy}>
              {busy ? 'Entrando...' : 'Entrar no grupo'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setPreview(null)
                setPassword('')
                setError(null)
              }}
            >
              Voltar
            </Button>
          </div>
        </form>
      )}
    </Sheet>
  )
}