import { useMemo, useState } from 'react';
import { DYNO_SILHOUETTES, DYNO_STARTER_CARDS, DYNO_STATS } from '../data/dynoDuelCards.js';
import {
  DYNO_STAT_BUDGET,
  DYNO_STAT_MAX,
  DYNO_STAT_MIN,
  chooseBotStat,
  createDynoMatch,
  loadCustomDynoCards,
  playDynoRound,
  deleteCustomDynoCard,
  saveCustomDynoCard,
  statTotal,
  validateDynoCard
} from '../utils/dynoDuelEngine.js';
import './DynoDuelGame.css';

function CarSilhouetteSvg({ type, accent = 'cyan' }) {
  const stroke = accent === 'pink' ? 'var(--tm-pink)' : 'var(--tm-cyan)';
  const glow = accent === 'pink' ? 'var(--tm-cyan)' : 'var(--tm-pink)';

  const bodyPaths = {
    'Wedge Coupe': 'M 22 68 L 40 50 L 96 34 L 154 34 L 194 48 L 222 58 L 220 72 L 22 72 Z',
    'Winged Hatch': 'M 24 68 L 32 38 L 46 32 L 50 42 L 106 34 L 154 38 L 208 56 L 216 72 L 24 72 Z',
    'Midnight Cruiser': 'M 18 68 L 30 50 L 74 34 L 156 34 L 190 50 L 224 56 L 224 72 L 18 72 Z',
    'Cyber Van': 'M 24 70 L 28 32 L 150 30 L 206 50 L 216 70 Z',
    'Rally Buggy': 'M 26 64 L 44 48 L 78 30 L 136 30 L 172 48 L 206 54 L 210 66 L 26 66 Z',
    'Hover Prototype': 'M 20 62 L 46 46 L 102 32 L 170 36 L 224 54 L 204 66 L 34 66 Z'
  };

  const isHover = type === 'Hover Prototype';
  return (
    <svg viewBox="0 0 240 96" className="tm-dyno-car-svg" aria-hidden="true">
      <line x1="12" y1="82" x2="228" y2="82" style={{ stroke }} strokeWidth="2" opacity="0.45" />
      <path d={bodyPaths[type] || bodyPaths['Wedge Coupe']} style={{ fill: 'var(--tm-night-1)', stroke }} strokeWidth="3" />
      <path d="M 78 38 L 146 38 L 172 50 L 66 50 Z" style={{ fill: 'var(--tm-night-2)', stroke: glow }} strokeWidth="1.5" />
      {isHover ? (
        <>
          <ellipse cx="72" cy="74" rx="22" ry="5" style={{ fill: stroke }} opacity="0.7" />
          <ellipse cx="172" cy="74" rx="22" ry="5" style={{ fill: stroke }} opacity="0.7" />
        </>
      ) : (
        <>
          <circle cx="66" cy="72" r="14" style={{ fill: 'var(--tm-night-0)', stroke }} strokeWidth="3" />
          <circle cx="66" cy="72" r="5" style={{ fill: glow }} />
          <circle cx="176" cy="72" r="14" style={{ fill: 'var(--tm-night-0)', stroke }} strokeWidth="3" />
          <circle cx="176" cy="72" r="5" style={{ fill: glow }} />
        </>
      )}
    </svg>
  );
}

