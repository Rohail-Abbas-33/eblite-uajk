import { Home, CalendarDays, Images, Users } from 'lucide-react';

export type Tab = 'home' | 'events' | 'gallery' | 'society';

const TABS: { id: Tab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'events', label: 'Events', icon: CalendarDays },
  { id: 'gallery', label: 'Gallery', icon: Images },
  { id: 'society', label: 'Society', icon: Users },
];

export function BottomNav({ active, onChange }: { active: Tab; onChange: (t: Tab) => void }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-4">
      <div className="glass-dark flex w-full max-w-md items-center justify-between rounded-3xl bg-navy-900/90 px-2 py-2 shadow-2xl shadow-navy-950/50">
        {TABS.map(({ id, label, icon: Icon }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              onClick={() => onChange(id)}
              className={`flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-2 transition active:scale-[0.98] ${
                isActive ? 'bg-royal-700/80 text-white' : 'text-slate-400'
              }`}
            >
              <Icon size={19} strokeWidth={isActive ? 2.4 : 2} />
              <span className="text-[10px] font-semibold">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
