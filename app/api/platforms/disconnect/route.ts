import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getUserById, updateUser } from '@/lib/db';
import { PlatformType } from '@/lib/types';

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { type } = await req.json() as { type: PlatformType };

  const user = getUserById(session.user.id);
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  const updated = updateUser(user.id, {
    platforms: user.platforms.filter((p) => p.type !== type),
  });

  return NextResponse.json({ platforms: updated?.platforms ?? [] });
}
