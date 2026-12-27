import './utils/installStorageGuard.js'
import { StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import './index.css'
import App from './App.jsx'
import RootErrorBoundary from './components/RootErrorBoundary.jsx'
import lazyWithRetry from './utils/lazyWithRetry.js'
import { initAnalytics } from './lib/analytics'
import { trackReturnVisitOnce } from './utils/analytics.js'

// Task 33.5, 33.11 & 33.15: moderator queue, legal pages, and daily caption Hall of Fame lazy-loaded.
// eslint-disable-next-line react-refresh/only-export-components
const ModerationPage = lazyWithRetry(() => import('./components/ModerationPage.jsx'))
// eslint-disable-next-line react-refresh/only-export-components
const PulseReportPage = lazyWithRetry(() => import('./components/PulseReportPage.jsx'))
// eslint-disable-next-line react-refresh/only-export-components
const AdminBattlesPage = lazyWithRetry(() => import('./components/AdminBattlesPage.jsx'))
// eslint-disable-next-line react-refresh/only-export-components
const AdminHousePage = lazyWithRetry(() => import('./components/AdminHousePage.jsx'))
// eslint-disable-next-line react-refresh/only-export-components
const AdminSocialKitPage = lazyWithRetry(() => import('./components/AdminSocialKitPage.jsx'))
// eslint-disable-next-line react-refresh/only-export-components
const LegalInfoPage = lazyWithRetry(() => import('./components/LegalInfoPage.jsx'))
// eslint-disable-next-line react-refresh/only-export-components
const HallOfFamePage = lazyWithRetry(() => import('./components/HallOfFamePage.jsx'))
// eslint-disable-next-line react-refresh/only-export-components
const YearInMemesPage = lazyWithRetry(() => import('./components/YearInMemesPage.jsx'))
// eslint-disable-next-line react-refresh/only-export-components
const ChristmasMemesPage = lazyWithRetry(() => import('./components/ChristmasMemesPage.jsx'))
// eslint-disable-next-line react-refresh/only-export-components
const XmasCardsPage = lazyWithRetry(() => import('./components/XmasCardsPage.jsx'))
// eslint-disable-next-line react-refresh/only-export-components
const TimeCapsulePage = lazyWithRetry(() => import('./components/TimeCapsule2026.jsx'))
// Card links (/c/<code>) carry the card text, so analytics only ever sees /c/:id.
// Card ids and Dyno Duel share links (?car=) never reach analytics.
const redactCardUrl = (e) => ({
  ...e,
  url: e.url.replace(/^(https?:\/\/[^/]+)?\/c\/[^?#]*/, '$1/c/:id').replace(/([?&])car=[^&#]*/, '$1car=:shared'),
})
const UiKitPage = import.meta.env.DEV ? lazyWithRetry(() => import('./components/UiKitPage.jsx')) : null
const pathname = typeof window !== 'undefined' ? window.location.pathname : '/'
// Owner-friendly aliases: /admin, /administrator, /moderator, /moderation, /administrator/moderator …
const isModerationRoute =
  /^\/(?:admin(?:istrator)?(?:\/(?:moderation|moderator|mod|queue))?|moderat(?:ion|or))\/?$/i.test(pathname)
const isPulseRoute = /^\/admin\/pulse\/?$/i.test(pathname)
const isBattleAdminRoute = /^\/admin\/battles\/?$/i.test(pathname)
const isSocialAdminRoute = /^\/admin\/social\/?$/i.test(pathname)
const isHouseAdminRoute = /^\/admin\/house\/?$/i.test(pathname)
const isLegalRoute = /^\/(?:rules|terms|privacy|takedown|contact)\/?$/i.test(pathname)
const isHallOfFameRoute = /^\/hall-of-fame\/?$/i.test(pathname)
const isYearInMemesRoute = /^\/year-in-memes\/?$/i.test(pathname)
const isTimeCapsuleRoute = /^\/time-capsule\/?$/i.test(pathname)
const isChristmasRoute = /^\/memes\/christmas\/?$/i.test(pathname)
const isCardsRoute = /^\/(?:cards\/christmas|c\/[A-Za-z0-9_-]+)\/?$/.test(pathname)
const isUiKitRoute = Boolean(import.meta.env.DEV && UiKitPage && /^\/__ui\/?$/i.test(pathname))

// Plan 1.3: the home page's static HTML portal is already lit when React takes over, so the
// React sign must not replay its power-on flicker.
if (typeof window !== 'undefined') {
  window.__TM_STATIC_PORTAL_SHOWN = Boolean(document.querySelector('[data-tm-static-portal]'))
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RootErrorBoundary>
    {isUiKitRoute ? (
      <Suspense fallback={<div style={{ minHeight: '100dvh', background: '#07060f' }} />}>
        <UiKitPage />
      </Suspense>
    ) : isModerationRoute ? (
      <Suspense fallback={<div style={{ minHeight: '100dvh', background: 'var(--tm-night-0)' }} />}>
        <ModerationPage />
      </Suspense>
    ) : isBattleAdminRoute ? (
      <Suspense fallback={<div style={{ minHeight: '100dvh', background: '#07060f' }} />}>
        <AdminBattlesPage />
      </Suspense>
    ) : isHouseAdminRoute ? (
      <Suspense fallback={<div style={{ minHeight: '100dvh', background: '#07060f' }} />}>
        <AdminHousePage />
      </Suspense>
    ) : isSocialAdminRoute ? (
      <Suspense fallback={<div style={{ minHeight: '100dvh', background: '#07060f' }} />}>
        <AdminSocialKitPage />
      </Suspense>
    ) : isPulseRoute ? (
      <Suspense fallback={<div style={{ minHeight: '100dvh', background: '#07060f' }} />}>
        <PulseReportPage />
      </Suspense>
    ) : isLegalRoute ? (
      <Suspense fallback={<div style={{ minHeight: '100dvh', background: 'var(--tm-night-0)' }} />}>
        <LegalInfoPage pathname={pathname} />
      </Suspense>
    ) : isHallOfFameRoute ? (
      <Suspense fallback={<div style={{ minHeight: '100dvh', background: 'var(--tm-night-0)' }} />}>
        <HallOfFamePage />
      </Suspense>
    ) : isYearInMemesRoute ? (
      <Suspense fallback={<div style={{ minHeight: '100dvh', background: 'var(--tm-night-0)' }} />}>
        <YearInMemesPage />
      </Suspense>
    ) : isTimeCapsuleRoute ? (
      <Suspense fallback={<div style={{ minHeight: '100dvh', background: 'var(--tm-night-0)' }} />}>
        <TimeCapsulePage />
      </Suspense>
    ) : isCardsRoute ? (
      <Suspense fallback={<div style={{ minHeight: '100dvh', background: 'var(--tm-night-0)' }} />}>
        <XmasCardsPage pathname={pathname} />
      </Suspense>
    ) : isChristmasRoute ? (
      <Suspense fallback={<div style={{ minHeight: '100dvh', background: 'var(--tm-night-0)' }} />}>
        <ChristmasMemesPage />
      </Suspense>
    ) : (
      <App />
    )}
    </RootErrorBoundary>
    {/* Vercel Web Analytics (page views, incl. SPA route changes) + Speed Insights. Production
        builds only: there they load same-origin from /_vercel/*, so the CSP needs no extra host.
        In dev they would load debug scripts from va.vercel-scripts.com instead. */}
    {import.meta.env.PROD && <Analytics beforeSend={redactCardUrl} />}
    {import.meta.env.PROD && <SpeedInsights sampleRate={0.5} />}
  </StrictMode>,
)

// Plan 1.4: analytics start after the first screen is up (never on the critical path).
if (typeof window !== 'undefined') {
  const startAnalytics = () => {
    initAnalytics()
    trackReturnVisitOnce()
  }
  if ('requestIdleCallback' in window) window.requestIdleCallback(startAnalytics, { timeout: 4000 })
  else window.setTimeout(startAnalytics, 2000)
}
