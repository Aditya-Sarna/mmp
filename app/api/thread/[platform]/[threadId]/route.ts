import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getUserById } from '@/lib/db';
import { fetchThreadMessages } from '@/lib/platforms';
import { PlatformType, UnifiedMessage } from '@/lib/types';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ platform: string; threadId: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const user = getUserById(session.user.id);
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  const { platform: platformParam, threadId: threadIdParam } = await params;
  const platformType = platformParam as PlatformType;
  const threadId = decodeURIComponent(threadIdParam);

  const platform = user.platforms.find((p) => p.type === platformType);

  let messages: UnifiedMessage[];
  if (platform) {
    messages = await fetchThreadMessages(platform, threadId);
  } else {
    messages = getDemoMessages(platformType, threadId);
  }

  return NextResponse.json({ messages });
}

function getDemoMessages(platform: PlatformType, threadId: string): UnifiedMessage[] {
  const demos: Record<string, UnifiedMessage[]> = {
    'demo-wa-1': [
      {
        id: 'dm1',
        platform: 'whatsapp',
        threadId: 'demo-wa-1',
        from: { name: 'Mom', address: '+1234567890' },
        body: 'Hi beta, how are you doing?',
        timestamp: new Date(Date.now() - 86400000).toISOString(),
        isFromMe: false,
      },
      {
        id: 'dm2',
        platform: 'whatsapp',
        threadId: 'demo-wa-1',
        from: { name: 'Me', address: 'me' },
        body: "I'm good, just a bit busy with the new project!",
        timestamp: new Date(Date.now() - 82800000).toISOString(),
        isFromMe: true,
      },
      {
        id: 'dm3',
        platform: 'whatsapp',
        threadId: 'demo-wa-1',
        from: { name: 'Mom', address: '+1234567890' },
        body: 'Are you coming home this weekend?',
        timestamp: new Date(Date.now() - 600000).toISOString(),
        isFromMe: false,
      },
    ],
    'demo-discord-1': [
      {
        id: 'dd1',
        platform: 'discord',
        threadId: 'demo-discord-1',
        from: { name: 'alex_dev', address: 'alex_dev#1234' },
        body: 'Morning! Standup in 10?',
        timestamp: new Date(Date.now() - 7200000).toISOString(),
        isFromMe: false,
      },
      {
        id: 'dd2',
        platform: 'discord',
        threadId: 'demo-discord-1',
        from: { name: 'Me', address: 'me' },
        body: 'Yep, be there!',
        timestamp: new Date(Date.now() - 7000000).toISOString(),
        isFromMe: true,
      },
      {
        id: 'dd3',
        platform: 'discord',
        threadId: 'demo-discord-1',
        from: { name: 'alex_dev', address: 'alex_dev#1234' },
        body: 'Hey, are you joining the meeting today?',
        timestamp: new Date(Date.now() - 3600000).toISOString(),
        isFromMe: false,
      },
    ],
    'demo-gmail-1': [
      {
        id: 'dg1',
        platform: 'gmail',
        threadId: 'demo-gmail-1',
        from: { name: 'Sarah Chen', address: 'sarah@company.com' },
        subject: 'Q2 Report Review',
        body: 'Hi,\n\nPlease find the Q2 report attached for your review. Could you have it back to me by Thursday?\n\nThanks,\nSarah',
        timestamp: new Date(Date.now() - 7200000).toISOString(),
        isFromMe: false,
      },
    ],
    'demo-matrix-1': [
      {
        id: 'dmat1',
        platform: 'matrix',
        threadId: 'demo-matrix-1',
        from: { name: '@alice:matrix.org', address: '@alice:matrix.org' },
        body: 'Hey team, how did the deployment go?',
        timestamp: new Date(Date.now() - 14400000).toISOString(),
        isFromMe: false,
      },
      {
        id: 'dmat2',
        platform: 'matrix',
        threadId: 'demo-matrix-1',
        from: { name: '@bob:matrix.org', address: '@bob:matrix.org' },
        body: 'Deployment was successful!',
        timestamp: new Date(Date.now() - 10800000).toISOString(),
        isFromMe: false,
      },
    ],
  };

  return demos[threadId] ?? [];
}
