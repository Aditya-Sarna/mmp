import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getUserById } from '@/lib/db';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const user = getUserById(session.user.id);
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  // Return platforms without sensitive credentials
  const safe = user.platforms.map(({ type, displayName, connectedAt }) => ({
    type,
    displayName,
    connectedAt,
  }));

  return NextResponse.json({ platforms: safe });
}
