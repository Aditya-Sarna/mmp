import { UnifiedMessage, UnifiedThread, ConnectedPlatform } from '../types';

// WhatsApp integration via mock data.
// Real WhatsApp integration requires WhatsApp Business API approval from Meta.
// To integrate: use the Meta Cloud API with a verified phone number and business account.
// Endpoint: https://graph.facebook.com/v18.0/{phone-number-id}/messages

export async function getWhatsAppThreads(_platform: ConnectedPlatform): Promise<UnifiedThread[]> {
  return [
    {
      id: 'wa-thread-1',
      platform: 'whatsapp',
      title: 'Mom',
      snippet: 'Are you coming home this weekend?',
      lastMessageAt: new Date(Date.now() - 600000).toISOString(),
      unreadCount: 1,
      participants: [{ name: 'Mom', address: '+1234567890' }],
    },
    {
      id: 'wa-thread-2',
      platform: 'whatsapp',
      title: 'Work Group',
      snippet: "Don't forget the sprint review tomorrow!",
      lastMessageAt: new Date(Date.now() - 2700000).toISOString(),
      unreadCount: 5,
      participants: [
        { name: 'Priya', address: '+9876543210' },
        { name: 'Jake', address: '+1122334455' },
      ],
    },
    {
      id: 'wa-thread-3',
      platform: 'whatsapp',
      title: 'Raj',
      snippet: 'Bro did you see the match last night??',
      lastMessageAt: new Date(Date.now() - 10800000).toISOString(),
      unreadCount: 0,
      participants: [{ name: 'Raj', address: '+6677889900' }],
    },
  ];
}

export async function getWhatsAppThread(_platform: ConnectedPlatform, threadId: string): Promise<UnifiedMessage[]> {
  const threads: Record<string, UnifiedMessage[]> = {
    'wa-thread-1': [
      {
        id: 'wm1',
        platform: 'whatsapp',
        threadId: 'wa-thread-1',
        from: { name: 'Mom', address: '+1234567890' },
        body: 'Hi beta, how are you?',
        timestamp: new Date(Date.now() - 86400000).toISOString(),
        isFromMe: false,
      },
      {
        id: 'wm2',
        platform: 'whatsapp',
        threadId: 'wa-thread-1',
        from: { name: 'Me', address: 'me' },
        body: "I'm good, busy with work though!",
        timestamp: new Date(Date.now() - 82800000).toISOString(),
        isFromMe: true,
      },
      {
        id: 'wm3',
        platform: 'whatsapp',
        threadId: 'wa-thread-1',
        from: { name: 'Mom', address: '+1234567890' },
        body: 'Are you coming home this weekend?',
        timestamp: new Date(Date.now() - 600000).toISOString(),
        isFromMe: false,
      },
    ],
    'wa-thread-2': [
      {
        id: 'wm4',
        platform: 'whatsapp',
        threadId: 'wa-thread-2',
        from: { name: 'Priya', address: '+9876543210' },
        body: 'Team, please update your tasks in Jira before EOD.',
        timestamp: new Date(Date.now() - 14400000).toISOString(),
        isFromMe: false,
      },
      {
        id: 'wm5',
        platform: 'whatsapp',
        threadId: 'wa-thread-2',
        from: { name: 'Jake', address: '+1122334455' },
        body: 'On it!',
        timestamp: new Date(Date.now() - 14000000).toISOString(),
        isFromMe: false,
      },
      {
        id: 'wm6',
        platform: 'whatsapp',
        threadId: 'wa-thread-2',
        from: { name: 'Priya', address: '+9876543210' },
        body: "Don't forget the sprint review tomorrow!",
        timestamp: new Date(Date.now() - 2700000).toISOString(),
        isFromMe: false,
      },
    ],
    'wa-thread-3': [
      {
        id: 'wm7',
        platform: 'whatsapp',
        threadId: 'wa-thread-3',
        from: { name: 'Raj', address: '+6677889900' },
        body: 'Bro did you see the match last night??',
        timestamp: new Date(Date.now() - 10800000).toISOString(),
        isFromMe: false,
      },
    ],
  };

  return threads[threadId] ?? [];
}

export async function sendWhatsAppMessage(
  _platform: ConnectedPlatform,
  _threadId: string,
  _body: string
): Promise<boolean> {
  // Mock: In production, call Meta Cloud API
  console.log('[WhatsApp mock] Message sent');
  return true;
}
