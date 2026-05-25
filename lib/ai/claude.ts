import { UnifiedMessage, AISuggestion, SentMessage } from '../types';
import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function generateReplySuggestions(
  thread: UnifiedMessage[],
  sentHistory: SentMessage[],
  platform: string
): Promise<AISuggestion[]> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return getMockSuggestions(thread);
  }

  const conversationText = thread
    .slice(-10)
    .map((m) => `${m.isFromMe ? 'Me' : m.from.name}: ${m.body}`)
    .join('\n');

  const styleExamples = sentHistory
    .slice(-20)
    .map((m) => m.body)
    .join('\n---\n');

  const lastMessage = thread[thread.length - 1];

  try {
    const response = await client.messages.create({
      model: 'claude-opus-4-5',
      max_tokens: 800,
      system: `You are a messaging assistant. Your job is to suggest reply options that match the user's personal writing style.

${styleExamples ? `The user's writing style (from their past messages):\n${styleExamples}` : 'No style history yet — use a natural, conversational tone.'}

Rules:
- Generate exactly 3 reply options
- Each reply should be short (1-3 sentences max)
- Match the platform context: ${platform}
- Vary the tone: one casual, one professional, one very brief
- Write ONLY the reply text, nothing else
- Separate each reply with exactly "---"
- Do not number them or add labels`,

      messages: [
        {
          role: 'user',
          content: `Conversation:\n${conversationText}\n\nThe last message from ${lastMessage.from.name}: "${lastMessage.body}"\n\nGenerate 3 reply options.`,
        },
      ],
    });

    const text = response.content[0].type === 'text' ? response.content[0].text : '';
    const parts = text.split('---').map((s) => s.trim()).filter(Boolean);

    const tones: AISuggestion['tone'][] = ['casual', 'professional', 'brief'];
    return parts.slice(0, 3).map((text, i) => ({
      id: `suggestion-${i}`,
      text,
      tone: tones[i] ?? 'casual',
    }));
  } catch (err) {
    console.error('Claude API error:', err);
    return getMockSuggestions(thread);
  }
}

function getMockSuggestions(thread: UnifiedMessage[]): AISuggestion[] {
  const last = thread[thread.length - 1];
  const name = last?.from.name ?? 'them';
  return [
    { id: 's0', text: `Thanks for reaching out, ${name}! I'll get back to you shortly.`, tone: 'casual' },
    { id: 's1', text: `Thank you for your message. I'll review this and respond within the day.`, tone: 'professional' },
    { id: 's2', text: `Got it, thanks!`, tone: 'brief' },
  ];
}
