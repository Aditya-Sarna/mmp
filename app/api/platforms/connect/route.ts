import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getUserById, updateUser } from '@/lib/db';
import { ConnectedPlatform, PlatformType } from '@/lib/types';

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { type, displayName, credentials } = await req.json() as {
    type: PlatformType;
    displayName: string;
    credentials: Record<string, string>;
  };

  const user = getUserById(session.user.id);
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  const newPlatform: ConnectedPlatform = {
    type,
    displayName: displayName || type,
    credentials,
    connectedAt: new Date().toISOString(),
  };

  const existing = user.platforms.filter((p) => p.type !== type);
  const updated = updateUser(user.id, { platforms: [...existing, newPlatform] });

  return NextResponse.json({ platform: updated?.platforms.find((p) => p.type === type) });
}
