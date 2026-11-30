import { useRegisterSW } from 'virtual:pwa-register/react'
import { Button } from '@/components/ui/button'

// Aviso "Nova versão disponível". O service worker novo fica esperando até
// o usuário tocar em Atualizar, para não trocar o app no meio de um registro.
export default function PwaUpdatePrompt() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return
      const check = () => {
        registration.update().catch(() => {})
      }
      // procura versão nova a cada hora e sempre que o app volta para a tela
      setInterval(check, 60 * 60 * 1000)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check()
      })
    },
  })

  if (!needRefresh) return null

  return (
    <div
      role="alert"
      className="fixed left-1/2 z-[60] flex w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 items-center gap-3 rounded-2xl border bg-card p-3 shadow-lg"
      style={{ top: 'calc(0.75rem + env(safe-area-inset-top, 0px))' }}
    >
      <p className="flex-1 text-sm font-medium">Nova versão do Study Rats disponível.</p>
      <Button size="sm" onClick={() => updateServiceWorker(true)}>
        Atualizar
      </Button>
    </div>
  )
}