export default function DynoDuelGame() {
  const [tab, setTab] = useState('duel'); // 'duel' | 'builder'
  const [customCards, setCustomCards] = useState(loadCustomDynoCards);
  const allCards = useMemo(() => [...DYNO_STARTER_CARDS, ...customCards], [customCards]);
  const [match, setMatch] = useState(() => createDynoMatch(allCards));
  const [wins, setWins] = useState(0);

  // Garage Builder state (starts at 100 pts)
  const [draftName, setDraftName] = useState('');
  const [draftPlate, setDraftPlate] = useState('NEON-86');
  const [draftType, setDraftType] = useState(DYNO_SILHOUETTES[0]);
  const [draftStats, setDraftStats] = useState({ boost: 22, grip: 20, drift: 20, neon: 20, chaos: 18 });
  const [builderMsg, setBuilderMsg] = useState('');
  const [builderErr, setBuilderErr] = useState('');

  const playerTop = match.playerDeck[0] || null;
  const botTop = match.botDeck[0] || null;
  const isBotTurn = match.turn === 'bot' && !match.winner;

  const runRound = (statKey) => {
    if (match.winner) return;
    const next = playDynoRound(match, statKey);
    setMatch(next);
    if (next.winner === 'player') setWins((w) => w + 1);
  };

  const handleBotCall = () => {
    if (!botTop || match.winner) return;
    runRound(chooseBotStat(botTop));
  };

  const handleNewMatch = (cards = allCards) => {
    setMatch(createDynoMatch(cards));
  };

  const usedPts = statTotal(draftStats);
  const remainingPts = DYNO_STAT_BUDGET - usedPts;

  const adjustStat = (key, delta) => {
    setBuilderMsg('');
    setBuilderErr('');
    setDraftStats((prev) => {
      const cur = prev[key];
      const nextVal = cur + delta;
      if (nextVal < DYNO_STAT_MIN || nextVal > DYNO_STAT_MAX) return prev;
      const nextSum = statTotal({ ...prev, [key]: nextVal });
      if (nextSum > DYNO_STAT_BUDGET) return prev;
      return { ...prev, [key]: nextVal };
    });
  };

  const handleSaveCard = (e) => {
    e.preventDefault();
    setBuilderMsg('');
    setBuilderErr('');
    const card = {
      id: `custom-${draftName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
      name: draftName.trim(),
      type: draftType,
      plate: draftPlate.trim().toUpperCase(),
      accent: 'cyan',
      stats: { ...draftStats }
    };
    const check = validateDynoCard(card);
    if (!check.ok) {
      setBuilderErr(check.error);
      return;
    }
    const res = saveCustomDynoCard(card);
    if (!res.ok) {
      setBuilderErr(res.error);
      return;
    }
    setCustomCards(res.cards);
    const updatedDeck = [...DYNO_STARTER_CARDS, ...res.cards];
    setMatch(createDynoMatch(updatedDeck));
    setDraftName('');
    setBuilderMsg(`Added ${card.name} to your solo garage deck!`);
  };

  const handleDeleteCard = (id) => {
    const next = deleteCustomDynoCard(id);
    setCustomCards(next);
    setMatch(createDynoMatch([...DYNO_STARTER_CARDS, ...next]));
    setBuilderErr('');
    setBuilderMsg('Car removed from your garage.');
  };

  const last = match.lastRound;

  return (
    <div className="tm-dyno-page" data-testid="dyno-duel-game">
      <main className="tm-dyno-shell">
        <div className="tm-dyno-topbar">
          <a href="/games" className="tm-dyno-back">
            ← Arcade Lobby
          </a>
          <div className="tm-dyno-tabs" role="tablist" aria-label="Neon Dyno Duel sections">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'duel'}
              className={`tm-dyno-tab ${tab === 'duel' ? 'is-on' : ''}`}
              onClick={() => setTab('duel')}
            >
              Dyno Duel
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'builder'}
              className={`tm-dyno-tab ${tab === 'builder' ? 'is-on' : ''}`}
              onClick={() => setTab('builder')}
            >
              Garage Builder ({customCards.length})
            </button>
          </div>
        </div>

        <header className="tm-dyno-hero">
          <div>
            <h1>Neon Dyno Duel</h1>
            <p>Solo fictional car stat clashes against CPU Rival. Every car balances to 100 dyno points.</p>
          </div>
          <button type="button" className="tm-dyno-btn" onClick={() => handleNewMatch()}>
            New Match
          </button>
        </header>

        {tab === 'duel' ? (
          <>
            <div className="tm-dyno-scoreboard">
              <span>You: {match.playerDeck.length} cards</span>
              <span>Round {match.round} • Wins: {wins}</span>
              {match.pot.length > 0 && <span className="tm-dyno-pot">Tie Pot: {match.pot.length}</span>}
              <span>CPU Rival: {match.botDeck.length} cards</span>
            </div>

            <div className="tm-dyno-banner" role="status">
              <p>
                {match.winner === 'player'
                  ? 'You swept the CPU Rival garage!'
                  : match.winner === 'bot'
                    ? 'CPU Rival took every card — hit Rematch to run it back.'
                    : match.winner === 'draw'
                      ? 'Dead heat! Both garages ran empty on the same tie.'
                      : last
                        ? `Round ${last.round}: ${last.statKey.toUpperCase()} — You ${last.pVal} vs CPU ${last.bVal} (${
                            last.outcome === 'player'
                              ? `You won ${last.potClaimed} cards`
                              : last.outcome === 'bot'
                                ? `CPU won ${last.potClaimed} cards`
                                : 'Tie! Cards go to pot'
                          }).`
                        : 'Your call — tap any stat on your card to challenge CPU Rival.'}
              </p>
              {isBotTurn && (
                <button
                  type="button"
                  className="tm-dyno-btn is-primary"
                  onClick={handleBotCall}
                  data-testid="dyno-bot-call-btn"
                >
                  Let CPU Call Stat
                </button>
              )}
              {match.winner && (
                <button type="button" className="tm-dyno-btn is-primary" onClick={() => handleNewMatch()}>
                  Rematch
                </button>
              )}
            </div>

            <div className="tm-dyno-arena">
              {playerTop ? (
                <article className="tm-dyno-card" aria-label="Your top car">
                  <div className="tm-dyno-card-head">
                    <div>
                      <span className="tm-dyno-owner">Your Ride</span>
                      <h2 className="tm-dyno-car-name">{playerTop.name}</h2>
                    </div>
                    <span className="tm-dyno-plate">{playerTop.plate}</span>
                  </div>
                  <div className="tm-dyno-art-box">
                    <CarSilhouetteSvg type={playerTop.type} accent={playerTop.accent} />
                    <span className="tm-dyno-type-tag">{playerTop.type} • 100 pts</span>
                  </div>
                  <div className="tm-dyno-stats">
                    {DYNO_STATS.map((s) => {
                      const val = playerTop.stats[s.key];
                      return (
                        <button
                          key={s.key}
                          type="button"
                          className={`tm-dyno-stat-btn ${last?.statKey === s.key ? 'is-picked' : ''}`}
                          disabled={isBotTurn || Boolean(match.winner)}
                          onClick={() => runRound(s.key)}
                          data-testid={`dyno-stat-${s.key}`}
                        >
                          <span>{s.label}</span>
                          <span className="tm-dyno-bar-track">
                            <span
                              className="tm-dyno-bar-fill"
                              style={{ width: `${Math.round((val / DYNO_STAT_MAX) * 100)}%` }}
                            />
                          </span>
                          <span className="tm-dyno-stat-val">{val}</span>
                        </button>
                      );
                    })}
                  </div>
                </article>
              ) : null}

              {match.winner && last?.bCard ? (
                <article className="tm-dyno-card is-bot" aria-label="Last CPU car">
                  <div className="tm-dyno-card-head">
                    <div>
                      <span className="tm-dyno-owner">CPU Last Card</span>
                      <h2 className="tm-dyno-car-name">{last.bCard.name}</h2>
                    </div>
                    <span className="tm-dyno-plate">{last.bCard.plate}</span>
                  </div>
                  <div className="tm-dyno-art-box">
                    <CarSilhouetteSvg type={last.bCard.type} accent={last.bCard.accent} />
                    <span className="tm-dyno-type-tag">{last.bCard.type} • 100 pts</span>
                  </div>
                </article>
              ) : (
                <article className="tm-dyno-card is-bot is-hidden" aria-label="CPU Rival top card">
                  <span className="tm-dyno-owner">CPU Rival Deck</span>
                  <h2 className="tm-dyno-car-name">{match.botDeck.length} Cards Face-Down</h2>
                  <p className="tm-dyno-type-tag">
                    {isBotTurn ? 'CPU Rival picks a stat when you tap Let CPU Call Stat.' : 'Pick a stat to reveal CPU Rival’s card.'}
                  </p>
                  {last?.bCard && (
                    <p className="tm-dyno-type-tag">
                      Last CPU ride: {last.bCard.name} ({last.statKey}: {last.bVal})
                    </p>
                  )}
                </article>
              )}
            </div>
          </>
        ) : (
          <form className="tm-dyno-builder" onSubmit={handleSaveCard} data-testid="dyno-builder-form">
            <div className="tm-dyno-builder-row">
              <label className="tm-dyno-field">
                Car Name (fictional only)
                <input
                  type="text"
                  value={draftName}
                  maxLength={28}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="Turbo Cassette GT"
                />
              </label>
              <label className="tm-dyno-field">
                Neon Plate (2–8 chars)
                <input
                  type="text"
                  value={draftPlate}
                  maxLength={8}
                  onChange={(e) => setDraftPlate(e.target.value)}
                  placeholder="NEON-86"
                />
              </label>
            </div>

            <div className="tm-dyno-sil-grid" role="radiogroup" aria-label="Choose silhouette">
              {DYNO_SILHOUETTES.map((sil) => (
                <button
                  key={sil}
                  type="button"
                  role="radio"
                  aria-checked={draftType === sil}
                  className={`tm-dyno-sil-btn ${draftType === sil ? 'is-on' : ''}`}
                  onClick={() => setDraftType(sil)}
                >
                  {sil}
                </button>
              ))}
            </div>

            <div className={`tm-dyno-budget ${remainingPts === 0 ? 'is-full' : ''}`}>
              100-Point Dyno Budget: {usedPts}/100 used ({remainingPts} left)
            </div>

            <div className="tm-dyno-sliders">
              {DYNO_STATS.map((s) => {
                const val = draftStats[s.key];
                return (
                  <div key={s.key} className="tm-dyno-step-row">
                    <span>{s.label}</span>
                    <button
                      type="button"
                      className="tm-dyno-step-btn"
                      disabled={val <= DYNO_STAT_MIN}
                      onClick={() => adjustStat(s.key, -1)}
                      aria-label={`Decrease ${s.label}`}
                    >
                      −
                    </button>
                    <span className="tm-dyno-bar-track">
                      <span
                        className="tm-dyno-bar-fill"
                        style={{ width: `${Math.round((val / DYNO_STAT_MAX) * 100)}%` }}
                      />
                    </span>
                    <button
                      type="button"
                      className="tm-dyno-step-btn"
                      disabled={val >= DYNO_STAT_MAX || remainingPts <= 0}
                      onClick={() => adjustStat(s.key, 1)}
                      aria-label={`Increase ${s.label}`}
                    >
                      +
                    </button>
                    <span className="tm-dyno-stat-val">{val}</span>
                  </div>
                );
              })}
            </div>

            {customCards.length > 0 && (
              <ul className="tm-dyno-garage-list" aria-label="Your saved cars">
                {customCards.map((c) => (
                  <li key={c.id} className="tm-dyno-garage-item">
                    <span>
                      {c.name} ({c.plate})
                    </span>
                    <button
                      type="button"
                      className="tm-dyno-btn"
                      onClick={() => handleDeleteCard(c.id)}
                      aria-label={`Delete ${c.name}`}
                    >
                      Delete
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {builderErr && <p className="tm-dyno-msg is-err" role="alert">{builderErr}</p>}
            {builderMsg && <p className="tm-dyno-msg" role="status">{builderMsg}</p>}

            <button type="submit" className="tm-dyno-btn is-primary" disabled={remainingPts !== 0}>
              Add to Local Garage Deck
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
