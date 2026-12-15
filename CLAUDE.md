# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Schultracker: a German-language React PWA for school (Stundenplan, Hausaufgaben, Tests/Termine, Notizen, Projekte, "Bubble" sharing), built by and for Leopold N. Live at https://schultracker.vercel.app. The user is non-technical, speaks German (**reply in German**) and mostly uses the installed home-screen PWA on iPhone, also on iPad. Product context: `PRODUCT.md`, design system: `DESIGN.md`, setup and env vars: `README.md`, backlog: `TODO.md` (collected from the user's in-app Notizen; check items off, don't delete them).

## Commands

```bash
npm run dev       # Vite dev server
npm run build     # production build
npm run lint      # oxlint
npm run preview   # serve the production build
npx vercel --prod --yes   # deploy (frontend + api/)
```

There is no automated test suite. Node is pinned to 22.x.

- **`firestore.rules` is never deployed** by that command. After editing it, the user has to paste it into the Firebase Console (Firestore → Rules), otherwise the app runs against stale rules.
- The Vercel build can take a moment to become visible; verify a deploy by grepping the live JS bundle for something new.

## Versioning (user's rules)

`version` in `package.json` (also in `package-lock.json`), always shown as X.Y.Z. Minor for a new deploy, patch for a follow-up fix to the one just shipped, major only when the user says so. Every deploy gets a git commit and an entry at the top of `src/lib/changelog.js` (date, short German title, 1–5 plain bullets), shown under Einstellungen → "Was ist neu".

