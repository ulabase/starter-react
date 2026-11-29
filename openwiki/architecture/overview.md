---
type: Architecture
title: Architecture Overview
description: How the Ulabase React starter is put together — a Vite/React 19 SPA with no server of its own, the main.tsx to RhAuthProvider boot chain, fragment token capture, config gating, the consents overlay, feature-flag gated routes, and environment.ts as the single source of flags shared with ulabase.setup.ts.
tags: [architecture, react, auth, routing, ulabase, consents]
verified:
  - by: openwiki/0.9.0
    at: 2026-11-29T16:21:10.871Z
sources:
  - id: openwiki-source-f8d10828394c4129061d5b0e
    resource: repo://index.html
  - id: openwiki-source-5093b074f16e0b77479219b2
    resource: repo://package-lock.json
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
  - id: openwiki-source-54631e6ebf1d3b815c4a5eed
    resource: repo://src/App.tsx
  - id: openwiki-source-a3fd7ec517783a7d5d8842d0
    resource: repo://src/consents-signal.ts
  - id: openwiki-source-9674080b0675d512256b80bc
    resource: repo://src/ConsentsGate.tsx
  - id: openwiki-source-eaae96b81373abab97667f4f
    resource: repo://src/environments/environment.ts
  - id: openwiki-source-440d3aa4e5dbdff8211c15e3
    resource: repo://src/just-signed-up.ts
  - id: openwiki-source-95bfccfd0c712f6e72040e0d
    resource: repo://src/main.tsx
  - id: openwiki-source-c9161dbd621f22e3073aa0a1
    resource: repo://src/pages/auth/login/Login.tsx
  - id: openwiki-source-d246777daf29ea6fdf9f8b53
    resource: repo://src/pages/shell/Shell.tsx
  - id: openwiki-source-99507e9e04f5f6ea89671cc7
    resource: repo://src/pages/welcome/Welcome.tsx
  - id: openwiki-source-07aa4341cebe71bfc8fd2890
    resource: repo://src/routes.tsx
  - id: openwiki-source-34f568b222540eb11aa44859
    resource: repo://ulabase.setup.ts
generated: { by: "openwiki/0.9.0", at: "2026-11-29T16:21:10.871Z" }
---

# Architecture Overview

This page explains how the application boots, authenticates users, routes requests, enforces consents acceptance, and gates unconfigured deployments. The starter is a client-only single-page app — Vite 8 and React 19, as pinned in `package.json`/`package-lock.json` — with no server of its own: accounts, teams and data live on the Ulabase service, and the browser calls that service directly. `@ulabase/kit-react` 0.17.x provides `RhAuthProvider`, `useAuth()` and the `AuthGuard`/`PublicGuard` route guards; `react-router-dom` 7 provides the router.

The whole chain is short: `main.tsx` mounts `RhAuthProvider` around `App`, which captures a fragment token and either shows the config screen or hands a feature-flag gated route tree to `ConsentsGate`, which in turn lets the router render the public pages or the signed-in `Shell`.

## Boot Chain

The following diagram shows the startup sequence from `main.tsx` through to the first route render, including the consents boundary at the service.

```mermaid
sequenceDiagram
    participant Main as main.tsx
    participant Kit as kit auth
    participant App as App.tsx
    participant Router as useRoutes
    participant Gate as ConsentsGate
    participant Sig as consents signal
    participant Svc as Ulabase service

    Main->>Kit: mount RhAuthProvider with apiBaseUrl and onError
    Kit->>App: mount
    App->>App: isValidApiBaseUrl on environment.apiUrl
    alt not a valid service address
        App-->>App: render ConfigPage with no routes
    else configured
        App->>App: consume fragment token and signup marker
        App->>Router: resolve the feature flag gated route tree
        App->>Gate: wrap the routed element
        Kit->>Svc: session restore via /users/me
        alt consents not accepted
            Svc-->>Kit: 451
            Kit->>Sig: consentsOnError raises the blocked flag
            Sig->>Gate: notification shows the acceptance overlay
        else session restored
            Svc-->>Kit: 200 with user and teams
        end
    end
```

