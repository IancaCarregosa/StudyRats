import { Bell } from 'lucide-react'

export default function NotificationBell({
  unread,
  onClick,
}: {
  unread: number
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={unread > 0 ? `Notificações (${unread} novas)` : 'Notificações'}
      className="relative flex size-11 shrink-0 items-center justify-center rounded-full border bg-card"
    >
      <Bell className="size-5" />
      {unread > 0 && (
        <span className="absolute right-2.5 top-2.5 size-2.5 rounded-full bg-brand ring-2 ring-card" />
      )}
    </button>
  )
}