import { useEffect, useMemo, useRef, useState } from 'react'
import { ImagePlus } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { bannerBlob } from '@/lib/image'
import Sheet from '@/components/Sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const MAX_FILE_MB = 15

export default function CreateGroupSheet({
  onClose,
  onCreated,
}: {
  onClose: () => void
  onCreated: () => void
}) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [topics, setTopics] = useState('')
  const [password, setPassword] = useState('')
  const [banner, setBanner] = useState<Blob | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<{ code: string; bannerFailed: boolean } | null>(null)
  const [copied, setCopied] = useState(false)

  const bannerUrl = useMemo(() => (banner ? URL.createObjectURL(banner) : null), [banner])
  useEffect(() => () => { if (bannerUrl) URL.revokeObjectURL(bannerUrl) }, [bannerUrl])

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError(null)
    if (!file.type.startsWith('image/')) return setError('Escolha um arquivo de imagem.')
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      return setError(`Imagem muito grande (máximo ${MAX_FILE_MB} MB).`)
    }
    try {
      setBanner(await bannerBlob(file))
    } catch {
      setError('Não foi possível ler essa imagem.')
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)

    const topicList = topics
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)

    const { data, error } = await supabase.rpc('create_group', {
      p_name: name,
      p_password: password || null,
      p_topics: topicList.length > 0 ? topicList : null,
      p_description: description.trim() || null,
    })

    if (error || !data || data.length === 0) {
      setBusy(false)
      return setError(error?.message ?? 'Não foi possível criar o grupo.')
    }

    const created = data[0] as { group_id: string; group_code: string }
    let bannerFailed = false

    // o banner é opcional: se falhar, o grupo já existe e dá para tentar de novo depois
    if (banner) {
      const key = `${created.group_id}/${Date.now()}.jpg`
      const up = await supabase.storage
        .from('group-banners')
        .upload(key, banner, { contentType: 'image/jpeg' })
      if (up.error) {
        bannerFailed = true
      } else {
        const { error: updError } = await supabase
          .from('groups')
          .update({ banner_path: key })
          .eq('id', created.group_id)
        if (updError) bannerFailed = true
      }
    }

    setBusy(false)
    setResult({ code: created.group_code, bannerFailed })
    onCreated()
  }

  async function copyCode() {
    if (!result) return
    try {
      await navigator.clipboard.writeText(result.code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // sem permissão: o código continua visível na tela
    }
  }

  // ---------- grupo criado ----------
  if (result) {
    return (
      <Sheet open onClose={onClose} title="Grupo criado">
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="text-sm text-muted-foreground">
            Passe este código para os seus amigos entrarem:
          </p>
          <p className="font-mono text-4xl font-bold tracking-widest text-primary">{result.code}</p>
          {result.bannerFailed && (
            <p className="text-sm text-muted-foreground">
              O grupo foi criado, mas a imagem não foi enviada.
            </p>
          )}
          <div className="flex gap-2">
            <Button variant="outline" onClick={copyCode}>
              {copied ? 'Copiado!' : 'Copiar código'}
            </Button>
            <Button onClick={onClose}>Concluir</Button>
          </div>
        </div>
      </Sheet>
    )
  }

  // ---------- formulário ----------
  return (
    <Sheet open onClose={onClose} title="Criar grupo">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="group-name">Nome do grupo</Label>
          <Input
            id="group-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={2}
            maxLength={40}
            placeholder="Ex.: Rumo à aprovação"
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="group-description">Descrição (opcional)</Label>
          <Input
            id="group-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={80}
            placeholder="Ex.: Um grupo pequeno. Grandes objetivos."
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="group-topics">Temas (opcional)</Label>
          <Input
            id="group-topics"
            value={topics}
            onChange={(e) => setTopics(e.target.value)}
            placeholder="Ex.: ENEM, Vestibular"
          />
          <p className="text-xs text-muted-foreground">Até 3 temas, separados por vírgula.</p>
        </div>

        <div className="flex flex-col gap-2">
          <Label>Imagem de capa (opcional)</Label>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFile}
          />
          {bannerUrl ? (
            <img
              src={bannerUrl}
              alt="Pré-visualização da capa"
              className="aspect-[3/1] w-full rounded-xl object-cover"
            />
          ) : null}
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInput.current?.click()}
            >
              <ImagePlus className="size-4" />
              {banner ? 'Trocar imagem' : 'Escolher imagem'}
            </Button>
            {banner && (
              <Button type="button" variant="ghost" size="sm" onClick={() => setBanner(null)}>
                Remover
              </Button>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="group-password">Senha (opcional)</Label>
          <Input
            id="group-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Deixe vazio para grupo aberto"
          />
        </div>

        {error && <p className="text-sm text-red-500">{error}</p>}

        <Button type="submit" disabled={busy}>
          {busy ? 'Criando...' : 'Criar grupo'}
        </Button>
      </form>
    </Sheet>
  )
}