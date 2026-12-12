import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from '@/lib/auth';
import { Splash } from '@/components/Splash';
import { WelcomeGateway } from '@/components/WelcomeGateway';
import { EntryScreen } from '@/components/EntryScreen';
import { CnicGate } from '@/components/CnicGate';
import { HeaderCard, useDarkMode } from '@/components/HeaderCard';
import { BottomNav } from '@/components/BottomNav';
import type { Tab } from '@/components/BottomNav';
import { HomeTab } from '@/components/HomeTab';
import { EventsTab } from '@/components/EventsTab';
import { GalleryTab } from '@/components/GalleryTab';
import { SocietyTab } from '@/components/SocietyTab';
import { NotificationsDrawer, SpotlightBanner } from '@/components/Notifications';
import { ProfileDrawer } from '@/components/ProfileDrawer';
import { useNotifications, requestNotificationPermission, showNativeAlert, type NotificationRow } from '@/lib/notifications';
import { ROLE_LABELS } from '@/lib/types';

function isStandaloneMode() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function Shell() {
  const { loading, profile, refreshProfile, signOut } = useAuth();
  const { dark, toggle } = useDarkMode();
  const [tab, setTab] = useState<Tab>('home');
  const [cnicVerified, setCnicVerified] = useState(false);
  const [showGateway, setShowGateway] = useState(() => !isStandaloneMode());
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [spotlight, setSpotlight] = useState<NotificationRow | null>(null);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const { notifications, unread, markAllRead } = useNotifications(profile);

  // Show spotlight + native alert for the newest live-event notification
  useEffect(() => {
    const latest = notifications.find((n) => n.kind === 'event_live');
    if (latest && !dismissed.has(latest.id)) {
      if (spotlight?.id !== latest.id) setSpotlight(latest);
      showNativeAlert(latest.title, latest.body ?? 'Tap to open EBLITE.');
    }
  }, [notifications, dismissed, spotlight]);

  useEffect(() => {
    requestNotificationPermission();
  }, []);

  if (loading) return null;

  if (!profile) {
    if (showGateway) {
      return <WelcomeGateway onContinueToWeb={() => setShowGateway(false)} />;
    }
    return <EntryScreen onSignedIn={() => setCnicVerified(false)} />;
  }

  const needsCnicGate =
    !cnicVerified &&
    (profile.role === 'president' || profile.role === 'vice_president' || profile.role === 'supervisor');

  if (needsCnicGate) {
    return <CnicGate roleName={ROLE_LABELS[profile.role]} onSuccess={() => setCnicVerified(true)} />;
  }

  return (
    <div className={dark ? 'dark' : ''}>
      <div className="min-h-screen bg-slate-100 pb-28">
        <div className="relative">
          <HeaderCard
            profile={profile}
            dark={dark}
            onToggleDark={toggle}
            onSignOut={signOut}
            unread={unread}
            onBell={() => {
              setNotifOpen(true);
            }}
            onProfile={() => setProfileOpen(true)}
          />
        </div>
        {spotlight && (
          <SpotlightBanner
            title={spotlight.title}
            body={spotlight.body ?? ''}
            onDismiss={() => {
              setDismissed((prev) => new Set(prev).add(spotlight.id));
              setSpotlight(null);
            }}
          />
        )}
        <main className="-mt-9">
          {tab === 'home' && <HomeTab profile={profile} />}
          {tab === 'events' && <EventsTab profile={profile} />}
          {tab === 'gallery' && <GalleryTab profile={profile} />}
          {tab === 'society' && <SocietyTab profile={profile} />}
        </main>
        <BottomNav active={tab} onChange={setTab} />

        <NotificationsDrawer
          open={notifOpen}
          onClose={() => {
            setNotifOpen(false);
            markAllRead();
          }}
          notifications={notifications}
          onMarkRead={markAllRead}
        />
        <ProfileDrawer
          open={profileOpen}
          onClose={() => setProfileOpen(false)}
          profile={profile}
          onSaved={refreshProfile}
        />
      </div>
    </div>
  );
}

export default function App() {
  const [splashDone, setSplashDone] = useState(false);

  return (
    <AuthProvider>
      {!splashDone && <Splash onDone={() => setSplashDone(true)} />}
      <Shell />
    </AuthProvider>
  );
}