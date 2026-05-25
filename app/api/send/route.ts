import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getUserById, updateUser } from '@/lib/db';
import { sendMessage } from '@/lib/platforms';
import { PlatformType } from '@/lib/types';

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { platform, threadId, body } = await req.json();

  const user = getUserById(session.user.id);
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  const connectedPlatform = user.platforms.find((p) => p.type === platform);

  let success = false;
  if (connectedPlatform) {
    success = await sendMessage(connectedPlatform, threadId, body);
  } else {
    // Demo mode: simulate success
    success = true;
  }

  if (success) {
    // Record sent message for style learning
    const updatedSentMessages = [
      ...user.sentMessages,
      { body, platform: platform as PlatformType, timestamp: new Date().toISOString() },
    ].slice(-50); // keep last 50

    updateUser(user.id, { sentMessages: updatedSentMessages });
  }

  return NextResponse.json({ success });
}
