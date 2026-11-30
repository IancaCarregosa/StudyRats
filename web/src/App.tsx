import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useSession } from '@/hooks/useSession'
import AuthPage from '@/pages/AuthPage'
import HomePage from '@/pages/HomePage'
import GroupsPage from '@/pages/GroupsPage'
import GroupPage from '@/pages/GroupPage'
import StudyPage from '@/pages/StudyPage'
import RankingPage from '@/pages/RankingPage'
import ProfilePage from '@/pages/ProfilePage'
import NotificationsPage from '@/pages/NotificationsPage'
import BottomNav, { type NavId } from '@/components/BottomNav'
import PwaUpdatePrompt from '@/components/PwaUpdatePrompt'
import OfflineBanner from '@/components/OfflineBanner'

type View = NavId | 'new' | 'notifications' | 'group'

function Shell({ userId }: { userId: string }) {
  const [view, setView] = useState<View>('home')
  const [groupsFocus, setGroupsFocus] = useState<'create' | 'join' | undefined>()
  const [unread, setUnread] = useState(0)
  const [openGroupId, setOpenGroupId] = useState<string | null>(null)

  // contador de notificações não lidas (sino da home)
  const refreshUnread = useCallback(async () => {
    const { count } = await supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .is('read_at', null)
    setUnread(count ?? 0)
  }, [userId])

  useEffect(() => {
    refreshUnread()
    const timer = setInterval(refreshUnread, 60_000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') refreshUnread()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [refreshUnread])

  // guarda o fuso horário do navegador: semana, mês e sequência dependem dele
  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (tz) {
      supabase.from('profiles').update({ timezone: tz }).eq('id', userId).then(() => {})
    }
  }, [userId])

  function goGroups(focus?: 'create' | 'join') {
    setGroupsFocus(focus)
    setView('groups')
  }

  const activeNav: NavId =
    view === 'new' || view === 'notifications' ? 'home' : view === 'group' ? 'groups' : view

  return (
    <div
      className={`mx-auto min-h-screen w-full max-w-md ${view === 'new' ? 'pb-32' : 'pb-36'}`}
    >
      {view === 'home' && (
        <HomePage
          userId={userId}
          unread={unread}
          onOpenNotifications={() => setView('notifications')}
          onStart={() => setView('new')}
          onGoGroups={goGroups}
        />
      )}

      {view === 'notifications' && (
        <NotificationsPage
          userId={userId}
          onBack={() => setView('home')}
          onChanged={refreshUnread}
        />
      )}

      {view === 'new' && (
        <StudyPage
          userId={userId}
          onClose={() => setView('home')}
          onPublished={() => setView('home')}
        />
      )}

      {view === 'groups' && (
        <GroupsPage
          userId={userId}
          focus={groupsFocus}
          unread={unread}
          onOpenNotifications={() => setView('notifications')}
          onOpenGroup={(id) => {
            setOpenGroupId(id)
            setView('group')
          }}
        />
      )}
      {view === 'group' && openGroupId && (
        <GroupPage
          groupId={openGroupId}
          userId={userId}
          onBack={() => setView('groups')}
        />
      )}
      {view === 'ranking' && <RankingPage userId={userId} />}
      {view === 'profile' && <ProfilePage userId={userId} />}

      {view !== 'new' && (
        <BottomNav
          active={activeNav}
          onChange={(id) => {
            setGroupsFocus(undefined)
            setView(id)
          }}
          onNew={() => setView('new')}
        />
      )}
    </div>
  )
}

export default function App() {
  const { session, loading } = useSession()

  return (
    <>
      <PwaUpdatePrompt />
      <OfflineBanner />

      {loading ? (
        <div className="flex min-h-screen items-center justify-center">Carregando...</div>
      ) : session ? (
        <Shell userId={session.user.id} />
      ) : (
        <AuthPage />
      )}
    </>
  )
}