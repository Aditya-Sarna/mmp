'use client';
import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import PlatformIcon from '@/components/PlatformIcon';
import { PlatformType } from '@/lib/types';

interface ConnectedInfo {
  type: PlatformType;
  displayName: string;
  connectedAt: string;
}

const PLATFORM_CONFIG: {
  type: PlatformType;
  label: string;
  description: string;
  fields: { key: string; label: string; placeholder: string; type?: string }[];
}[] = [
  {
    type: 'gmail',
    label: 'Gmail',
    description: 'Connect your Google account to read and reply to emails.',
    fields: [
      { key: 'clientId', label: 'OAuth Client ID', placeholder: 'Your Google OAuth2 Client ID' },
      { key: 'clientSecret', label: 'OAuth Client Secret', placeholder: 'Your Google OAuth2 Client Secret', type: 'password' },
      { key: 'accessToken', label: 'Access Token', placeholder: 'OAuth access token', type: 'password' },
      { key: 'refreshToken', label: 'Refresh Token', placeholder: 'OAuth refresh token', type: 'password' },
    ],
  },
  {
    type: 'discord',
    label: 'Discord',
    description: 'Connect a Discord bot to read channels and send messages.',
    fields: [
      { key: 'botToken', label: 'Bot Token', placeholder: 'Discord bot token', type: 'password' },
      { key: 'guildId', label: 'Server (Guild) ID', placeholder: 'Your Discord server ID' },
      { key: 'myUserId', label: 'Your User ID', placeholder: 'Your Discord user ID (for "is from me")' },
    ],
  },
  {
    type: 'matrix',
    label: 'Matrix',
    description: 'Connect to any Matrix homeserver (e.g., matrix.org, Element).',
    fields: [
      { key: 'homeserverUrl', label: 'Homeserver URL', placeholder: 'https://matrix.org' },
      { key: 'accessToken', label: 'Access Token', placeholder: 'Your Matrix access token', type: 'password' },
      { key: 'userId', label: 'User ID', placeholder: '@you:matrix.org' },
    ],
  },
  {
    type: 'whatsapp',
    label: 'WhatsApp',
    description: 'WhatsApp is in demo mode. Real integration requires Meta Business API approval.',
    fields: [],
  },
];

