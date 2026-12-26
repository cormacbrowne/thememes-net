import { describe, expect, it, vi } from 'vitest';
import { isStrongEnoughPassword, passwordResetMessage, savePassword } from '../../src/utils/passwordReset.js';

describe('password reset (T-076)', () => {
  it('applies the sign-up password rule', () => {
    expect(isStrongEnoughPassword('arcade86')).toBe(true);
    for (const bad of ['', 'abc1', 'onlyletters', '1234567890']) expect(isStrongEnoughPassword(bad)).toBe(false);
  });

  it('never reveals whether an email has an account', () => {
    expect(passwordResetMessage(null)).toMatch(/^✅ If that email has an account/);
    expect(passwordResetMessage({ message: 'User not found' })).not.toMatch(/not found/i);
    expect(passwordResetMessage({ status: 429 })).toBe(passwordResetMessage(null));
  });

  it('saves the password, then signs out other devices only', async () => {
    const auth = { updateUser: vi.fn(async () => ({ error: null })), signOut: vi.fn(async () => ({ error: null })) };
    const res = await savePassword({ auth }, 'arcade86');
    expect(res.ok).toBe(true);
    expect(auth.updateUser).toHaveBeenCalledWith({ password: 'arcade86' });
    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'others' });
  });

  it('does not claim other devices were signed out when that failed', async () => {
    const auth = { updateUser: async () => ({ error: null }), signOut: async () => ({ error: { status: 500 } }) };
    const res = await savePassword({ auth }, 'arcade86');
    expect(res.ok).toBe(true);
    expect(res.message).not.toMatch(/other devices/i);
  });

  it('signs nobody out when saving fails', async () => {
    const auth = { updateUser: async () => ({ error: { code: 'same_password' } }), signOut: vi.fn() };
    expect((await savePassword({ auth }, 'arcade86')).ok).toBe(false);
    expect(auth.signOut).not.toHaveBeenCalled();
  });
});
