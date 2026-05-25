export type PlatformType = 'gmail' | 'discord' | 'matrix' | 'whatsapp';

export interface ConnectedPlatform {
  type: PlatformType;
  displayName: string;
  credentials: Record<string, string>;
  connectedAt: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  createdAt: string;
  platforms: ConnectedPlatform[];
  sentMessages: SentMessage[]; // for style learning
}

export interface SentMessage {
  body: string;
  platform: PlatformType;
  timestamp: string;
}

export interface MessageParticipant {
  name: string;
  address: string;
  avatar?: string;
}

export interface UnifiedMessage {
  id: string;
  platform: PlatformType;
  threadId: string;
  from: MessageParticipant;
  subject?: string;
  body: string;
  timestamp: string;
  isFromMe: boolean;
}

export interface UnifiedThread {
  id: string;
  platform: PlatformType;
  title: string;
  snippet: string;
  lastMessageAt: string;
  unreadCount: number;
  participants: MessageParticipant[];
  avatar?: string;
}

export interface AISuggestion {
  id: string;
  text: string;
  tone: 'casual' | 'professional' | 'brief';
}
