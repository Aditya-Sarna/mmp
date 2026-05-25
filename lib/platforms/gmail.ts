import { google } from 'googleapis';
import { UnifiedMessage, UnifiedThread, ConnectedPlatform } from '../types';

function getOAuth2Client(creds: Record<string, string>) {
  const oauth2 = new google.auth.OAuth2(
    creds.clientId,
    creds.clientSecret,
    creds.redirectUri ?? `${process.env.NEXTAUTH_URL}/api/platforms/gmail/callback`
  );
  oauth2.setCredentials({
    access_token: creds.accessToken,
    refresh_token: creds.refreshToken,
  });
  return oauth2;
}

export async function getGmailThreads(platform: ConnectedPlatform): Promise<UnifiedThread[]> {
  try {
    const auth = getOAuth2Client(platform.credentials);
    const gmail = google.gmail({ version: 'v1', auth });

    const listRes = await gmail.users.threads.list({
      userId: 'me',
      maxResults: 30,
      labelIds: ['INBOX'],
    });

    const threads = listRes.data.threads ?? [];
    const unified: UnifiedThread[] = [];

    for (const t of threads.slice(0, 15)) {
      if (!t.id) continue;
      try {
        const threadRes = await gmail.users.threads.get({ userId: 'me', id: t.id, format: 'metadata' });
        const messages = threadRes.data.messages ?? [];
        if (messages.length === 0) continue;

        const last = messages[messages.length - 1];
        const headers = last.payload?.headers ?? [];
        const getHeader = (name: string) => headers.find((h) => h.name?.toLowerCase() === name.toLowerCase())?.value ?? '';

        const subject = getHeader('Subject') || '(no subject)';
        const fromRaw = getHeader('From');
        const fromMatch = fromRaw.match(/^(?:"?([^"<]+)"?\s+)?<?([^>]+)>?$/);
        const fromName = fromMatch?.[1]?.trim() || fromMatch?.[2] || fromRaw;
        const fromAddr = fromMatch?.[2] || fromRaw;
        const date = getHeader('Date');

        unified.push({
          id: t.id,
          platform: 'gmail',
          title: subject,
          snippet: last.snippet ?? '',
          lastMessageAt: date ? new Date(date).toISOString() : new Date().toISOString(),
          unreadCount: messages.filter((m) => m.labelIds?.includes('UNREAD')).length,
          participants: [{ name: fromName, address: fromAddr }],
        });
      } catch {
        continue;
      }
    }

    return unified;
  } catch (err) {
    console.error('Gmail threads error:', err);
    return [];
  }
}

export async function getGmailThread(platform: ConnectedPlatform, threadId: string): Promise<UnifiedMessage[]> {
  try {
    const auth = getOAuth2Client(platform.credentials);
    const gmail = google.gmail({ version: 'v1', auth });
    const meRes = await gmail.users.getProfile({ userId: 'me' });
    const myEmail = meRes.data.emailAddress ?? '';

    const threadRes = await gmail.users.threads.get({ userId: 'me', id: threadId });
    const messages = threadRes.data.messages ?? [];

    return messages.map((msg) => {
      const headers = msg.payload?.headers ?? [];
      const getHeader = (name: string) => headers.find((h) => h.name?.toLowerCase() === name.toLowerCase())?.value ?? '';

      const fromRaw = getHeader('From');
      const fromMatch = fromRaw.match(/^(?:"?([^"<]+)"?\s+)?<?([^>]+)>?$/);
      const fromName = fromMatch?.[1]?.trim() || fromMatch?.[2] || fromRaw;
      const fromAddr = fromMatch?.[2] || fromRaw;
      const date = getHeader('Date');

      const body = extractBody(msg.payload);

      return {
        id: msg.id ?? '',
        platform: 'gmail' as const,
        threadId,
        from: { name: fromName, address: fromAddr },
        subject: getHeader('Subject'),
        body,
        timestamp: date ? new Date(date).toISOString() : new Date().toISOString(),
        isFromMe: fromAddr.toLowerCase() === myEmail.toLowerCase(),
      };
    });
  } catch (err) {
    console.error('Gmail thread error:', err);
    return [];
  }
}

export async function sendGmailMessage(
  platform: ConnectedPlatform,
  threadId: string,
  body: string,
  subject?: string
): Promise<boolean> {
  try {
    const auth = getOAuth2Client(platform.credentials);
    const gmail = google.gmail({ version: 'v1', auth });
    const meRes = await gmail.users.getProfile({ userId: 'me' });
    const fromEmail = meRes.data.emailAddress ?? '';

    // Get the thread to find the recipient
    const threadRes = await gmail.users.threads.get({ userId: 'me', id: threadId, format: 'metadata' });
    const firstMsg = threadRes.data.messages?.[0];
    const headers = firstMsg?.payload?.headers ?? [];
    const getHeader = (name: string) => headers.find((h) => h.name?.toLowerCase() === name.toLowerCase())?.value ?? '';

    const originalFrom = getHeader('From');
    const originalFromMatch = originalFrom.match(/<?([^>]+)>?$/);
    const toEmail = originalFromMatch?.[1] || originalFrom;
    const toAddr = toEmail.toLowerCase() === fromEmail.toLowerCase()
      ? getHeader('To')
      : originalFrom;

    const replySubject = subject ?? `Re: ${getHeader('Subject')}`;
    const msgId = getHeader('Message-ID');

    const emailLines = [
      `From: ${fromEmail}`,
      `To: ${toAddr}`,
      `Subject: ${replySubject}`,
      `In-Reply-To: ${msgId}`,
      `References: ${msgId}`,
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=utf-8',
      '',
      body,
    ];

    const raw = Buffer.from(emailLines.join('\n'))
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

    await gmail.users.messages.send({ userId: 'me', requestBody: { raw, threadId } });
    return true;
  } catch (err) {
    console.error('Gmail send error:', err);
    return false;
  }
}

function extractBody(payload: any): string {
  if (!payload) return '';

  if (payload.body?.data) {
    return Buffer.from(payload.body.data, 'base64').toString('utf-8').replace(/<[^>]+>/g, '').trim();
  }

  if (payload.parts) {
    for (const part of payload.parts) {
      if (part.mimeType === 'text/plain' && part.body?.data) {
        return Buffer.from(part.body.data, 'base64').toString('utf-8').trim();
      }
    }
    for (const part of payload.parts) {
      const nested = extractBody(part);
      if (nested) return nested;
    }
  }

  return '';
}

export function getGmailOAuthUrl(clientId: string, clientSecret: string, redirectUri: string): string {
  const oauth2 = new google.auth.OAuth2(clientId, clientSecret, redirectUri);
  return oauth2.generateAuthUrl({
    access_type: 'offline',
    scope: [
      'https://www.googleapis.com/auth/gmail.readonly',
      'https://www.googleapis.com/auth/gmail.send',
    ],
    prompt: 'consent',
  });
}

export async function exchangeGmailCode(
  clientId: string,
  clientSecret: string,
  redirectUri: string,
  code: string
): Promise<{ accessToken: string; refreshToken: string }> {
  const oauth2 = new google.auth.OAuth2(clientId, clientSecret, redirectUri);
  const { tokens } = await oauth2.getToken(code);
  return {
    accessToken: tokens.access_token ?? '',
    refreshToken: tokens.refresh_token ?? '',
  };
}
