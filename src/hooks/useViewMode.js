import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { sfx } from '../utils/soundEngine';
import { updateDynamicSeo } from '../utils/seoEngine';
import {
  resolveRouteFromLocation,
  getCanonicalPathForState,
  normalizeRoutePath,
  casinoSafeViewMode
} from '../data/seoRoutes';
import { recordRecentArcadeGame } from '../data/arcadeGamesCatalog';
import {
  trackMemeViewed,
  trackGameStarted,
  pulse,
  pulseTimer,
  trackFeatureUseOnce,
  trackClientError
} from '../utils/analytics';
import { getDeviceProfileSnapshot } from '../utils/deviceProfile';
import { recordLocalMemeView } from '../utils/notifications';
import { isJuiceDisabled } from '../utils/juice';

const FIXED_ARCADE_GAMES = [
  'snowball',
  'stackdrop',
  'dyno',
  'forehead',
  'blackjack',
  'poker',
  'thousand',
  'roulette',
  'pusher',
  'slots',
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
  'crush',
  'pinball',
  'stocks',
  'derby',
  'guess',
  'eightball',
  'hilow',
  'bingo'
];

const TRACKED_GAMES = new Set([
  ...FIXED_ARCADE_GAMES,
  'battle',
  'swipe'
]);

export function isTouchDeviceDefault() {
  if (typeof window === 'undefined') return false;
  const profile = getDeviceProfileSnapshot();
  if (profile?.isTouch) return true;
  if (window.matchMedia?.('(pointer: coarse)').matches) return true;
  return /iPhone|iPod|iPad|Android/i.test(navigator.userAgent || '');
}

/**
 * Manages active viewMode, URL path routing, modal stack, and popstate navigation.
 */
