import { ConnectedPlatform, UnifiedThread, UnifiedMessage } from '../types';
import { getGmailThreads, getGmailThread, sendGmailMessage } from './gmail';
import { getDiscordThreads, getDiscordThread, sendDiscordMessage } from './discord';
import { getMatrixThreads, getMatrixThread, sendMatrixMessage } from './matrix';
import { getWhatsAppThreads, getWhatsAppThread, sendWhatsAppMessage } from './whatsapp';

export async function fetchThreadsForPlatform(platform: ConnectedPlatform): Promise<UnifiedThread[]> {
  switch (platform.type) {
    case 'gmail': return getGmailThreads(platform);
    case 'discord': return getDiscordThreads(platform);
    case 'matrix': return getMatrixThreads(platform);
    case 'whatsapp': return getWhatsAppThreads(platform);
    default: return [];
  }
}

export async function fetchThreadMessages(
  platform: ConnectedPlatform,
  threadId: string
): Promise<UnifiedMessage[]> {
  switch (platform.type) {
    case 'gmail': return getGmailThread(platform, threadId);
    case 'discord': return getDiscordThread(platform, threadId);
    case 'matrix': return getMatrixThread(platform, threadId);
    case 'whatsapp': return getWhatsAppThread(platform, threadId);
    default: return [];
  }
}

export async function sendMessage(
  platform: ConnectedPlatform,
  threadId: string,
  body: string
): Promise<boolean> {
  switch (platform.type) {
    case 'gmail': return sendGmailMessage(platform, threadId, body);
    case 'discord': return sendDiscordMessage(platform, threadId, body);
    case 'matrix': return sendMatrixMessage(platform, threadId, body);
    case 'whatsapp': return sendWhatsAppMessage(platform, threadId, body);
    default: return false;
  }
}

