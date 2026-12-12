import { useEffect, useState } from 'react';
import { Upload, Download, ImageOff } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Profile, GalleryPhoto } from '@/lib/types';
import { ErrorBanner } from './ui';

export function GalleryTab({ profile }: { profile: Profile }) {
  const [photos, setPhotos] = useState<(GalleryPhoto & { url: string | null })[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isLeader = profile.role === 'president' || profile.role === 'vice_president';

  useEffect(() => {
    load();
  }, []);

  async function load() {
    const { data, error } = await supabase
      .from('gallery_photos')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      setError(error.message);
      return;
    }
    const withUrls = await Promise.all(
      (data ?? []).map(async (p) => {
        const { data: urlData } = await supabase.storage.from('media').createSignedUrl(p.storage_path, 3600);
        return { ...p, url: urlData?.signedUrl ?? null };
      })
    );
    setPhotos(withUrls);
  }

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    const path = `gallery/${profile.id}/${Date.now()}-${file.name}`;
    const { error: upError } = await supabase.storage.from('media').upload(path, file);
    if (upError) {
      setBusy(false);
      setError(upError.message);
      return;
    }
    const { error: dbError } = await supabase
      .from('gallery_photos')
      .insert({ storage_path: path, caption: file.name.replace(/\.[^.]+$/, '') });
    setBusy(false);
    if (dbError) {
      setError(dbError.message);
      return;
    }
    load();
  }

  function download(photo: GalleryPhoto & { url: string | null }) {
    if (!photo.url) return;
    const a = document.createElement('a');
    a.href = photo.url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.click();
  }

  return (
    <div className="space-y-3 px-4 pb-4">
      <ErrorBanner message={error} />

      {isLeader && (
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-royal-700/30 bg-royal-700/5 py-5 text-[13px] font-bold text-royal-700 transition active:scale-[0.98]">
          <Upload size={16} /> {busy ? 'Uploading…' : 'Upload Event Photo'}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            disabled={busy}
            onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
          />
        </label>
      )}

      {photos.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl bg-white py-14 text-center shadow-sm">
          <ImageOff size={30} className="text-slate-300" />
          <p className="mt-3 text-[13px] font-semibold text-slate-500">No memories yet</p>
          <p className="mt-1 text-[11px] text-slate-400">Photos from society events will appear here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {photos.map((p) => (
            <div key={p.id} className="group overflow-hidden rounded-2xl bg-white shadow-sm">
              {p.url ? (
                <img src={p.url} alt={p.caption ?? 'Event photo'} className="h-36 w-full object-cover" />
              ) : (
                <div className="h-36 w-full animate-pulse bg-slate-100" />
              )}
              <div className="flex items-center justify-between gap-2 p-2.5">
                <p className="truncate text-[11px] font-semibold text-slate-600">{p.caption ?? 'Event photo'}</p>
                <button
                  onClick={() => download(p)}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-royal-700/10 text-royal-700 transition active:scale-[0.98]"
                >
                  <Download size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