Boot sequence from `main.tsx` through the auth provider, config check, routed tree and consents overlay, ending at the 451 boundary the service enforces.

## Component Tree

```
<StrictMode>
  <BrowserRouter>
    <RhAuthProvider config={{ apiBaseUrl, onError: consentsOnError }}>
      <App />                         ← fragment token capture + config gate
        ├── <ConfigPage />            ← if apiUrl is invalid (early return, routes emptied)
        └── <ConsentsGate>            ← wraps route output; shows overlay on 451
              └── useRoutes(routes)   ← React Router route tree
                    ├── Welcome (public) at '/' and at catch-all '*' → signed-in users go on to /home
                    ├── PublicGuard → Login / Signup / Verify / ForgotPassword / ResetPassword
                    ├── Accept (no guard) at 'auth/activate' and 'invitations/accept'
                    └── AuthGuard → Shell (authenticated frame, no path of its own)
                          └── <Outlet /> → Home / Teams / NewTeam / TeamDetail / Account
    </RhAuthProvider>
  </BrowserRouter>
</StrictMode>
```

The entrypoint is `src/main.tsx`, which renders `<RhAuthProvider>` from `@ulabase/kit-react` (0.17.x) wrapping the entire app. The provider's `config.onError` is set to `consentsOnError` so that 451 responses raise the consents blocked flag. The provider manages auth state (user, teams, tokens) and exposes it via the [`useAuth()` hook](../domain/auth-and-teams.md).

The stack this runs on, as resolved in `package-lock.json`: `@ulabase/kit-react` 0.17.0 (which depends on `@ulabase/kit` 0.17.0), React and React DOM 19.3.1, `react-router-dom` 7.18.7, and Vite 8.4.0 with `@vitejs/plugin-react` 6.3.0.

## Auth Provider

`RhAuthProvider` receives `config={{ apiBaseUrl: environment.apiUrl, onError: consentsOnError }}` and provides:

### Properties

- **`auth.user`** — the authenticated user object (with `profile.name`, `profile.surname`, `_id`)
- **`auth.teams`** — array of `TeamMembership` objects (each with `id.$oid`, `name`, `role`, `active`)
- **`auth.isAuthenticated`** — boolean indicating whether the user is currently signed in

### Authentication

- **`auth.login(email, password)`** — email/password login
- **`auth.logout()`** — sign out
- **`auth.register({ teamName, firstName, lastName, email, password })`** — create account and default team
- **`auth.checkSession()`** — validate current session, returns user or null
- **`auth.forgotPassword(email)`** — request password reset email
- **`auth.resetPassword({ email, token, password })`** — set new password with reset token
- **`auth.verify(email, token)`** — verify email address, returns redirect URL

### Invitations

- **`auth.activate({ email, token, password })`** — activate new user from invitation
- **`auth.acceptInvite(token)`** — accept invitation for existing user
- **`auth.getInvitation(email, token)`** — fetch invitation details

### Team Management

- **`auth.loadTeams()`** — fetch team memberships, returns the updated array
- **`auth.switchTeam(teamId)`** — switch active team
- **`auth.createTeam(name)`** — create a new team
- **`auth.updateTeam({ name, description })`** — update team settings
- **`auth.deleteTeam()`** — delete the active team (owner only, no members remaining)
- **`auth.listTeamMembers()`** — list members of the active team
- **`auth.listInvitations()`** — list pending invitations for the active team
- **`auth.invite(email, role)`** — send team invitation
- **`auth.resendInvite(email)`** — resend a pending invitation
- **`auth.removeMember(email)`** — remove a member from the active team
- **`auth.updateMemberRole(email, role)`** — change a member's role

### User Profile

- **`auth.updateProfile({ firstName, lastName })`** — update user profile
- **`auth.changePassword(currentPassword, newPassword)`** — change password

### Consents

- **`auth.acceptConsents()`** — record acceptance of the current Terms of Service and Privacy Policy (the versions and timestamp are stamped server-side)

### Data Access

- **`auth.api(path)`** — authenticated `fetch` wrapper; attaches the bearer token automatically and rejects non-2xx responses as `ApiError({ status, message })`. Use this for your app's own collections — see [Auth & Teams](../domain/auth-and-teams.md#reading-your-own-data).

