/** Matches the Supabase Auth policy: 8+ characters with a letter and a digit. */
export function isStrongEnoughPassword(password = '') {
  return password.length >= 8 && /[A-Za-z]/.test(password) && /[0-9]/.test(password);
}

/** Message after asking for a reset link. Never says whether the email has an account. */
export function passwordResetMessage(error) {
  if (!error) {
    return '✅ If that email has an account, a reset link is on its way. Check your spam folder too.';
  }
  if (error.status === 429 || /rate limit|too many|security purposes/i.test(error.message || '')) {
    return '⏳ Too many emails sent just now. Please wait a few minutes and try again.';
  }
  return '⚠️ Could not send the reset link. Please try again soon.';
}

/** Saves the new password, then signs out every other device in case someone else had the old one. */
export async function savePassword(client, password) {
  try {
    const { error } = await client.auth.updateUser({ password });
    if (error) {
      if (error.code === 'same_password') {
        return { ok: false, message: '⚠️ That is your current password. Choose a different one.' };
      }
      if (error.name === 'AuthSessionMissingError' || error.status === 401 || error.status === 403) {
        return { ok: false, message: '⚠️ This reset link has expired. Please ask for a new one.' };
      }
      return { ok: false, message: `⚠️ ${error.message || 'Could not save the password.'}` };
    }
    let othersOut = false;
    try {
      const res = await client.auth.signOut({ scope: 'others' });
      othersOut = !res?.error;
    } catch {
      // the password itself is saved
    }
    return {
      ok: true,
      message: othersOut
        ? '✅ New password saved. You’re signed in here, and signed out everywhere else.'
        : '✅ New password saved. You’re signed in.'
    };
  } catch {
    return { ok: false, message: '📡 Could not reach the auth server. Please try again.' };
  }
}
