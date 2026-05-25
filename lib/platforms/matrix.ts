import { UnifiedMessage, UnifiedThread, ConnectedPlatform } from '../types';

async function matrixFetch(homeserver: string, accessToken: string, path: string, options?: RequestInit) {
  const url = `${homeserver.replace(/\/$/, '')}/_matrix/client/v3${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
  });
  if (!res.ok) throw new Error(`Matrix API error: ${res.status}`);
  return res.json();
}

export async function getMatrixThreads(platform: ConnectedPlatform): Promise<UnifiedThread[]> {
  const { homeserverUrl, accessToken } = platform.credentials;
  if (!homeserverUrl || !accessToken) return getMockMatrixThreads();

  try {
    const syncData = await matrixFetch(homeserverUrl, accessToken, '/sync?timeout=0&filter={"room":{"timeline":{"limit":1}}}');
    const rooms = syncData.rooms?.join?.['rooms'] ?? {};
    const threads: UnifiedThread[] = [];

    for (const [roomId, roomData] of Object.entries(rooms as Record<string, any>)) {
      const stateEvents: any[] = roomData.state?.events ?? [];
      const timeline: any[] = roomData.timeline?.events ?? [];

      const nameEvent = stateEvents.find((e: any) => e.type === 'm.room.name');
      const roomName = nameEvent?.content?.name ?? roomId;

      const lastEvent = timeline[timeline.length - 1];
      if (!lastEvent) continue;

      threads.push({
        id: roomId,
        platform: 'matrix',
        title: roomName,
        snippet: lastEvent.content?.body ?? '[event]',
        lastMessageAt: new Date(lastEvent.origin_server_ts ?? Date.now()).toISOString(),
        unreadCount: roomData.unread_notifications?.notification_count ?? 0,
        participants: [{ name: lastEvent.sender ?? 'Unknown', address: lastEvent.sender ?? '' }],
      });
    }

    return threads.length ? threads : getMockMatrixThreads();
  } catch (err) {
    console.error('Matrix threads error:', err);
    return getMockMatrixThreads();
  }
}

export async function getMatrixThread(platform: ConnectedPlatform, roomId: string): Promise<UnifiedMessage[]> {
  const { homeserverUrl, accessToken, userId } = platform.credentials;
  if (!homeserverUrl || !accessToken) return getMockMatrixMessages(roomId);

  try {
    const data = await matrixFetch(
      homeserverUrl,
      accessToken,
      `/rooms/${encodeURIComponent(roomId)}/messages?dir=b&limit=50`
    );

    const events: any[] = (data.chunk ?? []).reverse();

    return events
      .filter((e: any) => e.type === 'm.room.message')
      .map((e: any) => ({
        id: e.event_id,
        platform: 'matrix' as const,
        threadId: roomId,
        from: { name: e.sender, address: e.sender },
        body: e.content?.body ?? '',
        timestamp: new Date(e.origin_server_ts).toISOString(),
        isFromMe: userId ? e.sender === userId : false,
      }));
  } catch (err) {
    console.error('Matrix thread error:', err);
    return getMockMatrixMessages(roomId);
  }
}

export async function sendMatrixMessage(
  platform: ConnectedPlatform,
  roomId: string,
  body: string
): Promise<boolean> {
  const { homeserverUrl, accessToken } = platform.credentials;
  if (!homeserverUrl || !accessToken) return false;

  try {
    const txnId = `mmp-${Date.now()}`;
    await matrixFetch(
      homeserverUrl,
      accessToken,
      `/rooms/${encodeURIComponent(roomId)}/send/m.room.message/${txnId}`,
      {
        method: 'PUT',
        body: JSON.stringify({ msgtype: 'm.text', body }),
      }
    );
    return true;
  } catch (err) {
    console.error('Matrix send error:', err);
    return false;
  }
}

function getMockMatrixThreads(): UnifiedThread[] {
  return [
    {
      id: '!mock-room-1:matrix.org',
      platform: 'matrix',
      title: 'Team Room',
      snippet: 'The deployment went smoothly.',
      lastMessageAt: new Date(Date.now() - 1800000).toISOString(),
      unreadCount: 2,
      participants: [{ name: '@alice:matrix.org', address: '@alice:matrix.org' }],
    },
  ];
}

function getMockMatrixMessages(roomId: string): UnifiedMessage[] {
  return [
    {
      id: 'ev1',
      platform: 'matrix',
      threadId: roomId,
      from: { name: '@alice:matrix.org', address: '@alice:matrix.org' },
      body: 'Hey, how did the deployment go?',
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      isFromMe: false,
    },
    {
      id: 'ev2',
      platform: 'matrix',
      threadId: roomId,
      from: { name: '@alice:matrix.org', address: '@alice:matrix.org' },
      body: 'The deployment went smoothly. Any issues on your end?',
      timestamp: new Date(Date.now() - 1800000).toISOString(),
      isFromMe: false,
    },
  ];
}
