import { PlatformType } from './types';

export const PLATFORM_LABELS: Record<PlatformType, string> = {
  gmail: 'Gmail',
  discord: 'Discord',
  matrix: 'Matrix',
  whatsapp: 'WhatsApp',
};

export const PLATFORM_DOT_COLORS: Record<PlatformType, string> = {
  gmail: 'bg-red-500',
  discord: 'bg-indigo-500',
  matrix: 'bg-emerald-500',
  whatsapp: 'bg-green-500',
};
