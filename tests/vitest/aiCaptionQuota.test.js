import { describe, expect, it, vi } from 'vitest';
import { fetchAiCaptionQuota } from '../../src/utils/aiCaption.js';

function fakeClient(session) {
  return {
    auth: {
      getSession: vi.fn(async () => ({ data: { session } })),
      signInAnonymously: vi.fn(async () => ({ data: { session: { user: { id: 'anon', is_anonymous: true } } } }))
    },
    functions: { invoke: vi.fn(async () => ({ data: { ok: true, quota: { limit: 25, remaining: 24 } }, error: null })) }
  };
}

describe('fetchAiCaptionQuota (T-073)', () => {
  it('never creates an anonymous session, which would replace a login made in another tab', async () => {
    const client = fakeClient(null);
    expect(await fetchAiCaptionQuota(client)).toBeNull();
    expect(client.auth.signInAnonymously).not.toHaveBeenCalled();
    expect(client.functions.invoke).not.toHaveBeenCalled();
  });

  it('returns the quota when a session exists', async () => {
    const client = fakeClient({ user: { id: 'u1' } });
    expect(await fetchAiCaptionQuota(client)).toEqual({ limit: 25, remaining: 24 });
    expect(client.auth.signInAnonymously).not.toHaveBeenCalled();
  });
});
