import { useEffect, useState } from 'react'

// Evento que o Chrome/Edge/Android dispara quando o app pode ser instalado
type InstallEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

// O evento pode chegar antes da aba Perfil abrir, então ele é guardado aqui
// (este arquivo é importado no main.tsx para começar a escutar logo no início).
let deferred: InstallEvent | null = null
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e as InstallEvent
    notify()
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    notify()
  })
}

// true quando o app já está aberto "como app" (instalado)
export function isStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function isIos() {
  return (
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    // iPad novo se identifica como Mac
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
}

export function useInstall() {
  const [, rerender] = useState(0)

  useEffect(() => {
    const l = () => rerender((n) => n + 1)
    listeners.add(l)
    return () => {
      listeners.delete(l)
    }
  }, [])

  const standalone = isStandalone()
  const ios = isIos()

  return {
    ios,
    // o navegador oferece o botão de instalar (Android, Chrome, Edge)
    canPrompt: deferred !== null && !standalone,
    // dá para mostrar o item "Instalar o app" (inclui o iPhone, que só tem o passo a passo)
    canInstall: !standalone && (deferred !== null || ios),
    async promptInstall() {
      if (!deferred) return
      await deferred.prompt()
      await deferred.userChoice
      deferred = null
      notify()
    },
  }
}