export function useViewMode() {
  const [initialRoute] = useState(() =>
    typeof window !== 'undefined'
      ? resolveRouteFromLocation(
          window.location.pathname,
          window.location.search,
          isTouchDeviceDefault()
        )
      : {
          matchedPath: '/',
          isDedicatedLanding: false,
          viewMode: 'feed',
          category: 'all',
          searchQuery: '',
          showStudio: false,
          forgeIntent: null,
          extrasDrawerOpen: false,
          extrasFocus: null,
          bossKeyActive: false,
          prankDisguise: null,
          surpriseOpen: false,
          theaterMemeId: null
        }
  );

  const [category, setCategory] = useState(initialRoute.category);
  const [viewMode, setViewModeRaw] = useState(initialRoute.viewMode);
  // instant: skip the view transition when category/search/saved change in the same step. The transition
  // applies the mode late, and Today would render (and push '/') in between.
  const setViewMode = useCallback((requestedMode, { instant = false } = {}) => {
    const nextMode = casinoSafeViewMode(requestedMode);
    if (
      !instant &&
      typeof document !== 'undefined' &&
      typeof document.startViewTransition === 'function' &&
      !isJuiceDisabled()
    ) {
      document.startViewTransition(() => setViewModeRaw(nextMode));
      return;
    }
    setViewModeRaw(nextMode);
  }, []);
  const [creatorHandle, setCreatorHandle] = useState(initialRoute.creatorHandle || null);
  const [templateSlug, setTemplateSlug] = useState(initialRoute.templateSlug || null);
  const [searchQuery, setSearchQuery] = useState(initialRoute.searchQuery);
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [sortBy, setSortBy] = useState('hot');
  const [topWindow, setTopWindow] = useState('all');

  const [showStudio, setShowStudio] = useState(initialRoute.showStudio);
  const [forgeIntent, setForgeIntent] = useState(initialRoute.forgeIntent);
  const [extrasDrawerOpen, setExtrasDrawerOpen] = useState(initialRoute.extrasDrawerOpen);
  const [extrasFocus, setExtrasFocus] = useState(initialRoute.extrasFocus);
  const [bossKeyActive, setBossKeyActive] = useState(initialRoute.bossKeyActive);
  const [prankDisguise, setPrankDisguise] = useState(initialRoute.prankDisguise);
  const [surpriseOpen, setSurpriseOpen] = useState(initialRoute.surpriseOpen);
  const [theaterMemeId, setTheaterMemeId] = useState(initialRoute.theaterMemeId);
  const [openedFromShareLink, setOpenedFromShareLink] = useState(
    Boolean(initialRoute.theaterMemeId)
  );
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showRewardsModal, setShowRewardsModal] = useState(false);
  const [rewardsInitialTab, setRewardsInitialTab] = useState('vault');
  const [profileUsername, setProfileUsername] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [battleId, setBattleId] = useState(initialRoute.battleId || null);
  const [battleEntryId, setBattleEntryId] = useState(initialRoute.battleEntryId || null);
  const [battleModalOpen, setBattleModalOpen] = useState(Boolean(initialRoute.battleId));
  const [liveCelebrationData, setLiveCelebrationData] = useState(null);
  const [roastModalMeme, setRoastModalMeme] = useState(null);
  const [evolutionModalMeme, setEvolutionModalMeme] = useState(null);
  const [payphoneModalOpen, setPayphoneModalOpen] = useState(false);
  const [aiAssistantOpen, setAiAssistantOpen] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);
  // Phase 30: Do not gate first-time visitors behind a blocking boot dialog — land straight on memes!
  // Kept stateful so Extras / Settings can optionally replay the retro intro.
  const [showIntro, setShowIntro] = useState(false);

  const isFixedArcadeGame = FIXED_ARCADE_GAMES.includes(viewMode);

  const canonicalPath = useMemo(
    () =>
      getCanonicalPathForState({
        viewMode,
        category,
        creatorHandle,
        templateSlug,
        battleId,
        battleEntryId,
        showStudio,
        forgeIntent,
        extrasDrawerOpen,
        extrasFocus,
        bossKeyActive,
        prankDisguise,
        theaterMemeId
      }),
    [
      viewMode,
      category,
      creatorHandle,
      templateSlug,
      battleId,
      battleEntryId,
      showStudio,
      forgeIntent,
      extrasDrawerOpen,
      extrasFocus,
      bossKeyActive,
      prankDisguise,
      theaterMemeId
    ]
  );

  const openCreatorProfile = useCallback((rawHandle) => {
    const clean = String(rawHandle || '').trim().replace(/^@+/, '');
    if (!clean) return;
    sfx.playToggle();
    setCreatorHandle(clean);
    setViewMode('creator');
    setProfileUsername(null);
    setTheaterMemeId(null);
    setShowStudio(false);
    setShowLeaderboard(false);
    setShowRewardsModal(false);
  }, [setViewMode]);

  /** Open the template library (no slug) or one template page. */
  const openTemplatePage = useCallback((slug = null) => {
    sfx.playToggle();
    setTemplateSlug(slug || null);
    setViewMode('templates');
    setTheaterMemeId(null);
    setShowStudio(false);
    setForgeIntent(null);
  }, [setViewMode]);

  const hasCanonicalSubpath = canonicalPath !== '/';

  const activeNavDepth =
    (!hasCanonicalSubpath && (viewMode !== 'feed' || searchQuery.trim() !== '') ? 1 : 0) +
    (theaterMemeId ? 1 : 0) +
    (showLeaderboard ? 1 : 0) +
    (showRewardsModal ? 1 : 0) +
    (roastModalMeme ? 1 : 0) +
    (profileUsername ? 1 : 0) +
    (evolutionModalMeme ? 1 : 0) +
    (showStudio && canonicalPath !== '/meme-generator' ? 1 : 0) +
    (showAuthModal ? 1 : 0) +
    (extrasDrawerOpen && canonicalPath !== '/meme-soundboard' ? 1 : 0);

  const handleOpenTheater = useCallback((meme) => {
    if (!meme) return;
    sfx.playToggle();
    trackMemeViewed(meme, 'theater');
    recordLocalMemeView(meme.id);
    setTheaterMemeId(meme.id);
    if (typeof window !== 'undefined' && window.history?.replaceState) {
      const url = new URL(window.location.href);
      url.searchParams.delete('meme');
      url.searchParams.set('m', String(meme.id));
      window.history.replaceState(window.history.state, '', url.toString());
    }
  }, []);

  const handleCloseTheater = useCallback(() => {
    setTheaterMemeId(null);
    setOpenedFromShareLink(false);
    if (typeof window !== 'undefined' && window.history?.replaceState) {
      const url = new URL(window.location.href);
      url.searchParams.delete('m');
      url.searchParams.delete('meme');
      if (/^\/m\/[^/?#]+/i.test(url.pathname)) {
        url.pathname = '/';
      }
      window.history.replaceState(window.history.state, '', url.toString());
    }
  }, []);

  const handleCloseBattle = useCallback(() => {
    setBattleModalOpen(false);
    setBattleId(null);
    setBattleEntryId(null);
    if (typeof window !== 'undefined' && window.history?.replaceState) {
      const url = new URL(window.location.href);
      if (/^\/battle\//i.test(url.pathname)) {
        url.pathname = '/';
        window.history.replaceState(window.history.state, '', url.toString());
      }
    }
  }, []);

  const closeAllModals = useCallback(() => {
    setShowStudio(false);
    setForgeIntent(null);
    setTheaterMemeId(null);
    setOpenedFromShareLink(false);
    setEvolutionModalMeme(null);
    setShowLeaderboard(false);
    setShowRewardsModal(false);
    setRewardsInitialTab('vault');
    setBattleModalOpen(false);
    setBattleId(null);
    setBattleEntryId(null);
    setLiveCelebrationData(null);
    setRoastModalMeme(null);
    setProfileUsername(null);
    setShowAuthModal(false);
    setExtrasDrawerOpen(false);
    setExtrasFocus(null);
    setBossKeyActive(false);
    setPrankDisguise(null);
    setShowInstallModal(false);
    if (typeof window !== 'undefined' && window.history?.replaceState) {
      const url = new URL(window.location.href);
      let changed = false;
      if (url.searchParams.has('m') || url.searchParams.has('meme')) {
        url.searchParams.delete('m');
        url.searchParams.delete('meme');
        changed = true;
      }
      if (/^\/(?:m|battle)\/[^/?#]+/i.test(url.pathname)) {
        url.pathname = '/';
        changed = true;
      }
      if (changed) {
        window.history.replaceState(window.history.state, '', url.toString());
      }
    }
  }, []);

  const handleNavigateBack = useCallback(() => {
    sfx.playToggle();
    if (bossKeyActive) {
      setBossKeyActive(false);
      setPrankDisguise(null);
    } else if (extrasDrawerOpen) {
      setExtrasDrawerOpen(false);
      setExtrasFocus(null);
    } else if (showInstallModal) {
      setShowInstallModal(false);
    } else if (showAuthModal) {
      setShowAuthModal(false);
    } else if (roastModalMeme) {
      setRoastModalMeme(null);
    } else if (liveCelebrationData) {
      setLiveCelebrationData(null);
    } else if (battleModalOpen) {
      handleCloseBattle();
    } else if (showRewardsModal) {
      setShowRewardsModal(false);
    } else if (evolutionModalMeme) {
      setEvolutionModalMeme(null);
    } else if (profileUsername) {
      setProfileUsername(null);
    } else if (showLeaderboard) {
      setShowLeaderboard(false);
    } else if (showStudio) {
      setShowStudio(false);
      setForgeIntent(null);
    } else if (theaterMemeId) {
      handleCloseTheater();
    } else if (viewMode !== 'feed' || category !== 'all' || searchQuery.trim() !== '' || showSavedOnly) {
      setCategory('all');
      setSearchQuery('');
      setShowSavedOnly(false);
      setViewMode('feed', { instant: true });
    }
  }, [
    bossKeyActive,
    extrasDrawerOpen,
    showInstallModal,
    showAuthModal,
    roastModalMeme,
    liveCelebrationData,
    battleModalOpen,
    handleCloseBattle,
    showRewardsModal,
    evolutionModalMeme,
    profileUsername,
    showLeaderboard,
    showStudio,
    theaterMemeId,
    handleCloseTheater,
    setViewMode,
    viewMode,
    category,
    searchQuery,
    showSavedOnly
  ]);

  return {
    initialRoute,
    category,
    creatorHandle,
    setCreatorHandle,
    openCreatorProfile,
    templateSlug,
    setTemplateSlug,
    openTemplatePage,
    setCategory,
    viewMode,
    setViewMode,
    searchQuery,
    setSearchQuery,
    showSavedOnly,
    setShowSavedOnly,
    sortBy,
    setSortBy,
    topWindow,
    setTopWindow,
    showStudio,
    setShowStudio,
    forgeIntent,
    setForgeIntent,
    extrasDrawerOpen,
    setExtrasDrawerOpen,
    extrasFocus,
    setExtrasFocus,
    bossKeyActive,
    setBossKeyActive,
    prankDisguise,
    setPrankDisguise,
    surpriseOpen,
    setSurpriseOpen,
    theaterMemeId,
    setTheaterMemeId,
    openedFromShareLink,
    setOpenedFromShareLink,
    showLeaderboard,
    setShowLeaderboard,
    showRewardsModal,
    setShowRewardsModal,
    rewardsInitialTab,
    setRewardsInitialTab,
    profileUsername,
    setProfileUsername,
    showAuthModal,
    setShowAuthModal,
    battleId,
    setBattleId,
    battleEntryId,
    setBattleEntryId,
    battleModalOpen,
    setBattleModalOpen,
    handleCloseBattle,
    liveCelebrationData,
    setLiveCelebrationData,
    roastModalMeme,
    setRoastModalMeme,
    evolutionModalMeme,
    setEvolutionModalMeme,
    payphoneModalOpen,
    setPayphoneModalOpen,
    aiAssistantOpen,
    setAiAssistantOpen,
    showInstallModal,
    setShowInstallModal,
    showIntro,
    setShowIntro,
    canonicalPath,
    isFixedArcadeGame,
    hasCanonicalSubpath,
    activeNavDepth,
    handleOpenTheater,
    handleCloseTheater,
    closeAllModals,
    handleNavigateBack
  };
}

/**
 * Synchronizes URL paths, browser history, SEO metadata, analytics, and Boss Key shortcuts.
 */
export function useViewModeEffects({ router, theaterMeme, isAnyModalOpen }) {
  const {
    initialRoute,
    viewMode,
    creatorHandle,
    templateSlug,
    category,
    searchQuery,
    showStudio,
    forgeIntent,
    extrasDrawerOpen,
    extrasFocus,
    bossKeyActive,
    prankDisguise,
    theaterMemeId,
    openedFromShareLink,
    roastModalMeme,
    showLeaderboard,
    showRewardsModal,
    battleModalOpen,
    battleId,
    battleEntryId,
    aiAssistantOpen,
    canonicalPath,
    isFixedArcadeGame,
    activeNavDepth,
    handleNavigateBack,
    setCategory,
    setCreatorHandle,
    setTemplateSlug,
    setViewMode,
    setSearchQuery,
    setShowSavedOnly,
    setShowStudio,
    setForgeIntent,
    setExtrasDrawerOpen,
    setExtrasFocus,
    setBossKeyActive,
    setPrankDisguise,
    setSurpriseOpen,
    setTheaterMemeId,
    setBattleId,
    setBattleEntryId,
    setBattleModalOpen
  } = router;

  useEffect(() => {
    if (openedFromShareLink && theaterMeme) {
      trackMemeViewed(theaterMeme, 'share_link');
    }
  }, [openedFromShareLink, theaterMeme]);

  useEffect(() => {
    updateDynamicSeo({
      activeMeme: theaterMeme || roastModalMeme,
      theaterMemeId,
      category,
      viewMode,
      creatorHandle,
      templateSlug,
      showStudio,
      forgeIntent,
      extrasDrawerOpen,
      extrasFocus,
      bossKeyActive,
      prankDisguise,
      battleId,
      battleEntryId
    });
  }, [
    theaterMeme,
    theaterMemeId,
    roastModalMeme,
    category,
    viewMode,
    creatorHandle,
    templateSlug,
    showStudio,
    forgeIntent,
    extrasDrawerOpen,
    extrasFocus,
    bossKeyActive,
    prankDisguise,
    battleId,
    battleEntryId
  ]);

  const prevTrackedGameRef = useRef(null);
  useEffect(() => {
    if (TRACKED_GAMES.has(viewMode)) {
      recordRecentArcadeGame(viewMode);
      if (prevTrackedGameRef.current !== viewMode) {
        prevTrackedGameRef.current = viewMode;
        trackGameStarted(viewMode, isFixedArcadeGame ? 'arcade_cabinet' : 'interactive_mode');
      }
    } else {
      prevTrackedGameRef.current = null;
    }
  }, [viewMode, isFixedArcadeGame]);

  const historyDepthRef = useRef(0);
  const lastSyncedPathRef = useRef(initialRoute.matchedPath || '/');
  const hasMountedPathSyncRef = useRef(false);
  const skipNextPushRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.history?.replaceState) return;
    if (theaterMemeId || battleId) return;

    const url = new URL(window.location.href);
    const currentNorm = normalizeRoutePath(url.pathname);
    const hadLegacyParams = url.searchParams.has('mode') || url.searchParams.has('category');
    url.searchParams.delete('mode');
    url.searchParams.delete('category');
    if (searchQuery.trim()) {
      url.searchParams.set('q', searchQuery.trim());
    } else {
      url.searchParams.delete('q');
    }

    if (canonicalPath.toLowerCase() !== currentNorm) {
      url.pathname = canonicalPath;
      const useReplace =
        !hasMountedPathSyncRef.current || skipNextPushRef.current || hadLegacyParams;
      if (useReplace) {
        window.history.replaceState(window.history.state, '', url.toString());
      } else {
        window.history.pushState({ tmCanonicalPath: canonicalPath }, '', url.toString());
      }
    } else if (hadLegacyParams || url.search !== window.location.search) {
      window.history.replaceState(window.history.state, '', url.toString());
    }

    hasMountedPathSyncRef.current = true;
    skipNextPushRef.current = false;
    lastSyncedPathRef.current = canonicalPath;
  }, [canonicalPath, searchQuery, theaterMemeId, battleId]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.history?.pushState) return;
    while (historyDepthRef.current < activeNavDepth) {
      historyDepthRef.current += 1;
      const url = new URL(window.location.href);
      window.history.pushState({ tmArcadeDepth: historyDepthRef.current }, '', url.toString());
    }
  }, [activeNavDepth]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onPopState = () => {
      const nextNorm = normalizeRoutePath(window.location.pathname);
      if (nextNorm !== lastSyncedPathRef.current) {
        skipNextPushRef.current = true;
        const resolved = resolveRouteFromLocation(
          window.location.pathname,
          window.location.search,
          isTouchDeviceDefault()
        );
        lastSyncedPathRef.current = resolved.matchedPath;
        setCategory(resolved.category);
        setCreatorHandle(resolved.creatorHandle || null);
        setTemplateSlug(resolved.templateSlug || null);
        setViewMode(resolved.viewMode, { instant: true });
        setSearchQuery(resolved.searchQuery);
        setShowSavedOnly(false);
        setShowStudio(resolved.showStudio);
        setForgeIntent(resolved.forgeIntent);
        setExtrasDrawerOpen(resolved.extrasDrawerOpen);
        setExtrasFocus(resolved.extrasFocus);
        setBossKeyActive(resolved.bossKeyActive);
        setPrankDisguise(resolved.prankDisguise);
        setSurpriseOpen(resolved.surpriseOpen);
        setTheaterMemeId(resolved.theaterMemeId);
        setBattleId(resolved.battleId || null);
        setBattleEntryId(resolved.battleEntryId || null);
        setBattleModalOpen(Boolean(resolved.battleId));
        return;
      }
      historyDepthRef.current = Math.max(0, historyDepthRef.current - 1);
      handleNavigateBack();
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [
    handleNavigateBack,
    setBossKeyActive,
    setCategory,
    setCreatorHandle,
    setTemplateSlug,
    setExtrasDrawerOpen,
    setExtrasFocus,
    setForgeIntent,
    setPrankDisguise,
    setSearchQuery,
    setShowSavedOnly,
    setShowStudio,
    setSurpriseOpen,
    setTheaterMemeId,
    setBattleId,
    setBattleEntryId,
    setBattleModalOpen,
    setViewMode
  ]);

  const prevViewModeRef = useRef(viewMode);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;
    const modeChanged = prevViewModeRef.current !== viewMode;
    let lockRafId = null;

    const resetScrollTop = () => {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };

    if (modeChanged) {
      prevViewModeRef.current = viewMode;
      // Always release overflow lock BEFORE resetting scroll so iOS Safari cannot freeze
      // a fixed arcade cabinet off-screen at the feed's previous scroll offset.
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
      resetScrollTop();
    }

    if (isAnyModalOpen || isFixedArcadeGame) {
      if (modeChanged || window.scrollY > 0 || document.documentElement.scrollTop > 0) {
        resetScrollTop();
      }
      lockRafId = window.requestAnimationFrame?.(() => {
        if (modeChanged) resetScrollTop();
        document.body.style.overflow = 'hidden';
        document.documentElement.style.overflow = 'hidden';
      });
    } else {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    }

    return () => {
      if (lockRafId != null && window.cancelAnimationFrame) {
        window.cancelAnimationFrame(lockRafId);
      }
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, [viewMode, isAnyModalOpen, isFixedArcadeGame]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && bossKeyActive) {
        setBossKeyActive(false);
        setPrankDisguise(null);
      } else if (e.key === 'B' && e.shiftKey && !['INPUT', 'TEXTAREA'].includes(e.target?.tagName)) {
        setPrankDisguise(null);
        setBossKeyActive((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bossKeyActive, setBossKeyActive, setPrankDisguise]);

  // Phase 35.1c: Pulse view, first_action, feed_depth, feature_use, and global client_error
  const lastPulseViewRef = useRef('');
  useEffect(() => {
    const key = `${viewMode}:${canonicalPath}`;
    if (lastPulseViewRef.current === key) return;
    lastPulseViewRef.current = key;
    pulse('view', { mode: viewMode });
  }, [viewMode, canonicalPath]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const loadTs = Date.now();
    let fired = false;
    const onFirst = (kind) => () => {
      if (fired) return;
      fired = true;
      pulse('first_action', { kind, ms_since_load: Math.max(0, Date.now() - loadTs) });
      window.removeEventListener('pointerdown', onTap);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll);
    };
    const onTap = onFirst('tap');
    const onKey = onFirst('key');
    const onScroll = onFirst('scroll');
    window.addEventListener('pointerdown', onTap, { once: true, passive: true });
    window.addEventListener('keydown', onKey, { once: true, passive: true });
    window.addEventListener('scroll', onScroll, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', onTap);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onErr = (event) => {
      trackClientError('window', event?.error || event?.message || 'Script error');
    };
    const onRej = (event) => {
      trackClientError('promise', event?.reason || 'Unhandled rejection');
    };
    window.addEventListener('error', onErr);
    window.addEventListener('unhandledrejection', onRej);
    return () => {
      window.removeEventListener('error', onErr);
      window.removeEventListener('unhandledrejection', onRej);
    };
  }, []);

  useEffect(() => {
    if (!['feed', 'browse'].includes(viewMode) || typeof document === 'undefined') return undefined;
    const stopTimer = pulseTimer('feed_depth');
    const seenIds = new Set();
    let observer = null;
    const scanCards = () => {
      const cards = document.querySelectorAll('.tm-meme-card, [data-meme-id]');
      if (!observer) {
        cards.forEach((el, idx) => seenIds.add(el.getAttribute('data-meme-id') || String(idx)));
        return;
      }
      cards.forEach((el) => observer.observe(el));
    };
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              const id = entry.target.getAttribute('data-meme-id') || entry.target.id || `c_${seenIds.size}`;
              seenIds.add(id);
            }
          }
        },
        { threshold: 0.25 }
      );
    }
    scanCards();
    const interval = window.setInterval(scanCards, 2000);
    const flushFeed = () => stopTimer({ cards_seen: seenIds.size });
    window.addEventListener('pagehide', flushFeed);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('pagehide', flushFeed);
      observer?.disconnect();
      flushFeed();
    };
  }, [viewMode]);

  // The four tabs (27 Dec 2026 plan): which ones people open, once each per visit.
  // Shared memes and the meme maker open over the feed, so they don't count as a tab visit.
  const onTodayPage = viewMode === 'feed' && category === 'all' && !searchQuery;
  useEffect(() => {
    if (theaterMemeId || showStudio) return;
    const tab = onTodayPage ? 'today' : { feed: 'browse', browse: 'browse', reels: 'browse', lobby: 'play' }[viewMode];
    if (tab) trackFeatureUseOnce(`tab ${tab}`);
  }, [viewMode, onTodayPage, theaterMemeId, showStudio]);

  useEffect(() => {
    if (showStudio) pulse('forge_open', { mode: forgeIntent?.mode || 'create' });
  }, [showStudio, forgeIntent]);

  useEffect(() => {
    if (bossKeyActive || prankDisguise) trackFeatureUseOnce('boss key');
    if (showLeaderboard) trackFeatureUseOnce('leaderboard');
    if (showRewardsModal) trackFeatureUseOnce('rewards');
    if (battleModalOpen) trackFeatureUseOnce('caption battle');
    if (aiAssistantOpen) trackFeatureUseOnce('AI assistant');
    if (viewMode === 'eightball') trackFeatureUseOnce('8-ball');
    if (extrasDrawerOpen) {
      if (extrasFocus === 'radio') trackFeatureUseOnce('radio');
      else if (extrasFocus === 'pet') trackFeatureUseOnce('pet');
      else if (extrasFocus === 'soundboard') trackFeatureUseOnce('soundboard');
      else if (extrasFocus === 'delorean') trackFeatureUseOnce('DeLorean');
      else if (extrasFocus === 'icons') trackFeatureUseOnce('icons strip');
    }
  }, [
    bossKeyActive,
    prankDisguise,
    showLeaderboard,
    showRewardsModal,
    battleModalOpen,
    aiAssistantOpen,
    viewMode,
    extrasDrawerOpen,
    extrasFocus
  ]);
}
