'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import PlatformIcon from './PlatformIcon';
import { PlatformType } from '@/lib/types';

const PLATFORMS: { type: PlatformType; label: string }[] = [
  { type: 'gmail', label: 'Gmail' },
  { type: 'discord', label: 'Discord' },
  { type: 'matrix', label: 'Matrix' },
  { type: 'whatsapp', label: 'WhatsApp' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();

  const initials = session?.user?.name
    ? session.user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : '??';

  return (
    <aside className="w-14 flex flex-col items-center border-r border-gray-100 py-4 shrink-0">
      {/* Logo */}
      <Link href="/dashboard" className="mb-6">
        <span className="text-xs font-semibold tracking-tighter text-black">mmp</span>
      </Link>

      {/* Nav items */}
      <nav className="flex flex-col gap-1 flex-1 items-center">
        {/* All inbox */}
        <Link
          href="/dashboard"
          className={`w-9 h-9 flex items-center justify-center rounded-lg transition-colors ${
            pathname === '/dashboard'
              ? 'bg-black text-white'
              : 'text-gray-400 hover:bg-gray-100 hover:text-black'
          }`}
          title="All messages"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
            <path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
          </svg>
        </Link>

        {/* Platform filters */}
        <div className="w-px h-4 bg-gray-100 my-2" />
        {PLATFORMS.map(({ type, label }) => (
          <Link
            key={type}
            href={`/dashboard?platform=${type}`}
            className={`w-9 h-9 flex items-center justify-center rounded-lg transition-colors ${
              pathname === '/dashboard' && typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('platform') === type
                ? 'bg-gray-100'
                : 'hover:bg-gray-50'
            }`}
            title={label}
          >
            <PlatformIcon platform={type} size={18} />
          </Link>
        ))}

        <div className="flex-1" />

        {/* Settings */}
        <Link
          href="/settings"
          className={`w-9 h-9 flex items-center justify-center rounded-lg transition-colors ${
            pathname === '/settings'
              ? 'bg-black text-white'
              : 'text-gray-400 hover:bg-gray-100 hover:text-black'
          }`}
          title="Settings"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </Link>

        {/* User avatar / logout */}
        <button
          onClick={() => signOut({ callbackUrl: '/' })}
          className="w-9 h-9 flex items-center justify-center rounded-lg bg-gray-100 text-xs font-medium text-gray-700 hover:bg-gray-200 transition-colors mt-1"
          title={`Sign out (${session?.user?.name})`}
        >
          {initials}
        </button>
      </nav>
    </aside>
  );
}
