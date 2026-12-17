import { describe, expect, it, vi } from 'vitest';
import {
  AI_CARD_QUESTIONS,
  AI_CARD_SLOTS,
  RECIPIENT_PLACEHOLDER,
  buildAiCardRequest,
  insertRecipientName,
  isSignedInSession,
  personalizeAiOptions,
  requestAiCardDraft
} from '../../src/components/cards/AiCardWriter.jsx';

describe('AiCardWriter: privacy, auth gate, and card personalisation', () => {
  it('never includes the recipient name in the AI request payload', async () => {
    const secretName = 'Auntie Brenda';
    const captured = [];
    const mockRequest = vi.fn(async (_client, payload) => {
      captured.push(payload);
      return {
        ok: true,
        options: [
          {
            lines: [
              `DEAR ${RECIPIENT_PLACEHOLDER}`,
              'SURVIVED 2026 TOGETHER',
              `Happy Christmas, ${RECIPIENT_PLACEHOLDER}! Hope the sprouts behave.`
            ],
            top: `DEAR ${RECIPIENT_PLACEHOLDER}`,
            bottom: 'SURVIVED 2026 TOGETHER'
          }
        ],
        quota: { tier: 'account', limit: 25, used: 1, remaining: 24 }
      };
    });

    const directReq = buildAiCardRequest({
      answers: {
        vibe: AI_CARD_QUESTIONS[0].choices[1],
        year: AI_CARD_QUESTIONS[1].choices[1],
        disaster: AI_CARD_QUESTIONS[2].choices[2],
        energy: AI_CARD_QUESTIONS[3].choices[2]
      },
      theme: 'xmas',
      pictureAlt: 'A penguin playing an arcade machine'
    });
    expect(JSON.stringify(directReq)).not.toContain('Brenda');
    expect(directReq.idea).toContain(RECIPIENT_PLACEHOLDER);
    expect(directReq.slots).toEqual([...AI_CARD_SLOTS]);

    const res = await requestAiCardDraft({
      client: {},
      answers: {
        vibe: 'Best Friend',
        year: 'Somehow Survived',
        disaster: 'Burnt Roast',
        energy: 'Wholesome Neon'
      },
      recipientName: secretName,
      theme: 'xmas',
      pictureAlt: 'A cat in a cardboard box',
      requestFn: mockRequest
    });

    expect(mockRequest).toHaveBeenCalledTimes(1);
    const serializedRequest = JSON.stringify(captured[0]);
    expect(serializedRequest).not.toContain(secretName);
    expect(serializedRequest).not.toContain('Auntie');
    expect(serializedRequest).not.toContain('Brenda');
    expect(serializedRequest).toContain(RECIPIENT_PLACEHOLDER);

    expect(res.ok).toBe(true);
    expect(res.options[0].top).toBe('DEAR Auntie Brenda');
    expect(res.options[0].bottom).toBe('SURVIVED 2026 TOGETHER');
    expect(res.options[0].msg).toBe('Happy Christmas, Auntie Brenda! Hope the sprouts behave.');
    expect(res.quota?.remaining).toBe(24);
  });

  it('cleans up placeholder cleanly when recipient name is blank', () => {
    expect(insertRecipientName('Merry Christmas, [NAME]!', '')).toBe('Merry Christmas!');
    expect(insertRecipientName('[NAME], stay warm this winter!', '   ')).toBe('stay warm this winter!');
    expect(insertRecipientName('To [NAME] from Santa', '')).toBe('To friend from Santa');
  });

  it('requires a non-anonymous signed-in session', () => {
    expect(isSignedInSession(null)).toBe(false);
    expect(isSignedInSession({})).toBe(false);
    expect(isSignedInSession({ user: { id: 'anon-1', is_anonymous: true } })).toBe(false);
    expect(isSignedInSession({ user: { id: 'user-1', is_anonymous: false } })).toBe(true);
    expect(isSignedInSession({ user: { id: 'user-2' } })).toBe(true);
  });

  it('caps personalised lines to card limits and rejects disallowed names before calling AI', async () => {
    const spy = vi.fn();
    const blocked = await requestAiCardDraft({
      client: {},
      recipientName: 'visit https://spam.example.com',
      requestFn: spy
    });
    expect(blocked.ok).toBe(false);
    expect(blocked.error).toBe('rejected');
    expect(spy).not.toHaveBeenCalled();

    const longLine = 'A'.repeat(120);
    const longMsg = 'B'.repeat(260);
    const capped = personalizeAiOptions(
      [
        { lines: [longLine, 'OK', longMsg] },
        { lines: ['DROP ME', 'https://evil.example.com', 'bad'] }
      ],
      'Sam'
    );
    expect(capped).toHaveLength(1);
    expect(capped[0].top.length).toBe(70);
    expect(capped[0].msg.length).toBe(200);
  });
});

import { encodeCard, decodeCard } from '../../src/data/xmasCards.js';
describe('AI-written flag on shared cards', () => {
  it('survives encode/decode and is absent by default', () => {
    const base = { id: 'abcd1234', p: 0, to: 'Sam', from: 'Jo', top: 'Hi', bottom: 'There' };
    expect(decodeCard(encodeCard({ ...base, ai: 1 })).ai).toBe(1);
    expect(decodeCard(encodeCard(base)).ai).toBeUndefined();
  });
});
