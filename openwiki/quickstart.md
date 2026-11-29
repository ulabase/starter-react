---
type: Guide
title: Ulabase Starter — React Quickstart
description: Task-routing entry point for the Ulabase React starter. Covers what the app provides, the two first screens, how to run it with npx ulabase app new or the manual clone and setup path, key package versions, feature flags, the route map, and which wiki page to read next.
tags: [quickstart, react, ulabase, starter]
verified:
  - by: openwiki/0.9.0
    at: 2026-11-29T16:21:10.871Z
sources:
  - id: openwiki-source-5093b074f16e0b77479219b2
    resource: repo://package-lock.json
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
  - id: openwiki-source-a3fd7ec517783a7d5d8842d0
    resource: repo://src/consents-signal.ts
  - id: openwiki-source-eaae96b81373abab97667f4f
    resource: repo://src/environments/environment.ts
  - id: openwiki-source-218c8734c88d36610ad967a5
    resource: repo://src/pages/auth/oauth-buttons/OAuthButtons.tsx
  - id: openwiki-source-fe7b9566bc8a38c8c5fe27c8
    resource: repo://src/pages/home/Home.tsx
  - id: openwiki-source-25246136842acdbaf0ab42fd
    resource: repo://src/pages/invitations/accept/Accept.tsx
  - id: openwiki-source-d246777daf29ea6fdf9f8b53
    resource: repo://src/pages/shell/Shell.tsx
  - id: openwiki-source-1fbe522af6db54c1e9016bae
    resource: repo://src/pages/teams/new/NewTeam.tsx
  - id: openwiki-source-d5277d8efe8978259c7811b5
    resource: repo://src/pages/teams/Teams.tsx
  - id: openwiki-source-99507e9e04f5f6ea89671cc7
    resource: repo://src/pages/welcome/Welcome.tsx
  - id: openwiki-source-07aa4341cebe71bfc8fd2890
    resource: repo://src/routes.tsx
  - id: openwiki-source-c1d5327fe44e08cda82fcf83
    resource: repo://ulabase.setup.consents.ts
  - id: openwiki-source-34f568b222540eb11aa44859
    resource: repo://ulabase.setup.ts
generated: { by: "openwiki/0.9.0", at: "2026-11-29T16:21:10.871Z" }
---

# Ulabase Starter — React Quickstart

