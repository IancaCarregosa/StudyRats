import { useEffect, useState } from 'react'

// Transforma um Blob (foto recém-tirada) em um endereço que o <img> entende.
// O endereço é criado dentro do efeito para funcionar também no modo de
// desenvolvimento do React, que monta os componentes duas vezes.
export function useObjectUrl(blob: Blob | null) {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!blob) {
      setUrl(null)
      return
    }
    const u = URL.createObjectURL(blob)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [blob])

  return url
}