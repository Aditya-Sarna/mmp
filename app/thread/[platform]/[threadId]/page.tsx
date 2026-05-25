'use client';
import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import PlatformIcon from '@/components/PlatformIcon';
import { UnifiedMessage, AISuggestion, PlatformType } from '@/lib/types';

function formatTimestamp(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) +
    ' · ' +
    d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

const TONE_LABELS: Record<string, string> = {
  casual: 'casual',
  professional: 'professional',
  brief: 'brief',
};

export default function ThreadPage() {
  const params = useParams();
  const router = useRouter();
  const platform = params.platform as PlatformType;
  const threadId = decodeURIComponent(params.threadId as string);

  const [messages, setMessages] = useState<UnifiedMessage[]>([]);
  const [suggestions, setSuggestions] = useState<AISuggestion[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(true);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [sending, setSending] = useState(false);
  const [selectedReply, setSelectedReply] = useState<string>('');
  const [customReply, setCustomReply] = useState('');
  const [useCustom, setUseCustom] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);

  const loadMessages = useCallback(async () => {
    setLoadingMessages(true);
    try {
      const res = await fetch(`/api/thread/${platform}/${encodeURIComponent(threadId)}`);
      const data = await res.json();
      setMessages(data.messages ?? []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingMessages(false);
    }
  }, [platform, threadId]);

  const loadSuggestions = useCallback(async (msgs: UnifiedMessage[]) => {
    if (msgs.length === 0) return;
    const lastMsg = msgs[msgs.length - 1];
    if (lastMsg.isFromMe) return; // no need to suggest reply to own message

    setLoadingSuggestions(true);
    setSuggestions([]);
    try {
      const res = await fetch('/api/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ thread: msgs, platform }),
      });
      const data = await res.json();
      setSuggestions(data.suggestions ?? []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingSuggestions(false);
    }
  }, [platform]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  useEffect(() => {
    if (messages.length > 0) {
      loadSuggestions(messages);
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loadSuggestions]);

  async function handleSend() {
    const body = useCustom ? customReply : selectedReply;
    if (!body.trim()) return;

    setSending(true);
    setSentSuccess(false);

    try {
      const res = await fetch('/api/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platform, threadId, body }),
      });
      const data = await res.json();

      if (data.success) {
        // Optimistically add the message
        const newMsg: UnifiedMessage = {
          id: `temp-${Date.now()}`,
          platform,
          threadId,
          from: { name: 'Me', address: 'me' },
          body,
          timestamp: new Date().toISOString(),
          isFromMe: true,
        };
        setMessages((prev) => [...prev, newMsg]);
        setSelectedReply('');
        setCustomReply('');
        setUseCustom(false);
        setSuggestions([]);
        setSentSuccess(true);
        setTimeout(() => setSentSuccess(false), 3000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSending(false);
    }
  }

  const lastNonMe = messages.slice().reverse().find((m) => !m.isFromMe);
  const threadTitle = messages[0]?.subject ?? lastNonMe?.from.name ?? 'Thread';

  return (
    <div className="flex h-screen">
      {/* Thread list panel (thin, reuse dashboard list) */}
      <div className="w-80 border-r border-gray-100 flex flex-col">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
          <Link href="/dashboard" className="text-gray-400 hover:text-black transition-colors">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </Link>
          <div className="flex items-center gap-2">
            <PlatformIcon platform={platform} size={16} />
            <span className="text-sm font-medium text-black truncate max-w-44">{threadTitle}</span>
          </div>
        </div>

        {/* Message list in sidebar for context */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`px-3 py-2 rounded-lg text-xs cursor-default ${msg.isFromMe ? 'bg-gray-50 text-right ml-4' : 'bg-white border border-gray-100 mr-4'}`}
            >
              <p className="text-gray-500 mb-0.5 font-medium">{msg.isFromMe ? 'You' : msg.from.name}</p>
              <p className="text-gray-700 line-clamp-2">{msg.body}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Main thread view */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Thread header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <PlatformIcon platform={platform} size={18} />
            <div>
              <h1 className="text-sm font-semibold text-black">{threadTitle}</h1>
              {lastNonMe && (
                <p className="text-xs text-gray-400">{lastNonMe.from.address}</p>
              )}
            </div>
          </div>
          <button
            onClick={loadMessages}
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

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {loadingMessages ? (
            <div className="flex items-center justify-center h-32">
              <span className="text-xs text-gray-400">Loading messages...</span>
            </div>
          ) : (
            messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.isFromMe ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-lg ${msg.isFromMe ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
                  {!msg.isFromMe && (
                    <span className="text-xs text-gray-500 px-1">{msg.from.name}</span>
                  )}
                  <div className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                    msg.isFromMe
                      ? 'bg-black text-white rounded-br-sm'
                      : 'bg-gray-100 text-black rounded-bl-sm'
                  }`}>
                    {msg.subject && (
                      <p className="text-xs opacity-70 mb-1 font-medium">{msg.subject}</p>
                    )}
                    {msg.body.split('\n').map((line, i) => (
                      <p key={i} className={line === '' ? 'h-2' : ''}>{line || ''}</p>
                    ))}
                  </div>
                  <span className="text-xs text-gray-400 px-1">{formatTimestamp(msg.timestamp)}</span>
                </div>
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>

        {/* AI Reply suggestions + compose */}
        <div className="border-t border-gray-100 px-6 py-4 shrink-0">
          {/* Suggestions */}
          {(loadingSuggestions || suggestions.length > 0) && !useCustom && (
            <div className="mb-4">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xs text-gray-400 uppercase tracking-wider">Claude suggests</span>
                {loadingSuggestions && (
                  <span className="text-xs text-gray-400 animate-pulse">thinking...</span>
                )}
              </div>

              {loadingSuggestions ? (
                <div className="flex gap-2">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="flex-1 h-16 bg-gray-50 rounded-lg animate-pulse" />
                  ))}
                </div>
              ) : (
                <div className="flex gap-2">
                  {suggestions.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => setSelectedReply(s.id === selectedReply ? '' : s.id)}
                      className={`reply-option flex-1 text-left px-3 py-2.5 rounded-lg border text-xs leading-relaxed ${
                        selectedReply === s.id
                          ? 'border-black bg-black text-white'
                          : 'border-gray-200 bg-white text-gray-700 hover:border-gray-400 hover:bg-gray-50'
                      }`}
                    >
                      <span className={`block text-xs font-medium mb-1 ${selectedReply === s.id ? 'text-gray-300' : 'text-gray-400'}`}>
                        {TONE_LABELS[s.tone]}
                      </span>
                      {s.text}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Compose row */}
          <div className="flex items-end gap-2">
            {useCustom ? (
              <textarea
                value={customReply}
                onChange={(e) => setCustomReply(e.target.value)}
                placeholder="Write your reply..."
                rows={3}
                className="flex-1 border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-black placeholder-gray-400 focus:outline-none focus:border-black resize-none transition-colors"
              />
            ) : (
              <div
                className={`flex-1 border rounded-lg px-3 py-2.5 text-sm cursor-text transition-colors ${
                  selectedReply
                    ? 'border-gray-200 bg-gray-50 text-black'
                    : 'border-gray-100 text-gray-400'
                }`}
                onClick={() => { setUseCustom(true); }}
              >
                {selectedReply
                  ? suggestions.find((s) => s.id === selectedReply)?.text
                  : 'Click a suggestion above or write your own...'}
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              {useCustom && (
                <button
                  onClick={() => { setUseCustom(false); setCustomReply(''); }}
                  className="text-xs text-gray-400 hover:text-black transition-colors px-1"
                >
                  ← suggestions
                </button>
              )}
              <button
                onClick={handleSend}
                disabled={sending || (!selectedReply && !customReply.trim())}
                className="bg-black text-white rounded-lg px-4 py-2.5 text-sm font-medium hover:bg-gray-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                {sending ? '...' : 'Send'}
              </button>
            </div>
          </div>

          {sentSuccess && (
            <p className="text-xs text-green-600 mt-2">Message sent.</p>
          )}
        </div>
      </div>
    </div>
  );
}
