import { useEffect, useMemo, useState } from 'react';
import {
  Upload,
  Download,
  ImageOff,
  Heart,
  X,
  ChevronLeft,
  ChevronRight,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Profile, GalleryPhoto } from '@/lib/types';
import { ErrorBanner } from './ui';

type PhotoItem = GalleryPhoto & { url: string | null };

export function GalleryTab({ profile }: { profile: Profile }) {
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [customCaption, setCustomCaption] = useState('');
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'liked' | string>('all');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const [likedIds, setLikedIds] = useState<Record<string, boolean>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      return JSON.parse(localStorage.getItem(`eblite_gallery_likes_${profile.id}`) || '{}');
    } catch {
      return {};
    }
  });

  const [likeCounts, setLikeCounts] = useState<Record<string, number>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      return JSON.parse(localStorage.getItem('eblite_gallery_counts') || '{}');
    } catch {
      return {};
    }
  });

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

  async function uploadFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setBusy(true);
    setError(null);

    for (const file of Array.from(files)) {
      const path = `gallery/${profile.id}/${Date.now()}-${file.name}`;
      const { error: upError } = await supabase.storage.from('media').upload(path, file);
      if (upError) {
        setError(upError.message);
        continue;
      }
      const cleanName = customCaption.trim() || file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
      const { error: dbError } = await supabase
        .from('gallery_photos')
        .insert({ storage_path: path, caption: cleanName });
      if (dbError) {
        setError(dbError.message);
      }
    }

    setCustomCaption('');
    setBusy(false);
    load();
  }

  async function deletePhoto(photo: PhotoItem) {
    setError(null);
    await supabase.storage.from('media').remove([photo.storage_path]);
    const { error: dbError } = await supabase.from('gallery_photos').delete().eq('id', photo.id);
    if (dbError) {
      setError(dbError.message);
      return;
    }
    setPhotos((prev) => prev.filter((item) => item.id !== photo.id));
    setLightboxIndex(null);
  }

  function toggleLike(photoId: string) {
    const wasLiked = !!likedIds[photoId];
    const nextLiked = { ...likedIds, [photoId]: !wasLiked };
    const baseCount = likeCounts[photoId] ?? 7;
    const nextCounts = { ...likeCounts, [photoId]: Math.max(0, baseCount + (wasLiked ? -1 : 1)) };

    setLikedIds(nextLiked);
    setLikeCounts(nextCounts);
    localStorage.setItem(`eblite_gallery_likes_${profile.id}`, JSON.stringify(nextLiked));
    localStorage.setItem('eblite_gallery_counts', JSON.stringify(nextCounts));
  }

  function download(photo: PhotoItem) {
    if (!photo.url) return;
    const a = document.createElement('a');
    a.href = photo.url;
    a.download = `${(photo.caption ?? 'eblite-memory').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.jpg`;
    a.target = '_blank';
    a.rel = 'noopener';
    a.click();
  }

  // Group album tags from captions (first word/tag or month)
  const albumTags = useMemo(() => {
    const tags = new Set<string>();
    photos.forEach((p) => {
      if (p.created_at) {
        const label = new Date(p.created_at).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
        tags.add(label);
      }
    });
    return Array.from(tags);
  }, [photos]);

  const filteredPhotos = useMemo(() => {
    return photos.filter((p) => {
      const q = search.trim().toLowerCase();
      const matchesSearch = !q || (p.caption ?? '').toLowerCase().includes(q);
      if (!matchesSearch) return false;

      if (activeFilter === 'all') return true;
      if (activeFilter === 'liked') return !!likedIds[p.id];

      const photoMonth = p.created_at
        ? new Date(p.created_at).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
        : '';
      return photoMonth === activeFilter;
    });
  }, [photos, search, activeFilter, likedIds]);

  const activeLightboxPhoto =
    lightboxIndex !== null && filteredPhotos[lightboxIndex] ? filteredPhotos[lightboxIndex] : null;

  return (
    <div className="space-y-3.5 px-4 pb-4">
      <ErrorBanner message={error} />

      {/* Leader Upload Card with Optional Custom Title & Multi-Select */}
      {isLeader && (
        <div className="space-y-2.5 rounded-2xl bg-white p-3.5 shadow-sm">
          <input
            type="text"
            value={customCaption}
            onChange={(e) => setCustomCaption(e.target.value)}
            placeholder="Optional album/memory title (e.g. Sports Gala Day 1)..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-[12px] font-medium text-navy-900 outline-none transition focus:border-royal-700 focus:bg-white"
          />
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-royal-700/30 bg-royal-700/5 py-4 text-[13px] font-bold text-royal-700 transition hover:bg-royal-700/10 active:scale-[0.98]">
            <Upload size={16} /> {busy ? 'Uploading Memories…' : 'Upload Event Photos (Single or Multiple)'}
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              disabled={busy}
              onChange={(e) => uploadFiles(e.target.files)}
            />
          </label>
        </div>
      )}

      {/* Instagram-style Memory Highlights Strip */}
      {photos.length > 0 && (
        <div className="no-scrollbar flex gap-3 overflow-x-auto rounded-2xl bg-white p-3 shadow-sm">
          <button
            type="button"
            onClick={() => setActiveFilter('all')}
            className="flex shrink-0 flex-col items-center gap-1.5"
          >
            <span
              className={`flex h-14 w-14 items-center justify-center rounded-full p-0.5 ${
                activeFilter === 'all'
                  ? 'bg-gradient-to-tr from-gold-400 via-royal-600 to-electric-400'
                  : 'bg-slate-200'
              }`}
            >
              <span className="flex h-full w-full items-center justify-center rounded-full bg-navy-900 text-white">
                <Sparkles size={18} className="text-gold-400" />
              </span>
            </span>
            <span className="text-[10px] font-bold text-navy-900">All ({photos.length})</span>
          </button>

          {photos.slice(0, 6).map((p, idx) => (
            <button
              key={`story-${p.id}`}
              type="button"
              onClick={() => {
                setActiveFilter('all');
                setSearch('');
                setLightboxIndex(idx);
              }}
              className="flex shrink-0 flex-col items-center gap-1.5"
            >
              <span className="h-14 w-14 rounded-full bg-gradient-to-tr from-gold-400 via-royal-600 to-electric-400 p-0.5">
                {p.url ? (
                  <img
                    src={p.url}
                    alt={p.caption ?? 'Highlight'}
                    className="h-full w-full rounded-full border-2 border-white object-cover"
                  />
                ) : (
                  <span className="block h-full w-full rounded-full bg-slate-200" />
                )}
              </span>
              <span className="max-w-[60px] truncate text-[10px] font-semibold text-slate-600">
                {p.caption ?? 'Memory'}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Search & Album Filter Pills */}
      {photos.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 rounded-2xl bg-white px-3.5 py-2.5 shadow-sm">
            <Search size={14} className="text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search event memories..."
              className="w-full bg-transparent text-[12px] font-medium text-navy-900 outline-none placeholder:text-slate-400"
            />
          </div>

          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setActiveFilter('all')}
              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                activeFilter === 'all' ? 'bg-navy-900 text-white' : 'bg-white text-slate-600'
              }`}
            >
              All Memories
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter('liked')}
              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                activeFilter === 'liked' ? 'bg-rose-500 text-white' : 'bg-white text-slate-600'
              }`}
            >
              ❤️ Liked
            </button>
            {albumTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setActiveFilter(tag)}
                className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  activeFilter === tag ? 'bg-royal-700 text-white' : 'bg-white text-slate-600'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Photo Grid */}
      {filteredPhotos.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl bg-white py-14 text-center shadow-sm">
          <ImageOff size={30} className="text-slate-300" />
          <p className="mt-3 text-[13px] font-semibold text-slate-500">
            {photos.length === 0 ? 'No memories yet' : 'No matching memories found'}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            {photos.length === 0
              ? 'Photos from society events will appear here.'
              : 'Try clearing your search or switching album filters.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {filteredPhotos.map((p, index) => {
            const isLiked = !!likedIds[p.id];
            const count = likeCounts[p.id] ?? 7;

            return (
              <div key={p.id} className="group overflow-hidden rounded-2xl bg-white shadow-sm">
                <div
                  onClick={() => setLightboxIndex(index)}
                  onDoubleClick={() => toggleLike(p.id)}
                  className="relative cursor-pointer overflow-hidden"
                >
                  {p.url ? (
                    <img
                      src={p.url}
                      alt={p.caption ?? 'Event photo'}
                      className="h-40 w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="h-40 w-full animate-pulse bg-slate-1