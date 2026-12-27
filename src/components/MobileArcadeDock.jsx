import { ArrowLeft, Gamepad2, LayoutGrid, Plus, Swords, X } from 'lucide-react';

export default function MobileArcadeDock({
  viewMode,
  showStudio,
  showProfile,
  isToday = false,
  isAnyModalOpen,
  onSelectMode,
  onOpenBlankStudio,
  onNavigateBack
}) {
  const isSideGameActive = [
    'lobby',
    'snowball',
    'stackdrop',
    'dyno',
    'forehead',
    'invaders',
    'serpent',
    'blaster',
    'sunset',
    'void',
    'riders',
    'ghostlap',
    'defense',
    'crossing',
    'wreckers',
    'bingo',
    'pusher',
    'blackjack',
    'poker',
    'thousand',
    'roulette',
    'slots',
    'crush',
    'pinball',
    'stocks',
    'derby',
    'guess',
    'eightball',
    'hilow',
    'battle',
    'arena',
    'swipe'
  ].includes(viewMode);

  const handlePickMode = (mode) => {
    onSelectMode(mode);
  };

  const homeActive = isToday && !isAnyModalOpen && !showProfile && !showStudio;
  const browseActive = !isToday && ['feed', 'browse', 'reels'].includes(viewMode) && !isAnyModalOpen;
  const gamesActive = isSideGameActive && !isAnyModalOpen;

  return (
    <nav className="tm-mobile-dock" aria-label="Main">
      {isAnyModalOpen ? (
        <button
          type="button"
          className="ui-tube ui-tube--cyan tm-dock-btn tm-dock-btn-back"
          onClick={onNavigateBack}
        >
          <span className="tm-dock-icon">
            <ArrowLeft size={20} strokeWidth={2.2} aria-hidden="true" />
          </span>
          <span>Back</span>
        </button>
      ) : (
        <button
          type="button"
          className={`ui-tube ui-tube--cyan tm-dock-btn ${homeActive ? 'active' : ''}`}
          onClick={() => handlePickMode('feed')}
          aria-current={homeActive ? 'page' : undefined}
        >
          <span className="tm-dock-icon">
            <Swords size={20} strokeWidth={2.1} aria-hidden="true" />
          </span>
          <span>Today</span>
        </button>
      )}

      <button
        type="button"
        className={`ui-tube ui-tube--cyan tm-dock-btn ${browseActive ? 'active' : ''}`}
        onClick={() => handlePickMode('browse')}
        aria-current={browseActive ? 'page' : undefined}
      >
        <span className="tm-dock-icon">
          <LayoutGrid size={20} strokeWidth={2.1} aria-hidden="true" />
        </span>
        <span>Browse</span>
      </button>

      <button
        type="button"
        className={`ui-tube ui-tube--pink ui-tube-box ui-tube-box--solid tm-dock-btn tm-dock-btn-forge ${
          showStudio ? 'active' : ''
        }`}
        onClick={onOpenBlankStudio}
      >
        <span className="tm-dock-icon">
          {showStudio ? (
            <X size={20} strokeWidth={2.4} aria-hidden="true" />
          ) : (
            <Plus size={20} strokeWidth={2.6} aria-hidden="true" />
          )}
        </span>
        <span>{showStudio ? 'Close' : 'Create'}</span>
      </button>

      <button
        type="button"
        className={`ui-tube ui-tube--cyan tm-dock-btn ${gamesActive ? 'active' : ''}`}
        onClick={() => handlePickMode('lobby')}
        aria-current={gamesActive ? 'page' : undefined}
      >
        <span className="tm-dock-icon">
          <Gamepad2 size={20} strokeWidth={2.1} aria-hidden="true" />
        </span>
        <span>Play</span>
      </button>
    </nav>
  );
}
