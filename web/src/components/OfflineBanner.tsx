import { useEffect, useState } from 'react'
import { WifiOff } from 'lucide-react'

export default function OfflineBanner() {
  const [online, setOnline] = useState(() => navigator.onLine)

  useEffect(() => {
    const up = () => setOnline(true)
    const down = () => setOnline(false)
    window.addEventListener('online', up)
    window.addEventListener('offline', down)
    return () => {
      window.removeEventListener('online', up)
      window.removeEventListener('offline', down)
    }
  }, [])

  if (online) return null

  return (
    <div
      role="status"
      className="fixed inset-x-0 top-0 z-[70] flex items-center justify-center gap-2 bg-foreground px-4 pb-1.5 pt-[calc(0.375rem+env(safe-area-inset-top,0px))] text-xs font-medium text-background"
    >
      <WifiOff className="size-3.5" />
      Sem conexão. Alguns recursos podem não funcionar.
    </div>
  )
}