import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getUserById } from '@/lib/db';
import { generateReplySuggestions } from '@/lib/ai/claude';
import { UnifiedMessage } from '@/lib/types';

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { thread, platform } = await req.json() as { thread: UnifiedMessage[]; platform: string };

  const user = getUserById(session.user.id);
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  const suggestions = await generateReplySuggestions(thread, user.sentMessages, platform);

  return NextResponse.json({ suggestions });
}
