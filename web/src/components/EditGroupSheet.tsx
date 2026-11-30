import { useEffect, useMemo, useRef, useState } from 'react'
import { ImagePlus } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { bannerBlob } from '@/lib/image'
import Sheet from '@/components/Sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const MAX_FILE_MB = 15

export type EditableGroup = {
  id: string
  name: string
  description: string | null
  topics: string[] | null
  banner_path: string | null
}

export default function EditGroupSheet({
  group,
  onClose,
  onSaved,
}: {
  group: EditableGroup
  onClose: () => void
  onSaved: () => void
}) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [name, setName] = useState(group.name)
  const [description, setDescription] = useState(group.description ?? '')
  const [topics, setTopics] = useState((group.topics ?? []).join(', '))
  const [newBanner, setNewBanner] = useState<Blob | null>(null)
  const [removeBanner, setRemoveBanner] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const newUrl = useMemo(() => (newBanner ? URL.createObjectURL(newBanner) : null), [newBanner])
  useEffect(() => () => { if (newUrl) URL.revokeObjectURL(newUrl) }, [newUrl])

  const currentUrl =
    !removeBanner && group.banner_path
      ? supabase.storage.from('group-banners').getPublicUrl(group.banner_path).data.publicUrl
      : null
  const preview = newUrl ?? currentUrl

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
      setNewBanner(await bannerBlob(file))
      setRemoveBanner(false)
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
      .map((t) => t.slice(0, 24))
      .slice(0, 3)

    let bannerPath: string | null = group.banner_path
    if (removeBanner) bannerPath = null

    if (newBanner) {
      const key = `${group.id}/${Date.now()}.jpg`
      const up = await supabase.storage
        .from('group-banners')
        .upload(key, newBanner, { contentType: 'image/jpeg' })
      if (up.error) {
        setBusy(false)
        return setError(`Falha ao enviar a imagem: ${up.error.message}`)
      }
      bannerPath = key
    }

    const { error } = await supabase
      .from('groups')
      .update({
        name: name.trim(),
        description: description.trim() || null,
        topics: topicList.length > 0 ? topicList : null,
        banner_path: bannerPath,
      })
      .eq('id', group.id)

    if (error) {
      setBusy(false)
      return setError(error.message)
    }

    // apaga a capa antiga se foi trocada ou removida (melhor esforço)
    if (group.banner_path && group.banner_path !== bannerPath) {
      await supabase.storage.from('group-banners').remove([group.banner_path])
    }

    setBusy(false)
    onSaved()
    onClose()
  }

  return (
    <Sheet open onClose={onClose} title="Editar grupo">
      <form onSubmit={handleSubmit} className="flex max-h-[70vh] flex-col gap-4 overflow-y-auto">
        <div className="flex flex-col gap-2">
          <Label htmlFor="edit-name">Nome do grupo</Label>
          <Input
            id="edit-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={2}
            maxLength={40}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="edit-description">Descrição</Label>
          <Input
            id="edit-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={80}
            placeholder="Ex.: Um grupo pequeno. Grandes objetivos."
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="edit-topics">Temas</Label>
          <Input
            id="edit-topics"
            value={topics}
            onChange={(e) => setTopics(e.target.value)}
            placeholder="Ex.: ENEM, Vestibular"
          />
          <p className="text-xs text-muted-foreground">Até 3 temas, separados por vírgula.</p>
        </div>

        <div className="flex flex-col gap-2">
          <Label>Imagem de capa</Label>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFile}
          />
          {preview && (
            <img
              src={preview}
              alt="Capa do grupo"
              className="aspect-[3/1] w-full rounded-xl object-cover"
            />
          )}
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => fileInput.current?.click()}>
              <ImagePlus className="size-4" />
              {preview ? 'Trocar imagem' : 'Escolher imagem'}
            </Button>
            {preview && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setNewBanner(null)
                  setRemoveBanner(true)
                }}
              >
                Remover
              </Button>
            )}
          </div>
        </div>

        {error && <p className="text-sm text-red-500">{error}</p>}

        <Button type="submit" disabled={busy}>
          {busy ? 'Salvando...' : 'Salvar alterações'}
        </Button>
      </form>
    </Sheet>
  )
}