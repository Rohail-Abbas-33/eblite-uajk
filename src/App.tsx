import { useState } from 'react';
import { AuthProvider, useAuth } from '@/lib/auth';
import { Splash } from '@/components/Splash';
import { EntryScreen } from '@/components/EntryScreen';
import { CnicGate } from '@/components/CnicGate';
import { HeaderCard, useDarkMode } from '@/components/HeaderCard';
import { BottomNav } from '@/components/BottomNav';
import type { Tab } from '@/components/BottomNav';
import { HomeTab } from '@/components/HomeTab';
import { EventsTab } from '@/components/EventsTab';
import { GalleryTab } from '@/components/GalleryTab';
import { SocietyTab } from '@/components/SocietyTab';
import { ROLE_LABELS } from '@/lib/types';

function Shell() {
  const { loading, profile, signOut } = useAuth();
  const { dark, toggle } = useDarkMode();
  const [tab, setTab] = useState<Tab>('home');
  const [cnicVerified, setCnicVerified] = useState(false);

  if (loading) return null;

  if (!profile) return <EntryScreen onSignedIn={() => setCnicVerified(false)} />;

  const needsCnicGate =
    !cnicVerified &&
    (profile.role === 'president' || profile.role === 'vice_president' || profile.role === 'supervisor');

  if (needsCnicGate) {
    return <CnicGate roleName={ROLE_LABELS[profile.role]} onSuccess={() => setCnicVerified(true)} />;
  }

  return (
    <div className={dark ? 'dark' : ''}>
      <div className="min-h-screen bg-slate-100 pb-28 dark:bg-navy-950">
        <HeaderCard profile={profile} dark={dark} onToggleDark={toggle} onSignOut={signOut} />
        <main className="-mt-9">
          {tab === 'home' && <HomeTab profile={profile} />}
          {tab === 'events' && <EventsTab profile={profile} />}
          {tab === 'gallery' && <GalleryTab profile={profile} />}
          {tab === 'society' && <SocietyTab profile={profile} />}
        </main>
        <BottomNav active={tab} onChange={setTab} />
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
