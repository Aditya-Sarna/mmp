import { UnifiedMessage, UnifiedThread, ConnectedPlatform } from '../types';

const DISCORD_API = 'https://discord.com/api/v10';

async function discordFetch(token: string, path: string) {
  const res = await fetch(`${DISCORD_API}${path}`, {
    headers: {
      Authorization: `Bot ${token}`,
      'Content-Type': 'application/json',
    },
  });
  if (!res.ok) throw new Error(`Discord API error: ${res.status} ${await res.text()}`);
  return res.json();
}

export async function getDiscordThreads(platform: ConnectedPlatform): Promise<UnifiedThread[]> {
  const { botToken, guildId } = platform.credentials;
  if (!botToken) return getMockDiscordThreads();

  try {
    const threads: UnifiedThread[] = [];

    if (guildId) {
      // Get guild channels
      const channels: any[] = await discordFetch(botToken, `/guilds/${guildId}/channels`);
      const textChannels = channels.filter((c) => c.type === 0).slice(0, 10);

      for (const ch of textChannels) {
        try {
          const messages: any[] = await discordFetch(botToken, `/channels/${ch.id}/messages?limit=1`);
          if (messages.length === 0) continue;
          const last = messages[0];

          threads.push({
            id: ch.id,
            platform: 'discord',
            title: `#${ch.name}`,
            snippet: last.content || '[attachment]',
            lastMessageAt: last.timestamp,
            unreadCount: 0,
            participants: [{ name: last.author?.username ?? 'Unknown', address: last.author?.id ?? '' }],
          });
        } catch {
          continue;
        }
      }
    }

    return threads.length ? threads : getMockDiscordThreads();
  } catch (err) {
    console.error('Discord threads error:', err);
    return getMockDiscordThreads();
  }
}

export async function getDiscordThread(platform: ConnectedPlatform, channelId: string): Promise<UnifiedMessage[]> {
  const { botToken, myUserId } = platform.credentials;
  if (!botToken) return getMockDiscordMessages(channelId);

  try {
    const messages: any[] = await discordFetch(botToken, `/channels/${channelId}/messages?limit=50`);

    return messages.reverse().map((msg: any) => ({
      id: msg.id,
      platform: 'discord' as const,
      threadId: channelId,
      from: {
        name: msg.author?.global_name ?? msg.author?.username ?? 'Unknown',
        address: msg.author?.id ?? '',
        avatar: msg.author?.avatar
          ? `https://cdn.discordapp.com/avatars/${msg.author.id}/${msg.author.avatar}.png`
          : undefined,
      },
      body: msg.content || '[attachment or embed]',
      timestamp: msg.timestamp,
      isFromMe: myUserId ? msg.author?.id === myUserId : false,
    }));
  } catch (err) {
    console.error('Discord thread error:', err);
    return getMockDiscordMessages(channelId);
  }
}

export async function sendDiscordMessage(
  platform: ConnectedPlatform,
  channelId: string,
  content: string
): Promise<boolean> {
  const { botToken } = platform.credentials;
  if (!botToken) return false;

  try {
    const res = await fetch(`${DISCORD_API}/channels/${channelId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bot ${botToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ content }),
    });
    return res.ok;
  } catch (err) {
    console.error('Discord send error:', err);
    return false;
  }
}

function getMockDiscordThreads(): UnifiedThread[] {
  return [
    {
      id: 'mock-ch-1',
      platform: 'discord',
      title: '#general',
      snippet: 'Hey, are you joining the meeting today?',
      lastMessageAt: new Date(Date.now() - 3600000).toISOString(),
      unreadCount: 3,
      participants: [{ name: 'alex_dev', address: '123456' }],
    },
    {
      id: 'mock-ch-2',
      platform: 'discord',
      title: '#project-alpha',
      snippet: 'PR is ready for review!',
      lastMessageAt: new Date(Date.now() - 7200000).toISOString(),
      unreadCount: 0,
      participants: [{ name: 'sarah_m', address: '789012' }],
    },
  ];
}

function getMockDiscordMessages(channelId: string): UnifiedMessage[] {
  return [
    {
      id: 'm1',
      platform: 'discord',
      threadId: channelId,
      from: { name: 'alex_dev', address: '123456' },
      body: 'Hey, are you joining the standup today?',
      timestamp: new Date(Date.now() - 7200000).toISOString(),
      isFromMe: false,
    },
    {
      id: 'm2',
      platform: 'discord',
      threadId: channelId,
      from: { name: 'Me', address: 'me' },
      body: 'Yes, be there in 5!',
      timestamp: new Date(Date.now() - 7000000).toISOString(),
      isFromMe: true,
    },
    {
      id: 'm3',
      platform: 'discord',
      threadId: channelId,
      from: { name: 'alex_dev', address: '123456' },
      body: 'Great, also can you review the PR when you get a chance?',
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      isFromMe: false,
    },
  ];
}