export default function SettingsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [connected, setConnected] = useState<ConnectedInfo[]>([]);
  const [activeForm, setActiveForm] = useState<PlatformType | null>(null);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [disconnecting, setDisconnecting] = useState<PlatformType | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/');
  }, [status, router]);

  useEffect(() => {
    fetch('/api/platforms/list')
      .then((r) => r.json())
      .then((d) => setConnected(d.platforms ?? []));
  }, []);

  function isConnected(type: PlatformType) {
    return connected.some((c) => c.type === type);
  }

  async function handleConnect(type: PlatformType) {
    setSaving(true);
    setMessage('');

    const config = PLATFORM_CONFIG.find((p) => p.type === type);
    const credentials: Record<string, string> = {};
    config?.fields.forEach((f) => {
      credentials[f.key] = formValues[f.key] ?? '';
    });

    // For WhatsApp demo, connect without credentials
    if (type === 'whatsapp') {
      credentials.demo = 'true';
    }

    try {
      const res = await fetch('/api/platforms/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, displayName: type, credentials }),
      });

      if (res.ok) {
        const refresh = await fetch('/api/platforms/list');
        const d = await refresh.json();
        setConnected(d.platforms ?? []);
        setActiveForm(null);
        setFormValues({});
        setMessage(`${type} connected successfully.`);
      } else {
        setMessage('Failed to connect. Check your credentials.');
      }
    } catch {
      setMessage('Error saving credentials.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDisconnect(type: PlatformType) {
    setDisconnecting(type);
    try {
      await fetch('/api/platforms/disconnect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type }),
      });
      setConnected((prev) => prev.filter((c) => c.type !== type));
      setMessage(`${type} disconnected.`);
    } finally {
      setDisconnecting(null);
    }
  }

  if (status === 'loading') return null;

  return (
    <div className="flex h-screen">
      {/* Sidebar placeholder — settings uses a full layout */}
      <div className="w-14 border-r border-gray-100 flex flex-col items-center py-4">
        <Link href="/dashboard" className="mb-6 text-xs font-semibold tracking-tighter text-black">mmp</Link>
        <Link href="/dashboard" className="w-9 h-9 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-black transition-colors">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
            <path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
          </svg>
        </Link>
        <div className="flex-1" />
        <div className="w-9 h-9 flex items-center justify-center rounded-lg bg-black text-white">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </div>
      </div>

      {/* Settings content */}
      <div className="flex-1 overflow-y-auto px-8 py-8 max-w-2xl">
        <div className="mb-8">
          <h1 className="text-lg font-semibold text-black">Connected Platforms</h1>
          <p className="text-sm text-gray-400 mt-1">
            Connect your messaging accounts. Credentials are stored locally and never shared.
          </p>
        </div>

        {message && (
          <div className="mb-6 px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-700">
            {message}
          </div>
        )}

        <div className="space-y-4">
          {PLATFORM_CONFIG.map((config) => {
            const connected_ = isConnected(config.type);
            const isActive = activeForm === config.type;

            return (
              <div key={config.type} className="border border-gray-200 rounded-xl overflow-hidden">
                {/* Platform header */}
                <div className="flex items-center justify-between px-5 py-4">
                  <div className="flex items-center gap-3">
                    <PlatformIcon platform={config.type} size={22} />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-black">{config.label}</span>
                        {connected_ && (
                          <span className="text-xs text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">connected</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">{config.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {connected_ ? (
                      <button
                        onClick={() => handleDisconnect(config.type)}
                        disabled={disconnecting === config.type}
                        className="text-xs text-red-500 hover:text-red-700 transition-colors disabled:opacity-50"
                      >
                        {disconnecting === config.type ? 'Disconnecting...' : 'Disconnect'}
                      </button>
                    ) : (
                      <button
                        onClick={() => setActiveForm(isActive ? null : config.type)}
                        className="text-xs font-medium text-black border border-gray-200 rounded-lg px-3 py-1.5 hover:bg-gray-50 transition-colors"
                      >
                        {isActive ? 'Cancel' : config.fields.length === 0 ? 'Enable (demo)' : 'Connect'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Credential form */}
                {isActive && !connected_ && (
                  <div className="border-t border-gray-100 px-5 py-4 bg-gray-50 space-y-3">
                    {config.fields.length === 0 ? (
                      <p className="text-xs text-gray-500">
                        WhatsApp will use demo data. No credentials needed.
                      </p>
                    ) : (
                      config.fields.map((field) => (
                        <div key={field.key}>
                          <label className="block text-xs text-gray-500 mb-1">{field.label}</label>
                          <input
                            type={field.type ?? 'text'}
                            placeholder={field.placeholder}
                            value={formValues[field.key] ?? ''}
                            onChange={(e) => setFormValues((prev) => ({ ...prev, [field.key]: e.target.value }))}
                            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-black placeholder-gray-400 focus:outline-none focus:border-black bg-white transition-colors"
                          />
                        </div>
                      ))
                    )}
                    <button
                      onClick={() => handleConnect(config.type)}
                      disabled={saving}
                      className="bg-black text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-900 disabled:opacity-50 transition-colors"
                    >
                      {saving ? 'Saving...' : 'Save & Connect'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* AI settings */}
        <div className="mt-10 border-t border-gray-100 pt-8">
          <h2 className="text-sm font-semibold text-black mb-1">AI Reply Suggestions</h2>
          <p className="text-sm text-gray-400 mb-4">
            Powered by Claude (claude-opus-4-5). MMP learns your writing style from messages you send.
          </p>
          <div className="border border-gray-200 rounded-xl px-5 py-4">
            <label className="block text-xs text-gray-500 mb-1">Anthropic API Key</label>
            <p className="text-xs text-gray-400 mb-2">
              Set <code className="bg-gray-100 px-1 py-0.5 rounded text-gray-700">ANTHROPIC_API_KEY</code> in your <code className="bg-gray-100 px-1 py-0.5 rounded text-gray-700">.env.local</code> file.
              Without it, fallback suggestions are shown.
            </p>
            <div className="text-xs text-gray-500 bg-gray-50 rounded-lg px-3 py-2 font-mono">
              ANTHROPIC_API_KEY=sk-ant-...
            </div>
          </div>
        </div>

        {/* Account */}
        <div className="mt-8 border-t border-gray-100 pt-8">
          <h2 className="text-sm font-semibold text-black mb-1">Account</h2>
          <p className="text-sm text-gray-400">{session?.user?.email}</p>
        </div>
      </div>
    </div>
  );
}
