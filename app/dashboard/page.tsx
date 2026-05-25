'use client';
import { useEffect, useState, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { UnifiedThread, PlatformType } from '@/lib/types';
import { PLATFORM_LABELS, PLATFORM_DOT_COLORS } from '@/lib/constants';

function formatTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  if (diff < 60000) return 'now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h`;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}


function InboxContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const platformFilter = searchParams.get('platform') as PlatformType | null;

  const [threads, setThreads] = useState<UnifiedThread[]>([]);
  const [loading, setLoading] = useState(true);

  const loadThreads = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/messages');
      const data = await res.json();
      setThreads(data.threads ?? []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadThreads(); }, [loadThreads]);

  const filtered = platformFilter
    ? threads.filter((t) => t.platform === platformFilter)
    : threads;

  return (
    <div className="flex h-screen">
      {/* Thread list */}
      <div className="w-80 border-r border-gray-100 flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-black">
              {platformFilter ? (PLATFORM_LABELS as Record<string, string>)[platformFilter] ?? platformFilter : 'Inbox'}
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">{filtered.length} conversations</p>
          </div>
          <button
            onClick={loadThreads}
            className="text-gray-400 hover:text-black transition-colors"
            title="Refresh"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="23 4 23 10 17 10" />
              <polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
            </svg>
          </button>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-32">
              <span className="text-xs text-gray-400">Loading...</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 gap-2">
              <span className="text-xs text-gray-400">No messages</span>
              {!platformFilter && (
                <Link href="/settings" className="text-xs text-black underline">
                  Connect a platform
                </Link>
              )}
            </div>
          ) : (
            filtered.map((thread) => (
              <Link
                key={`${thread.platform}-${thread.id}`}
                href={`/thread/${thread.platform}/${encodeURIComponent(thread.id)}`}
                className="thread-item flex items-start gap-3 px-5 py-3.5 hover:bg-gray-50 border-b border-gray-50"
              >
                {/* Platform dot + avatar */}
                <div className="relative shrink-0 mt-0.5">
                  <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-xs font-medium text-gray-600">
                    {thread.title.slice(0, 2).toUpperCase()}
                  </div>
                  <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white ${PLATFORM_DOT_COLORS[thread.platform]}`} />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <span className={`text-sm truncate ${thread.unreadCount > 0 ? 'font-semibold text-black' : 'font-medium text-gray-700'}`}>
                      {thread.title}
                    </span>
                    <span className="text-xs text-gray-400 shrink-0">{formatTime(thread.lastMessageAt)}</span>
                  </div>
                  <p className={`text-xs truncate mt-0.5 ${thread.unreadCount > 0 ? 'text-gray-800' : 'text-gray-400'}`}>
                    {thread.snippet}
                  </p>
                </div>

                {/* Unread badge */}
                {thread.unreadCount > 0 && (
                  <span className="shrink-0 mt-1 bg-black text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-medium">
                    {thread.unreadCount > 9 ? '9+' : thread.unreadCount}
                  </span>
                )}
              </Link>
            ))
          )}
        </div>
      </div>

      {/* Empty state for thread panel */}
      <div className="flex-1 flex flex-col items-center justify-center text-center">
        <div className="space-y-3">
          <svg className="mx-auto text-gray-200" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
          <p className="text-sm text-gray-400">Select a conversation</p>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-screen text-sm text-gray-400">Loading...</div>}>
      <InboxContent />
    </Suspense>
  );
}