Token management (`setToken`, `scheduleRefresh`) is also provided by the kit and is called during [fragment token capture](#fragment-token-capture).

All of this is kit behavior, not starter code: the pages only call the `useAuth()` surface and implement no auth logic of their own.

## Fragment Token Capture

After an OAuth redirect, the auth provider returns the access token in the URL **fragment** (`#access_token=...`). `App.tsx` calls `consumeFragmentToken()` on mount:

1. Reads `window.location.hash`
2. Extracts `access_token` from the fragment parameters
3. Calls `setToken(accessToken)` and `scheduleRefresh({ apiBaseUrl })`
4. Also checks for `?flow=signup` query param and sets the `justSignedUp` flag (via `src/just-signed-up.ts`)
5. Cleans the URL with `history.replaceState` — the fragment and the `flow` parameter are dropped, any other query string is kept

This runs once on app load, inside a `useEffect` with an empty dependency array, and only when the API URL is configured.

## Config Gating

`App.tsx` validates `environment.apiUrl` with `isValidApiBaseUrl()` from the kit. If the URL is not a valid Ulabase service address:

- The routes array passed to `useRoutes()` is replaced with `[]`, so nothing can match
- A `<ConfigPage>` is rendered instead of the route tree (and therefore instead of `ConsentsGate`)
- An error is logged to the console
- The app is effectively locked until `apiUrl` is fixed

This prevents confusing failures when someone clones the repo but forgets to configure the service URL.

## Consents Gate

A server-side Guards rule on the Ulabase service blocks every request from a user who has not accepted the current Terms of Service and Privacy Policy, responding with HTTP `451`. Because `/users/me` is among those requests, session restoration trips the gate on first load — there is nothing to probe separately.

### consents-signal (pub/sub)

`src/consents-signal.ts` is a module-level pub/sub that translates 451 errors into a `blocked` flag:

- **`consentsOnError`** — passed as `config.onError` to `RhAuthProvider`; when it receives an `ApiError` with `status === 451`, it calls `setBlocked(true)`.
- **`setBlocked(next)`** — updates the module-level boolean and notifies all listeners.
- **`subscribe(listener)`** — registers a callback; returns an unsubscribe function.
- **`isBlocked()`** — reads the current flag.

Because session restoration errors are absorbed by the provider, `consentsOnError` is the only place that distinguishes "blocked by consents" from "not signed in."

### ConsentsGate component

`ConsentsGate` (`src/ConsentsGate.tsx`) sits above the router in the component tree — that placement is the point. A blocked user has no valid session (the session check itself is refused), so `AuthGuard` would bounce them to login and they would never see an acceptance screen.

On mount, it subscribes to `consents-signal`. When `blocked` is `true`, it replaces the entire app with an overlay presenting:

1. Checkboxes for Terms of Service and Privacy Policy
2. An "I accept" button that calls `auth.acceptConsents()`, then branches based on the current URL:
   - If the user is on an `/auth` page (e.g. `/auth/login`), the gate redirects to `/` via `window.location.assign('/')` — the login itself was refused with 451, so the app must restart from its home
   - Otherwise, it calls `auth.checkSession()` to reload the session with a fresh token and clears the blocked flag
3. A "Sign out" button that clears the blocked flag and calls `auth.logout()`

The overlay is user experience, not enforcement: removing it with devtools does not bypass the server rule. Bumping document versions in the Guards rule requires no client change — the server decides what is being accepted.

## Routing Strategy

Routes are defined in `src/routes.tsx` using React Router's `RouteObject[]` array with `useRoutes()`. Key design decisions:

### Lazy Loading

Every page component is imported with `lazy()` and wrapped in a `<Suspense fallback={null}>`. This produces one chunk per page:

```typescript
const Login = lazy(() => import('./pages/auth/login/Login'));
const Shell = lazy(() => import('./pages/shell/Shell'));
// ... etc
```

### Feature-Flag Gating

Routes are conditionally included in the array based on [feature flags](../domain/auth-and-teams.md#feature-flags) from `src/environments/environment.ts`:

```typescript
const { emailRegistration, passwordReset, oauthLogin, teamInvitations } = environment.features;

// Signup route only if email registration or OAuth is enabled
...(emailRegistration || oauthLogin ? [{ path: 'auth/signup', ... }] : []),
// Password reset routes only if passwordReset is enabled
...(passwordReset ? [{ path: 'auth/forgot-password', ... }, { path: 'auth/reset-password', ... }] : []),
// Invitation page, on both of its paths, only if teamInvitations is enabled
...(teamInvitations ? ['auth/activate', 'invitations/accept'].map(path => ({ path, ... })) : []),
```

A flag that is `false` removes both the route and the corresponding UI (links, buttons) from the app.

### Public and Signed-In Surfaces

The public first page is `Welcome`, served at `/` and at the catch-all `'*'`. It says what the app is and what service it runs on; a signed-in user who lands there is sent on to `/home`. The app itself lives in `Shell`, an `AuthGuard`-wrapped layout route with no path of its own — its children keep theirs:

| Path | Page |
|------|------|
| `home` | Home |
| `teams` | Teams |
| `teams/new` | NewTeam |
| `teams/:id` | TeamDetail |
| `account` | Account |

The invitation `Accept` page is registered at both `auth/activate` (the link the service emails a new user) and `invitations/accept` (the link for an existing user). Neither path has a guard, because the invitee may be signed out or not have an account yet.

### Route Guards

| Guard | Behavior |
|-------|----------|
| `PublicGuard` | Renders children only when the user is **not** authenticated; redirects to `/` if already logged in |
| `AuthGuard` | Renders children only when the user **is** authenticated; redirects to `/auth/login` if not |

## Environment and Service Setup

`src/environments/environment.ts` is the single place the app states its service address and feature flags:

- **`apiUrl`** — `VITE_API_URL` as Vite read it from the mode's env file (`.env.development` for `npm run dev`, `.env.production` for `npm run build`); empty shows the ConfigPage.
- **`features`** — `emailRegistration`, `passwordReset`, `oauthLogin`, `oauthProviders`, `teamInvitations`. These drive the route table and the UI, and are documented in [Auth & Teams](../domain/auth-and-teams.md#feature-flags).

The same module is the only place these are stated, and `ulabase.setup.ts` imports it and derives the service's toggles from it: `registration` and `verification` from `emailRegistration`, `password-reset` from `passwordReset`, `invitations` from `teamInvitations`, `oauth` from `oauthLogin`. Because the mapping is derivation rather than a second list kept in step by hand, the app's flags and the service's Features toggles cannot drift — turn a flag off in `environment.ts` and re-run the setup, and it goes off on the service too. This matters because a server feature that is off answers unauthenticated callers with `403`, which is exactly what a button rendered against a stale flag would hit.

The import works outside Vite on purpose: `environment.ts` dereferences `import.meta.env` behind an optional chain, so the module also loads in Node, where `ulabase.setup.ts` runs and `import.meta.env` does not exist.

`ulabase.setup.ts` is the service's configuration source of truth. Every step is a check and an apply, so a re-run against an already configured service writes nothing and reports each step satisfied, and `--dry-run` answers "what is this service missing?". The steps install the `accounts` feature, set branding, sync the derived feature flags and the frontend URLs into the accounts config, optionally install Google OAuth credentials, register the app origin on the origin allowlist, and finally the exported `appPointsAtService` writes the service's URL as `VITE_API_URL` into the run's `.env.<env>` file — which is what `environment.ts` reads. The full step list is in [Service Setup](../operations/service-setup.md).

## See Also

- [Auth & Teams](../domain/auth-and-teams.md) — detailed auth flows, team management, and feature flag definitions
- [Service Setup](../operations/service-setup.md) — how `ulabase.setup.ts` configures the service from the same feature flags
- [Operations & Runbook](../operations/runbook.md) — environment configuration, styling, and consents-gate operations
- [Quickstart](../quickstart.md) — get the app running against a service
- [Source Map](../source-map.md) — file-by-file inventory