**Release rhythm (since 15.12.2026):** at most ONE normal (minor) update per day. Collect changes, bundle them into one release, and don't ship every small step as its own version. A patch (X.Y.Z+1) is only for a fix after testing the release. Never more than 3 changelog entries (blocks) carry the same date (user's rule, 15.12.2026): fold further changes into the existing ones as bullets or headings instead of adding blocks. Several same-day releases get merged into one changelog entry (headings via `{ heading: '…' }` items). The version numbers must not jump (never 4.19.3 straight to 4.20.2): keep the first entries (e.g. 4.20.0 and 4.20.1), fold later same-day changes into the last kept one, and set `package.json` to it (user's rule, 15.12.2026). Silent fixes (no version, no changelog entry) are fine when the user asks for it.

**Before publishing:** when the user says a topic is finished, do NOT deploy right away. First check `TODO.md` and the conversation for anything else planned for today, and decide how to number: a minor release (e.g. 4.20.0) may bundle several features, so collect them into one release and one changelog entry. Tell the user what is still open and ask whether to publish now or keep collecting. Ship only on their go-ahead.

## Architecture

Vite + React 19 + React Router 7 (`BrowserRouter`) + Tailwind v4 (tokens in `src/index.css`, no config file) + Framer Motion + Firebase Auth/Firestore + `vite-plugin-pwa` (`autoUpdate`) + Vercel functions in `api/`.

### Auth and routing

`App.jsx` wraps routes in `PublicOnlyRoute` / `OnboardingRoute` / `ProtectedRoute` (+ `AppLayout`). `AuthContext` exposes `user` and the live `profile` doc; gating uses `profile.onboardingComplete`.

- `completeOnboarding` sets `justOnboarded` *before* the Firestore write to win a race against the redirect. Don't reorder.
- Logout is confirm-gated: trigger it with `requestLogout()`, never `logout()` directly.

### Data model (Firestore)

- `users/{uid}`: profile (name, subjects, customColors, `design`, `schoolStart`, `schoolEnd.{Mo..Fr}`, `bubbleId`, share switches, `autoDeleteTests`, push default).
- `users/{uid}/…`: `schedule/{day-period}`, `breaks/{afterPeriod}`, `homework`, `tests`, `notes`, `projects`, `devices`, `bubbleState`. A new subcollection must be added to `SUBCOLLECTIONS` in `lib/deleteAccount.js`.
- `bubbles/{code}/…` (code = doc id, max 3 members): `homework`, `tests`, `projects`, `schedules/{uid}`.
- `meta/rollout`: version announced to everyone (only the admin e-mail may write).

Hooks: homework and tests go through `useSharedList` (wrapped by `useHomework` / `useTests`), which merges private and Bubble entries; `update`/`remove` take the item, not an id. Notes use `useCollection`, the schedule `useSchedule`, projects `useProjects`.

- Shared entries are edited for everyone, but done/deleted is per user (`bubbleState`). Project progress is the exception: it is shared.
- "Nur ich" homework lives in `users/{uid}/homework` with `onlyMe: true` and is excluded from the migrate-into-Bubble offer.
- Checked-off homework disappears the day after its due date; tests/Termine 2 days after their date (default on, `/einstellungen/tests`). Private ones are deleted, shared ones hidden.
- `tests` docs have `kind: 'test' | 'termin'` (missing = test). Only tests count for "Nächster Test".
- Handwriting is stored as `sketch: [{points}]` (Firestore rejects nested arrays; use the helpers exported by `SketchPad.jsx`).

### Bubble

Logic in `lib/bubble.js`, UI in `pages/Bubble.jsx` and `components/BubbleShare.jsx`. Schedule sharing is a one-time snapshot copy; importing replaces own lessons and breaks but keeps own `schoolStart`/`schoolEnd`. On leave, `settleProjects` runs first; the last member deletes the Bubble. Don't add `projects` to the blanket per-subcollection delete: its read rule is per document, so an unfiltered read fails with `permission-denied`. Project queries use two `where`s (`toAll`, `visibleTo`) for the same reason.

### Home

Phones have their own one-column layout (`original` default or `custom`; `PhoneHome.jsx`, `phoneWidgets.jsx`). From 768 px up there are three presets, stored per device in `lib/homeLayout.js`: `original` (classic, default), `new` and `custom` (the user's own). `HomeTour.jsx` introduces them once per account (`profile.homeTourSeen`). Data comes once from `lib/useHomeData.js`; widgets live in `components/home/widgets.jsx` (add new ones to `WIDGETS`) and `WidgetGrid.jsx` stacks them into columns using measured heights, so don't give widgets fixed heights. While the "Offene Aufgaben" widget is on the page, "Steht an" leaves homework out.

### Lesson times

Computed, not stored: `lib/periods.js` walks periods from `schoolStart` (default 07:50), 45 minutes each plus configured breaks. **`api/cron-notify.js` has its own copy of `computePeriods`**; change both. `schoolEnd.{day}` overrides "day is over" on Home and in the cron job.

### api/, PWA and iOS traps

- `vercel.json` rewrite must stay `/((?!api/).*)`, and `vite.config.js` needs `navigateFallbackDenylist: [/^\/api\//]`. Otherwise `/api/*` silently returns `index.html` (this broke push for weeks). Check a new route's actual output, a 200 proves nothing; browser navigations also need testing with the service worker active.
- Calendar export: iOS only offers import when Safari navigates to a real `text/calendar` response, hence the round trip through `/api/ics?data=…`. Blobs and the share sheet don't work.
- Push: `lib/push.js`, prefs per device in `devices/{id}`. cron-job.org calls `/api/cron-notify` every 15 minutes (`CRON_SECRET`, `FIREBASE_SERVICE_ACCOUNT`, `VITE_FIREBASE_VAPID_KEY`). Bubble events don't notify.
- Firestore uses `persistentLocalCache` (without it, listeners could hang on PWA cold start). "initializeFirestore() has already been called" under HMR is noise.

### Layout and navigation

Phones: flex column of height `var(--app-height, 100dvh)` with scrolling content and `BottomNav` docked in the flow. Wide screens: `SideNav` with a draggable glass strip (the user wants this on iPad), or the bottom bar if chosen per device (`lib/navStyle.js`). Use the **`desk:`** variant (wide *and* sidebar showing), not `md:`, for anything depending on which navigation is visible.

Learned on real devices; don't change without testing on one (emulators don't reproduce them):

- Never set `overflow-x: hidden` on `html`, `body` or `#root` (it turns `#root` into a broken scroll container). Use `overscroll-behavior-x: contain` on the element itself.
- The bottom nav is not `position: fixed`, and `--app-height` (set in `main.jsx`) is used because `dvh` under-reports.
- Remaining fixed elements offset with `top-[calc(env(safe-area-inset-top)+…)]`, not padding.
- The Stundenplan grid needs `touch-action: pan-x pan-y` and `touch-manipulation` on cells, or taps get lost.
- `SketchPad` ignores `touch` pointers (pen and mouse only) and tracks strokes per `pointerId`; the user chose reliability over finger drawing.

## UI conventions

- Don't await Firestore writes in the UI (they hang offline): pass them to `guard()` from `useFeedback()` and render `<ActionToast>`. Deletes use `removeWithUndo()` + `restore()`.
- Pages: `PageTransition` around content, `PageTitle` for headings; `Fab`, `Sheet`, toasts and full-screen overlays go *outside* `PageTransition` (its transform breaks `position: fixed`).
- New settings area: subpage under `/einstellungen/…` in a `SubPage`, plus a row in `Settings.jsx`.
- A device can override the account's design (`designOwn` in localStorage).
- Five designs via `data-design` on `<html>` (`lib/design.js`, `index.css`; default `glut`). Use the CSS variables, not fixed orange. `lagune` is light and remaps `--color-white` to dark ink, so use a literal `#fff` where something must stay white.
- Don't use the `text-base` class (the `--color-base` token makes the text background-coloured).
- Animations come in two tiers: big multi-second moments (intro, logout, delete, Bubble, update) and sub-second feedback. A timed overlay must run its timer once on mount and read `onDone` through a ref, or parent re-renders restart it.
- No Vibration API (unsupported on iOS, declined).

## Working with the user

- Verify in the Browser pane at 320–390 px (and iPad width for navigation). While the user is around and testing, a light check is enough; do a full pass when they say they're leaving.
- Standing test account: `claude-mobile-test49@ik.me` / `testpass123` (real Firebase project; keep it). Fresh accounts only for signup/onboarding tests, delete them afterwards. A local dev server writes to real data, and opening Home can auto-delete old tests.
- For visual changes, show them before deploying and build on the existing dark tile look.
- Data model, security rules or sharing changes need a short plan and sign-off first.
