import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getUserById } from '@/lib/db';
import { fetchThreadsForPlatform } from '@/lib/platforms';
import { UnifiedThread } from '@/lib/types';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const user = getUserById(session.user.id);
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  const allThreads: UnifiedThread[] = [];

  await Promise.allSettled(
    user.platforms.map(async (platform) => {
      const threads = await fetchThreadsForPlatform(platform);
      allThreads.push(...threads);
    })
  );

  // If no platforms connected, show demo data
  if (user.platforms.length === 0) {
    allThreads.push(...getDemoThreads());
  }

  allThreads.sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime());

  return NextResponse.json({ threads: allThreads });
}

function getDemoThreads(): UnifiedThread[] {
  return [
    {
      id: 'demo-wa-1',
      platform: 'whatsapp',
      title: 'Mom',
      snippet: 'Are you coming home this weekend?',
      lastMessageAt: new Date(Date.now() - 600000).toISOString(),
      unreadCount: 1,
      participants: [{ name: 'Mom', address: '+1234567890' }],
    },
    {
      id: 'demo-discord-1',
      platform: 'discord',
      title: '#general',
      snippet: 'Hey, are you joining the meeting today?',
      lastMessageAt: new Date(Date.now() - 3600000).toISOString(),
      unreadCount: 3,
      participants: [{ name: 'alex_dev', address: 'alex_dev#1234' }],
    },
    {
      id: 'demo-gmail-1',
      platform: 'gmail',
      title: 'Q2 Report Review',
      snippet: 'Please find the Q2 report attached for your review.',
      lastMessageAt: new Date(Date.now() - 7200000).toISOString(),
      unreadCount: 1,
      participants: [{ name: 'Sarah Chen', address: 'sarah@company.com' }],
    },
    {
      id: 'demo-matrix-1',
      platform: 'matrix',
      title: 'Team Room',
      snippet: 'Deployment was successful!',
      lastMessageAt: new Date(Date.now() - 10800000).toISOString(),
      unreadCount: 2,
      participants: [{ name: '@alice:matrix.org', address: '@alice:matrix.org' }],
    },
    {
      id: 'demo-gmail-2',
      platform: 'gmail',
      title: 'Invoice #4892',
      snippet: 'Your invoice for April is ready.',
      lastMessageAt: new Date(Date.now() - 86400000).toISOString(),
      unreadCount: 0,
      participants: [{ name: 'billing@service.com', address: 'billing@service.com' }],
    },
    {
      id: 'demo-discord-2',
      platform: 'discord',
      title: '#project-alpha',
      snippet: 'PR #142 is ready for review!',
      lastMessageAt: new Date(Date.now() - 172800000).toISOString(),
      unreadCount: 0,
      participants: [{ name: 'sarah_m', address: 'sarah_m#5678' }],
    },
  ];
}
