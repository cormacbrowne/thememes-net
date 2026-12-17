import { isJuiceDisabled } from '../../utils/juice';
import { MARRIAGE_POINTS, SUIT_NAMES, cardPoints } from '../../utils/thousand/thousandRules';
import { PlayingCard } from './ThousandCards';

// Visual fun for 1000 (7 Dec 2026): marriage wedding, CPU quips, trick points, confetti.
// Everything here is decoration on top of the engine state; it never changes the game.

const MY_VOWS = [
  'You popped the question. The Queen said yes!',
  'The King finally put a ring on it.',
  'Dearly beloved, we are gathered here to take tricks.',
  'Speak now or forever hold your trumps.',
  'Royal wedding! Your opponents were not invited.',
  'You may now kiss the… card.'
];
const BOT_VOWS = [
  '{name} found love in a hopeless deck.',
  '{name} just married their way to {pts} points. Romantic.',
  'Wedding bells for {name}. Nobody brought a gift.',
  '{name} says it was love at first deal.',
  '{name}: “It’s not about the points.” (It is about the points.)',
  'The King and Queen of {name}’s hand eloped.'
];

/** The wedding: K and Q glide together, a ring pops, confetti hearts, a joke and the points. */
export function MarriageCelebration({ event, state, meIdx, onDone }) {
  if (!event) return null;
  const { suit, seat, calm } = event;
  const pts = MARRIAGE_POINTS[suit];
  const isMe = seat === meIdx;
  const name = isMe ? 'You' : state.seats[seat]?.name || 'Someone';
  const lines = isMe ? MY_VOWS : BOT_VOWS;
  const vow = lines[Math.floor(event.vow * lines.length)]
    .replace('{name}', name)
    .replace('{pts}', String(pts));
  const red = suit === '♥' || suit === '♦';
  return (
    <div
      className={`tk-wed ${calm ? 'is-calm' : ''} ${red ? 'is-red' : ''}`}
      onClick={onDone}
      data-testid="tk-marriage-fx"
      aria-hidden="true"
    >
      {!calm && (
        <div className="tk-wed-confetti">
          {Array.from({ length: 18 }, (_, i) => (
            <span key={i} style={{ '--i': i, '--x': `${(i * 37) % 100}%` }}>
              {i % 3 === 0 ? suit : i % 3 === 1 ? '♥' : '✦'}
            </span>
          ))}
        </div>
      )}
      <div className="tk-wed-card">
        <div className="tk-wed-title">💍 {event.title}</div>
        <div className="tk-wed-couple">
          <span className="tk-wed-k">
            <PlayingCard id={`K${suit}`} size="md" showPts={false} />
          </span>
          <span className="tk-wed-ring">💍</span>
          <span className="tk-wed-q">
            <PlayingCard id={`Q${suit}`} size="md" showPts={false} />
          </span>
        </div>
        <div className="tk-wed-vow">{vow}</div>
        <div className="tk-wed-pts">
          +{pts} · {SUIT_NAMES[suit]} {`${suit}\uFE0E`} {SUIT_NAMES[suit]?.endsWith('s') ? 'are' : 'is'} trump
        </div>
        {!calm && <div className="tk-wed-cans">🥫🥫🥫</div>}
      </div>
    </div>
  );
}

/** "+N" floating over the winning card while a trick is being collected. */
export function TrickPoints({ state }) {
  if (state.phase !== 'trickDone' || !state.trick.length) return null;
  const pts = cardPoints(state.trick.map((t) => t.card));
  if (!pts) return null;
  return <span className="tk-trick-pts">+{pts}</span>;
}

/** Confetti burst for winning the whole game. */
export function WinConfetti() {
  if (isJuiceDisabled()) return null;
  return (
    <div className="tk-win-confetti" aria-hidden="true">
      {Array.from({ length: 28 }, (_, i) => (
        <span key={i} style={{ '--i': i, '--x': `${(i * 29) % 100}%` }}>
          {['♥', '♦', '♣', '♠', '✦', '💍', '👑'][i % 7]}
        </span>
      ))}
    </div>
  );
}
