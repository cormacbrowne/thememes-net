import { track } from './analytics';
import { SITE_URL, nativeSharePayload } from './shareText.js';

/**
 * Share a battle (or one entry). Uses the phone's share sheet when there is one, else copies the link.
 * Returns { result: 'shared' | 'copied' | 'manual' | 'cancelled', url }.
 */
export async function shareBattle(battle, { entryId = null, text = '' } = {}) {
  if (!battle?.id) return { result: 'cancelled', url: '' };
  const path = entryId
    ? `/battle/${encodeURIComponent(battle.id)}/e/${encodeURIComponent(entryId)}`
    : `/battle/${encodeURIComponent(battle.id)}`;
  const url = `${SITE_URL}${path}?ref=share`;
  const title = battle.title ? `${battle.title} — Daily Caption Battle` : 'Daily Caption Battle | THE MEMES.net';
  const message = text || `⚔️ Caption battle: "${battle.title || 'Daily Caption Battle'}". Think you can out-caption me?`;
  const recordShare = () =>
    track('meme_shared', {
      channel: 'battle_link',
      battle: String(battle.id),
      ...(entryId ? { entry: String(entryId) } : {})
    });
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function' && window.innerWidth <= 860) {
      await navigator.share(nativeSharePayload({ title, text: message, url }));
      recordShare();
      return { result: 'shared', url };
    }
  } catch (err) {
    if (err?.name === 'AbortError') return { result: 'cancelled', url };
  }
  try {
    if (typeof navigator === 'undefined' || typeof navigator.clipboard?.writeText !== 'function') {
      throw new Error('clipboard_unavailable');
    }
    await navigator.clipboard.writeText(url);
    recordShare();
    return { result: 'copied', url };
  } catch {
    return { result: 'manual', url };
  }
}