A React app with sign-up, login, Google and GitHub sign-in, email verification, password reset,
teams and invitations — working, not sketched. Clone it, point it at a free
[Ulabase](https://ulabase.com) service, and you have the boring half of an
application already done.

Works for multi-tenant SaaS (invitations, teams) and simpler apps (auth only).
There is no server of yours to write, deploy, or pay for.

## What's Included

- **Signup, login, logout** — email/password and OAuth sign-in (Google is provisioned by setup; the UI also knows GitHub)
- **Email verification, password reset**
- **Team invitations** — one page (`/auth/activate` for a new user, `/invitations/accept` for an existing one) branching into a new-user "set password" form (calls `auth.activate()`) or an existing-user "log in and accept" form
- **Teams** — list, create, and detail pages (members, invitations, settings); opening a team on `/teams` switches the active team via `auth.switchTeam()`
- **Consents gate** — optional and server-enforced: users must accept Terms of Service and Privacy Policy before using the app (status `451` from a Guards rule). Only `ulabase.setup.consents.ts` creates it; without that file the gate never turns on.
- **Authenticated shell** with placeholder for your app content
- **Lazy-loaded routes** with code splitting

## The two first screens

**The public Welcome page at `/`** ([src/pages/welcome/Welcome.tsx](../src/pages/welcome/Welcome.tsx)) is
what a signed-out visitor sees. It says what the app is, shows the Ulabase service it is connected
to (service id, address, and a live `/ping` status check), documents the docs MCP server at
`https://d0c5a1.ulabase.app/mcp` so a coding agent can read the Ulabase API while it changes the
app, and lists the "make it yours" steps. It is a placeholder for your own first page.

**The signed-in Home at `/home`** ([src/pages/home/Home.tsx](../src/pages/home/Home.tsx)) is the
post-sign-in screen inside the authenticated frame: a feature grid whose on/off badges come from
the current feature flags, and a "Fetch `/demo`" walkthrough of `auth.api()`. The make-it-yours
steps live on Welcome — Home carries no separate setup steps. Replace it with your content.

### Route map

Everything below is declared in [src/routes.tsx](../src/routes.tsx) and lazy-loaded with code
splitting. Flag-gated routes are registered only while their feature flag is on.

| Path (`src/routes.tsx`) | Screen | Guard and gating |
|-----|--------|------------------|
| `auth/login` | Login | `PublicGuard` |
| `auth/signup` | Signup | `PublicGuard`; registered when `emailRegistration` or `oauthLogin` |
| `auth/verify` | Verify | `PublicGuard`; registered when `emailRegistration` |
| `auth/forgot-password` | ForgotPassword | `PublicGuard`; registered when `passwordReset` |
| `auth/reset-password` | ResetPassword | `PublicGuard`; registered when `passwordReset` |
| `auth/activate` | Accept (invitation) | no guard — the invitee may be signed out or have no account yet; registered when `teamInvitations` |
| `invitations/accept` | the same Accept page | no guard; registered when `teamInvitations` |
| `/` | Welcome | a signed-in user who lands here is sent on to `home` |
| `home` | Home | `AuthGuard` → `Shell` |
| `teams` | Teams | `AuthGuard` → `Shell` |
| `teams/new` | NewTeam | `AuthGuard` → `Shell` |
| `teams/:id` | TeamDetail | `AuthGuard` → `Shell` |
| `account` | Account | `AuthGuard` → `Shell` |
| `*` (catch-all) | Welcome | — |

The signed-in screens are children of a pathless layout route: `AuthGuard` wraps `Shell`, and the
children keep their own paths.

## Quick Setup

Two paths, one app.

```mermaid
flowchart TD
    S["npx ulabase app new --name my-app --starter react"] --> R["npm run dev"]
    M1["Clone and npm install"] --> M2["Create a free Ulabase service"]
    M2 --> C{"Need consents gate?"}
    C -- No --> D["ulabase setup --srv srvId"]
    C -- Yes --> E["ulabase setup --srv srvId --file ulabase.setup.consents.ts"]
    D --> R
    E --> R
```

The short path and the manual path through the Ulabase CLI. Both are idempotent check-then-apply.

### Prerequisites

1. A **free Ulabase service** — [create one at ulabase.com](https://ulabase.com).
2. [Node.js](https://nodejs.org) 22.18 or later (it runs the TypeScript setup file).

### The short way

```bash
npx ulabase login --new-token
npx ulabase app new --name my-app --starter react
cd my-app
npm run dev
```

`app new` downloads this starter into the folder `my-app` and installs its packages. It asks which
of your services the app uses, sets that service up and writes its address into the app. No account
or no service yet? `npx ulabase signup` and `npx ulabase srv new` open the pages where you create
them.

### The manual way

The steps below do the same by hand.

#### 1. Clone and install

```bash
git clone https://github.com/ulabase/starter-react.git
cd starter-react
npm install
```

#### 2. Create a service

Create a **free service** at [ulabase.com](https://ulabase.com). Its id is the six characters at the
start of its URL: you give it to the setup below.

#### 3. Set the service up

The app needs things of its service: the accounts feature installed, sign-up and password reset
switched on, your origin allowed to call it. `ulabase` puts them there from a file in this repo, so
there is no console checklist to follow.

```bash
npm install -g ulabase
ulabase login                              # paste a token from ulabase.com
ulabase setup --srv <srvId>                # uses ulabase.setup.ts by default
```

The last step writes the service URL into `.env.development` (`VITE_API_URL`), the file `npm run dev`
reads, so the app talks to it when you start it. The production build reads `.env.production`:
`ulabase setup --srv <prodSrvId> --env production` writes the URL of your production service there.
One service address per environment; commit both files when you publish your app.

`<srvId>` is the six-character id of your service — the first label of its URL. Every step is a
check and an apply, so running it twice writes nothing. `--dry-run` tells you what a service is
missing without touching it.

**What `ulabase.setup.ts` does:**

| Step | Effect |
|------|--------|
| Accounts feature installed | Installs the `accounts` feature if missing (an "already installed" 409 counts as success) |
| Branding carries the app name | Sets `branding.name` to `APP_NAME` (default `Ulabase Starter`) — shown on the sign-in page and in the service's emails; the rest of the branding config is preserved |
| Accounts configured to match the app | Derives the server toggles from `environment.ts` (`registration` and `verification` from `emailRegistration`, `password-reset`, `invitations`, `oauth`) and sets `frontend-url` / `frontend-app-url` to `APP_URL` (default `http://localhost:5173`) |
| Google OAuth credentials | When `oauthLogin` is on and `google` is in `oauthProviders`, ensures `client-id` and `client-secret` are set (read from `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` only when the service does not already hold them) |
| App origin allowed | Installs `origin-allowlist` and adds the app URL to `allowed-origins` (added, never replaced) |
| App points at the service | Writes only the `VITE_API_URL` line of the run's `.env.<env>` file (`.env.development` by default, `.env.production` with `--env production`) with the service URL — last on purpose, so a half-finished setup still shows the config screen |

Feature flags in `environment.ts` are the single source of truth — the setup reads them and
configures the service to match. Re-running after changing flags keeps the two in sync.

#### Optional: add the consents gate

Want users to accept Terms of Service and a Privacy Policy before they can use the app? Use the
consents setup file instead:

```bash
ulabase setup --srv <srvId> --file ulabase.setup.consents.ts
```

This imports all steps from `ulabase.setup.ts` — except `appPointsAtService`, which it re-runs
last so the app is pointed at the service only after the gate is in place — and appends the
gate's documents. The two versions the gate demands live in one place: `TOS_VERSION` and
`PP_VERSION` constants at the top of the file (both `'2026-07-01'` in the starter). Bumping
them and re-running the setup re-publishes the rule and rewrites the acceptance permission so
the versions it stamps match.

| Step | Effect |
|------|--------|
| User schema stored | Stores `userConsentsSchema`, allowing `latestConsents` and `consents` fields on the user document |
| Users collection validated | Binds the schema to `/users` via `jsonSchema.schemaId` |
| Consent permission | Grants `user` role a scoped `PATCH /users/{userId}` for consents only, with a `mergeRequest` that stamps `latestConsents` and pushes onto the `consents` history server-side; rewritten when `TOS_VERSION` / `PP_VERSION` change |
| JWT claims | Adds `latestConsents/tos` and `latestConsents/pp` to the `auth` feature's `account-properties-claims` (added, not replaced) so the Guards rule can read them from the token |
| Guards feature installed | Installs the `guards` feature if missing |
| Guards rule | Blocks authenticated users with `451` when either version does not match — excludes `/auth`, `/token`, and the acceptance PATCH |

The rule deliberately does **not** exempt `/users/me`: blocking that read is what makes the gate
work with no probing on the client's side. Without this file, no request is ever answered `451`,
so the consents overlay never renders. Only `ulabase.setup.consents.ts` creates the gate —
`ulabase.setup.ts` never installs a rule, a schema, or a consent permission. The app carries the
client code either way: an unasked question is the absence of a rule on the server, not a flag in
the client.

Either way, replace `public/terms.html` and `public/privacy.html` — they are placeholders.

For a full walkthrough of the consents gate (server-side enforcement, client-side overlay,
version management), see [Auth & Teams](domain/auth-and-teams.md) and
[Service Setup](operations/service-setup.md).

#### 4. Start it

```bash
npm run dev
```

Sign up, check your inbox, and you are in.

### NPM Scripts

| Script | Purpose |
|--------|---------|
| `npm run dev` | Start Vite dev server |
| `npm run build` | Type-check (`tsc -b`) then produce `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run tests with Vitest |

## Feature Flags

The `environment.ts` file contains feature flags that control which routes and UI elements are
available. These flags must match your service's *Sign-up Mgmt → Features* toggles.

| Flag | Default | Effect |
|------|---------|--------|
| `emailRegistration` | `true` | Enables the signup route (also enabled by `oauthLogin`) and email verification |
| `passwordReset` | `true` | Enables forgot/reset password routes |
| `oauthLogin` | `false` | Enables OAuth login buttons for the listed providers |
| `oauthProviders` | `['google']` | Array of OAuth providers to display |
| `teamInvitations` | `true` | Registers the team invitation acceptance page on both of its routes: `/auth/activate` (new user) and `/invitations/accept` (existing user) |

**Google sign-in, when you want it.** The app starts with email and password, so it runs
without any Google setup. To add the Google button:

1. In the Google Cloud console, create an OAuth client of type *Web application* with this
   redirect URI: `https://<srvId>.ulabase.app/auth/oauth/callback/google`.
2. In `src/environments/environment.ts`, set `oauthLogin: true` (`oauthProviders` already lists `google`).
3. Run the setup again with the client's credentials. They go to the service, never into the app:

```bash
GOOGLE_CLIENT_ID=… GOOGLE_CLIENT_SECRET=… ulabase setup --srv <srvId>
```

**Other providers (GitHub, …).** The UI renders one button per entry in `oauthProviders`
(`OAuthButtons` carries Google and GitHub icons and accepts any provider string), but
`ulabase.setup.ts` provisions **Google** credentials only. Adding `'github'` to
`oauthProviders` shows the button; GitHub's OAuth client credentials are not read by the setup
file and must be configured on the service itself.

## Key Dependencies

Two layers, and they are not the same numbers. `package.json` holds the *declared ranges*;
`package-lock.json` holds the *locked versions* that `npm install` actually resolves. Read the
locked column when you care about what runs.

| Package | Kind | Declared (`package.json`) | Locked (`package-lock.json`) | Role |
|---------|------|---------------------------|------------------------------|------|
| `@ulabase/kit-react` | dependency | `^0.17.0` | `0.17.0` | Auth provider (`RhAuthProvider`), guards (`AuthGuard`, `PublicGuard`), `useAuth()` hook, token management |
| `react` | dependency | `^19.3.1` | `19.3.1` | UI framework |
| `react-dom` | dependency | `^19.3.1` | `19.3.1` | React renderer for the web |
| `react-router-dom` | dependency | `^7.18.7` | `7.18.7` | Routing with `useRoutes`, lazy loading, nested routes |
| `@ulabase/cli` | devDependency | `^0.17.0` | `0.17.0` | `ulabase` CLI for declarative service setup (`ulabase setup --srv <srvId>`) |
| `vite` | devDependency | `^8.4.0` | `8.4.0` | Build tool and dev server |
| `vitest` | devDependency | `^5.1.2` | `5.1.2` | Test runner |
| `typescript` | devDependency | `~5.6.0` | `5.6.3` | Type-checker used by `npm run build` |

**Note:** `@ulabase/kit` (framework-agnostic auth logic and API client) is a transitive
dependency — pulled in by both `@ulabase/kit-react` and `@ulabase/cli`, each of which pins it at
exactly `0.17.0` — and is not listed directly in `package.json`. The lockfile resolves a single
`node_modules/@ulabase/kit` entry at `0.17.0`, so that is the kit version present in
`node_modules`, whatever the `^0.17.0` ranges suggest.

## Project Structure

```
src/
  main.tsx                ← Entrypoint: RhAuthProvider + BrowserRouter
  App.tsx                 ← Fragment token capture + config gate
  routes.tsx              ← Route map with lazy loading and feature-flag gating
  ConfigPage.tsx          ← Shown when apiUrl is not a valid Ulabase service URL
  styles.css              ← Design tokens + the DISPOSABLE default skin
  just-signed-up.ts       ← Module-level flag for post-signup welcome
  oauth-url.ts            ← OAuth authorize URL builder
  consents-signal.ts      ← Module-level 451 flag (get/set/subscribe) + the onError handler that raises it
  ConsentsGate.tsx        ← The blocking overlay, mounted at the app root
  environments/
    environment.ts        ← apiUrl (from VITE_API_URL) + feature flags
  ui/alert/               ← Shared feedback component
  pages/
    welcome/              ← Public first page at '/' — replace with yours
    shell/                ← Authenticated frame: header, nav, user menu, theme toggle
    home/                 ← Signed-in first screen at '/home': feature flags grid and auth.api() demo — replace with your content
    auth/                 ← login, signup, verify, forgot/reset password, OAuth buttons
    invitations/accept/   ← One page on two routes (/auth/activate, /invitations/accept), three flows (new user, logged-in, missing params)
    teams/                ← list, detail (members/invites/settings), new
    account/              ← Profile + change password
public/
  terms.html, privacy.html ← PLACEHOLDER legal documents — replace them
```

## Documentation Map

| If you want to know… | Go to |
|----------------------|--------|
| How the app is wired — bootstrap, auth provider, routing, fragment token capture, config gating, ConsentsGate placement | [Architecture Overview](architecture/overview.md) |
| How authentication, teams, invitations, and the consents gate work end to end | [Auth & Teams](domain/auth-and-teams.md) |
| How `ulabase.setup.ts` and `ulabase.setup.consents.ts` configure the service, and how to re-run them per environment | [Service Setup](operations/service-setup.md) |
| Day-to-day operations: dev/build/preview scripts, re-running setup, per-environment service addresses, and the failure modes below | [Runbook](operations/runbook.md) |
| What to verify manually and which invariants to preserve when editing routes, setup files, or the gate | [Testing Guidance](testing/guidance.md) |
| What each source file does | [Source Map](source-map.md) |

## Something not working?

**Everything fails, and the console says the origin is not allowed.** The service only answers
pages it has been told about. Re-run `ulabase setup` after changing where the app is served from, or
add the origin under *Service → Origin Allowlist*.

**A page is missing and its link is gone.** The feature flags in `environment.ts` must match the
service's *Sign-up Mgmt → Features* toggles. `ulabase setup` reads the flags from that same file and
sets the service to match, so re-running it is usually the fix.

**`401` on a request you wrote yourself.** A plain `fetch` carries no session. Use `auth.api()`,
which attaches it — see [NOTES.md](../NOTES.md#reading-your-own-data).

**`ulabase` runs something about OpenShift.** A different, retired tool of the same name is first in
your `PATH`. `type -a ulabase` shows both.

## Backlog

- **No test files exist** — Vitest is configured but no `.test.ts` or `.spec.ts` files have been written. Source anchor: `package.json` → `"test": "vitest"`. See [Testing Guidance](testing/guidance.md) for the manual matrix to exercise instead.
- **Account page** (`pages/account/Account.tsx`) provides profile and password management — extend as needed.
- **Additional OAuth providers** — the UI can show a button for any provider in `oauthProviders`, but setup provisions Google credentials only; other providers need service-side configuration. See the Feature Flags section above.
