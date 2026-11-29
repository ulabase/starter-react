---
type: Domain
title: Auth & Teams
description: Detailed documentation of authentication flows (login, signup, OAuth, email verification, password reset), team management, invitation handling, consents gate enforcement, and feature flags in the Ulabase React starter.
tags: [auth, teams, invitations, oauth, feature-flags, consents, domain]
verified:
  - by: openwiki/0.9.0
    at: 2026-11-29T16:21:10.871Z
sources:
  - id: openwiki-source-4e7cd7f381c92e8c5d89f5c1
    resource: repo://NOTES.md
  - id: openwiki-source-5093b074f16e0b77479219b2
    resource: repo://package-lock.json
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-85dc2a049a0943b56218c045
    resource: repo://public/privacy.html
  - id: openwiki-source-ad504d4d06a9b4cc6851d32b
    resource: repo://public/terms.html
  - id: openwiki-source-54631e6ebf1d3b815c4a5eed
    resource: repo://src/App.tsx
  - id: openwiki-source-a3fd7ec517783a7d5d8842d0
    resource: repo://src/consents-signal.ts
  - id: openwiki-source-9674080b0675d512256b80bc
    resource: repo://src/ConsentsGate.tsx
  - id: openwiki-source-95bfccfd0c712f6e72040e0d
    resource: repo://src/main.tsx
  - id: openwiki-source-5f5ab9debc6f9b32eab997bb
    resource: repo://src/pages/account/Account.tsx
  - id: openwiki-source-c9161dbd621f22e3073aa0a1
    resource: repo://src/pages/auth/login/Login.tsx
  - id: openwiki-source-599eb255d8fa329c9092fdcb
    resource: repo://src/pages/auth/verify/Verify.tsx
  - id: openwiki-source-25246136842acdbaf0ab42fd
    resource: repo://src/pages/invitations/accept/Accept.tsx
  - id: openwiki-source-e31f18ccf81f23fb0b5d1a06
    resource: repo://src/pages/teams/detail/TeamDetail.tsx
  - id: openwiki-source-07aa4341cebe71bfc8fd2890
    resource: repo://src/routes.tsx
  - id: openwiki-source-c1d5327fe44e08cda82fcf83
    resource: repo://ulabase.setup.consents.ts
generated: { by: "openwiki/0.9.0", at: "2026-11-29T16:21:10.871Z" }
---

# Auth & Teams

This page documents every authentication and multi-tenancy flow implemented in the starter. All auth logic is provided by `@ulabase/kit-react` through the [`RhAuthProvider`](../architecture/overview.md#auth-provider) and the `useAuth()` hook.

## Authentication Flows

### Login

**Route:** `/auth/login` · **Guard:** `PublicGuard` · **File:** `src/pages/auth/login/Login.tsx`

The login page renders:
1. **OAuth buttons** (if `oauthLogin` feature flag is on) via the `OAuthButtons` component
2. An "OR" divider
3. **Email/password form** with inline validation:
   - Email: must contain `@` (checked on blur)
   - Password: required (checked on blur)
   - Submit calls `auth.login(email, password)`, then `navigate('/')`
   - 401 → "Invalid email or password."
   - Other errors → displays the error message
4. Links to signup (`/auth/signup`) and forgot password (`/auth/forgot-password`)

The page also checks for an `error` search param on load — `ERROR_MESSAGES` maps both `invalid_token` ("This link is invalid or has expired.") and `token_expired`, whose message directs the user to "Forgot password?" below to get a new link that also verifies the email (used when the kit redirects back after a failed OAuth or token flow).

Loading state disables the submit button. Password visibility toggle is provided.

### Signup

**Route:** `/auth/signup` · **Guard:** `PublicGuard` · **Shown when:** `emailRegistration || oauthLogin` · **File:** `src/pages/auth/signup/Signup.tsx`

Registration form collecting first name, last name, email, and password (minimum 8 characters). OAuth buttons are shown above the form when `oauthLogin` is enabled. On submit:

1. Auto-generates a team name: `{firstName}'s Team` (falls back to `{emailPrefix}'s Team` if first name is empty)
2. Calls `auth.register({ teamName, firstName, lastName, email, password })`
3. On success → shows a "Check your email" confirmation screen (no redirect)
4. On 409 → "An account with this email already exists."

The [`justSignedUp`](#just-signed-up-flag) flag exists in `App.tsx` for cases where an external flow (e.g., OAuth callback) sets `?flow=signup` in the URL, but the signup form itself does not trigger it.

### Email Verification

**Route:** `/auth/verify` · **Guard:** `PublicGuard` · **Shown when:** `emailRegistration` · **File:** `src/pages/auth/verify/Verify.tsx`

Handles the verification link from the signup confirmation email. Reads `email`, `token`, and `error` from URL search params:

1. **Missing params** (`email` or `token` absent) → shows "Invalid link" with a back-to-login link
2. **Error param present** → shows "Verification failed — link is invalid or has expired", points to the "Forgot password?" link to get a new link that also verifies the account, and offers a back-to-login link
3. **Valid params** → calls `auth.verify(email, token)`, which returns a URL, then redirects the browser to it (`window.location.href = url`)

### Password Reset

**Routes:** `/auth/forgot-password`, `/auth/reset-password` · **Guard:** `PublicGuard` · **Shown when:** `passwordReset`

Two-step flow:
1. **ForgotPassword** (`src/pages/auth/forgot-password/ForgotPassword.tsx`) — user enters email. The API returns 202 regardless of whether the email exists (to avoid leaking registered addresses). On submit → shows "Check your email" confirmation. Calls `auth.forgotPassword(email)`.
2. **ResetPassword** (`src/pages/auth/reset-password/ResetPassword.tsx`) — user clicks email link with `?email=...&token=...` query params. If params are missing → "Invalid link". Otherwise shows a password form (minimum 8 characters). Calls `auth.resetPassword({ email, token, password })`. On 401 → "This reset link is invalid or has expired." On success → navigates to `/`.

### OAuth Login

**File:** `src/pages/auth/oauth-buttons/OAuthButtons.tsx`

OAuth is initiated by navigating to `${apiUrl}/auth/oauth/authorize/${provider}?noauthchallenge`. The `oauthUrl()` helper in `src/oauth-url.ts` builds this URL.

After the OAuth provider authenticates the user, they are redirected back with an access token in the URL **fragment** (`#access_token=...`). The [fragment token capture](../architecture/overview.md#fragment-token-capture) in `App.tsx` picks this up.

**Supported providers:** Configured in `environment.features.oauthProviders` array. Currently `['google']`. Add `'github'` or others as your Ulabase service supports them.

## Invitations

**Routes:** `/auth/activate` (new user), `/invitations/accept` (existing user) · **Guard:** none (works signed-in or out) · **Shown when:** `teamInvitations` · **File:** `src/pages/invitations/accept/Accept.tsx`

Invitation links arrive via email with `?email=...&token=...` query params: the service links a new user to `/auth/activate` and an existing user to `/invitations/accept`, and both paths render this page. The page handles three cases:

### Flow 1: Missing Parameters

If `email` or `token` is missing from the URL, an "Invalid invitation link" error is shown immediately.

### Flow 2: New User (not yet registered)

On load, `auth.getInvitation(email, token)` is called. If `invitation.isNewUser === true`:
- Shows "Join {teamName}" heading
- Password form (minimum 8 characters) with inline validation
- Submit calls `auth.activate({ email, token, password })` which both creates the account and accepts the invitation
- On success → navigates to `/`

### Flow 3: Existing User

If `invitation.isNewUser === false`:

- **Already logged in** → heading "Join {teamName}", subtext "You're signed in as {email}." with a one-click "Join team" button that calls `auth.acceptInvite(token)`
- **Not logged in** → heading "Log in to join {teamName}", password form with a "Log in and join" button. Submit calls `auth.login(email, password)` then `auth.acceptInvite(token)`
- On success → shows "You're in" / "Redirecting…" and navigates to `/` after 1.2 seconds
- If `auth.getInvitation` resolves but the service did not recognise the link (`invitation` stays null), the page shows the invalid-link state rather than offering a login that would join nothing

Error handling:
- 404 → "This invitation is invalid or has expired."
- 401 → "Invalid password."
- Other → display the error message

## Team Management

**Files:** `src/pages/teams/Teams.tsx`, `src/pages/teams/detail/TeamDetail.tsx`, `src/pages/teams/new/NewTeam.tsx`

### Team List (`/teams`)

- Calls `auth.loadTeams()` on mount
- Renders each team with name, description, role
- Active team gets a "current" badge; inactive teams are clickable and auto-switch on click
- "New team" link at top
- Empty state: "You're not part of any team yet."

### Team Switching

Clicking any team in the list navigates to its detail page (`/teams/:id`). For inactive teams, `auth.switchTeam(teamId)` is called first. The Shell dropdown displays the active team name but does not offer a switcher; switching happens exclusively on the `/teams` page.

### Team Detail (`/teams/:id`)

**File:** `src/pages/teams/detail/TeamDetail.tsx`

Full team management page, owner-only sections are gated by `team.role === 'owner'`:

- **Members** — lists all team members with name, email, and role. Owners can change member roles (member ↔ owner) and remove members (with confirmation).
- **Invite a team member** (owner only) — form with email and role selection (member or owner). Calls `auth.invite(email, role)`. 409 → "This person is already a member of your team."
- **Pending invitations** (owner only) — lists pending invites with role, date, and expired status. The "Resend" button counts down from the invitation's last send (seeded into `resendCooldownsRef` by `withLastSends` from the loaded invitation list; `RESEND_COOLDOWN_MS` is the 5-minute window the service enforces), and `canResend`/`resendCooldownLeft` drive a "Wait …" countdown label. A refused resend surfaces the service's reason (too many for this invitation, or too soon) via `resendError`.
- **Team settings** (owner only) — form to edit team name and description. Calls `auth.updateTeam()`.
- **Delete team** (owner only) — guarded by the condition "Only possible while no other members remain." Confirmation dialog, calls `auth.deleteTeam()`, then loads remaining teams and switches to the first one if none are active.

All data loads via `auth.listTeamMembers()` and `auth.listInvitations()` on mount alongside `auth.loadTeams()`.

### New Team (`/teams/new`)

**File:** `src/pages/teams/new/NewTeam.tsx`

Form to create a new team. Calls `auth.createTeam(teamName)` and navigates to `/teams` on success.

## Account Page

**Route:** `/account` · **Guard:** `AuthGuard` · **File:** `src/pages/account/Account.tsx`

The account page is accessible from the avatar dropdown in the Shell header. It has two sections:

### Profile

- Loads the current user via `auth.checkSession()` on mount, pre-filling first name (`profile.name`) and last name (`profile.surname`)
- Email is displayed read-only (from `auth.user._id`)
- Save calls `auth.updateProfile({ firstName, lastName })`
- Dirty tracking: the save button is disabled until a field changes

### Change Password

- Form with current password and new password (minimum 8 characters)
- Both fields have visibility toggles
- Submit calls `auth.changePassword(currentPassword, newPassword)`
- On success → clears the form and shows "Password changed!"
- On error → displays the error message

## Just-Signed-Up Flag

**File:** `src/just-signed-up.ts`

A simple module-level boolean:
- `setJustSignedUp(true)` is called in `App.tsx` when `?flow=signup` is detected
- Shell reads `isJustSignedUp()` on mount to show a welcome message
- Shell calls `setJustSignedUp(false)` immediately after reading (one-shot)

This avoids passing state through React context for a transient UI effect.

## Consents Gate

Every user must accept the current Terms of Service and Privacy Policy before they can use the app. The gate has two halves: a server-side rule that blocks requests, and a client-side overlay that presents the acceptance form.

### Server-Side Enforcement

A **Guards** rule on the Ulabase service blocks every authenticated request from a user whose JWT does not carry the current consent versions, responding with HTTP `451 Unavailable For Legal Reasons`. The rule applies to this app, a mobile client, `curl`, and any API integration — not just to the code below.

The rule's condition:

1. **`@authenticated = 'true'`** — anonymous callers are excluded so public pages, webhooks, and catalogue browsing keep working.
2. **`not path-prefix('/auth')`** — signing in must stay open or a blocked user cannot re-authenticate.
3. **`not path-prefix('/token')`** — same reasoning for token renewal.
4. **`not (method(PATCH) and path-template('/users/{userId}') and bson-request-whitelist(consents))`** — the acceptance PATCH itself, made while still blocked.
5. **`not (equals(@user.latestConsents.tos, '…') and equals(@user.latestConsents.pp, '…'))`** — the version check. Both must match.

Crucially, `/users/me` is **not** excluded. Blocking it is what makes the gate work with zero probing on the client side: reading the user document is the first thing any app does on load, so session restoration trips the gate before anything else happens.

The permission on `PATCH /users/{userId}` uses a `mergeRequest` to stamp the versions and timestamp server-side — the client sends `{"consents": []}` and states nothing about which versions are being accepted. The setup step for this permission checks the *stamped* `latestConsents` versions inside `mergeRequest` against `TOS_VERSION`/`PP_VERSION`, not merely the permission's presence, and the apply rewrites the permission in full. A version bump therefore updates both the rule's condition and the stamping permission on re-run: without that pairing, a user could accept against a rule demanding the new version while the permission stamps the old one, and be blocked for ever by a form that said it worked.

The schema (`userConsentsSchema`) defines `latestConsents` (with `tos`, `pp`, and `acceptedAt`) and `consents` (the history array) on the user document. The `latestConsents` object requires `tos` and `pp`, but the top-level `latestConsents` and `consents` fields are not required — the document is validated on insert, before any consent exists. Only `_id` and `roles` are required at the top level: an invited user arrives with no password and an empty profile, and the initial team is attached after validation, so requiring anything else would refuse every registration and invitation. `acceptedAt` is a BSON date stored under the escaped key `_$date` so the schema parser does not read the type key as a value (the store reads it back as `$date`, and the setup's `canonical` comparator unescapes both forms before comparing).

### Claims in the Token

The guard reads the token, not the database. Two JWT claims — `latestConsents/tos` and `latestConsents/pp` — carry the versions so the rule can compare them without a database round-trip. The claims step in `ulabase.setup.consents.ts` reads `auth`'s `account-properties-claims` configuration and **adds** the two entries via a Set-union with whatever the feature already carries — it never replaces the list, so a service that has claims of its own keeps them. If either claim is missing from the token, every authenticated user is blocked permanently, including the ones who have just accepted.

Only these two claims travel in the token. The `consents` history array is deliberately excluded: a JWT payload is base64 (readable by anyone holding the token), and the history grows at every acceptance with no decision that reads it, so shipping it would leak acceptance records and let the token grow without bound.

The rule is configured with `action: 'block'`, `status_code: 451` (the status `src/consents-signal.ts` keys on), and `on_error: 'allow'` — a rule that cannot be evaluated must not lock everyone out. The setup step that installs it compares the rule's full condition text against `CONDITION`, not merely the rule's presence, so bumping a version shows up as outstanding work rather than as satisfied.

The setup file [`ulabase.setup.consents.ts`](../../ulabase.setup.consents.ts) creates all four documents (schema, permission, claims, rule) with versions derived from a single pair of constants. The [README](../../README.md#3-set-the-service-up) documents how to apply it.

### Client-Side Pub/Sub

`src/consents-signal.ts` is a module-level pub/sub that translates 451 errors into a `blocked` flag:

- **`consentsOnError(err)`** — passed as `config.onError` to `RhAuthProvider`; when it receives an `ApiError` with `status === 451`, it calls `setBlocked(true)`.
- **`setBlocked(next)`** — updates the module-level boolean and notifies all listeners.
- **`subscribe(listener)`** — registers a callback; returns an unsubscribe function.
- **`isBlocked()`** — reads the current flag.

Session restoration errors are absorbed by the provider (`checkSession().catch(() => null)`) to keep the app usable when the user is simply signed out. `consentsOnError` is the only hook that sees *why* the session check failed — without it, "blocked by consents" and "not signed in" are indistinguishable. `package.json` declares `@ulabase/kit-react` at `^0.17.0` and `@ulabase/cli` at `^0.17.0`; `package-lock.json` resolves `@ulabase/kit`, `@ulabase/kit-react`, and `@ulabase/cli` at `0.17.0`.

### Client-Side Overlay

`ConsentsGate` (`src/ConsentsGate.tsx`) wraps the router in `App.tsx` — **above `AuthGuard`**. That placement is the point: a blocked user has no session (`/users/me` is refused), so `AuthGuard` would bounce them to the login page and they would never see the acceptance screen.

On mount, it subscribes to `consents-signal`. When `blocked` is `true`, it replaces the entire app with a blocking overlay presenting:

1. Checkboxes for Terms of Service and Privacy Policy (links to `/terms.html` and `/privacy.html`)
2. An "I accept" button — gated behind both checkboxes
3. A "Sign out" button that clears the blocked flag and logs out

The overlay is user experience, not enforcement — remove it with dev tools and every request still comes back `451`. The rule lives on the server.

### Acceptance Flow

When the user clicks "I accept", the component calls:

1. **`auth.acceptConsents()`** — PATCHes `/users` with `{"consents": []}`, then renews the JWT (`GET /token?renew=true`), re-reads `/users/me`, and calls `setUser()`. The permission's `mergeRequest` stamps the current `TOS_VERSION` and `PP_VERSION` onto `latestConsents` and pushes to the `consents` history array. Nothing in the request body states which versions are being accepted — the server decides. The renewal is not optional: a JWT is a snapshot, and without a fresh one the rule keeps blocking the user for the life of the old token.
2. **`auth.checkSession()`** — reloads the session so the app starts with a user and their teams rather than a blank shell.
3. **`setBlocked(false)`** — tears down the overlay so the app renders with the new session.

**Special case:** If the user is on an `/auth` path (e.g., login page), the component calls `window.location.assign('/')` instead of `auth.checkSession()`. This redirects the user to the app's home page after accepting consents, because the login page was blocked by the 451 error and the user never successfully authenticated.

If the PATCH or renewal fails, a "We could not record your acceptance" error is shown; the user can retry.

### Version Management

Versions are defined in one place inside `ulabase.setup.consents.ts`:

```typescript
const TOS_VERSION = '2026-07-01';
const PP_VERSION  = '2026-07-01';
```

Everything is derived — the permission's `mergeRequest` references them, the rule's condition compares against them. Publishing new terms means editing two strings in the setup file and re-running it; every user meets the acceptance form again on their next request.

The `Version 2026-07-01` line at the top of `public/terms.html` and `public/privacy.html` is the third place, and the only one left to keep in step by hand.

### Legal Documents

`public/terms.html` and `public/privacy.html` are **placeholders — replace them** before going to production. Plain HTML, no build step, no framework.

They are static files rather than app routes on purpose: a blocked user has no session, so anything routed through the app would sit behind the gate they are trying to read their way out of. A file in `public/` is served to anyone, in any state, and opens in a new tab without booting the app at all.

### Consents Flow Diagram

```mermaid
sequenceDiagram
    participant App as App.tsx
    participant RAP as RhAuthProvider
    participant Signal as consents-signal
    participant Gate as ConsentsGate
    participant API as Ulabase API

    App->>RAP: render with onError = consentsOnError
    RAP->>API: GET /users/me (session restore)
    API-->>RAP: 451 Unavailable For Legal Reasons
    RAP->>Signal: consentsOnError(err) called
    Signal->>Signal: setBlocked(true)
    Signal->>Gate: listener notified
    Gate->>Gate: renders blocking overlay
    Note over Gate: User reads terms and checks boxes
    Gate->>Gate: user clicks "I accept"
    Gate->>RAP: auth.acceptConsents()
    RAP->>API: PATCH /users with consents
    API-->>RAP: 200 OK (versions stamped by mergeRequest)
    RAP->>API: GET /token?renew=true
    API-->>RAP: fresh JWT with consent claims
    RAP->>API: GET /users/me
    API-->>RAP: 200 OK (user profile)
    alt On /auth path (e.g., login page)
        Gate->>Gate: window.location.assign("/")
    else Not on /auth path
        Gate->>RAP: auth.checkSession()
        RAP->>API: GET /users/me
        API-->>RAP: 200 OK (user profile and teams)
    end
    Gate->>Signal: setBlocked(false)
    Signal->>Gate: listener notified
    Gate->>Gate: overlay removed, children rendered
```

End-to-end consents flow: from app load through session restoration, 451 interception, acceptance, token renewal, and overlay teardown. The diagram shows the special case for users on `/auth` paths who are redirected to the home page after accepting consents.

## Feature Flags

**File:** `src/environments/environment.ts`

```typescript
features: {
  emailRegistration: true,    // Enables signup + email verification routes
  passwordReset: true,        // Enables forgot-password + reset-password routes
  oauthLogin: false,          // Enables OAuth buttons on login/signup (off until OAuth client is created)
  oauthProviders: ['google'], // Which OAuth providers to show
  teamInvitations: true,      // Enables the /auth/activate and /invitations/accept routes
}
```

These flags must match your Ulabase service's **Sign-up Mgmt → Features** toggles. When a flag is `false`:
- The corresponding route is removed from the route array
- UI elements (links, buttons) that reference the disabled flow are not rendered

## Reading Your Own Data

Everything the starter does talks to `/auth/*`, `/token`, and `/users/me` — the kit handles those. For your application's own collections, use `auth.api()`:

```tsx
import { useAuth } from '@ulabase/kit-react';
import type { ApiError } from '@ulabase/kit-react';

function Notes() {
  const auth = useAuth();
  const [notes, setNotes] = useState<unknown[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    auth.api('/notes?pagesize=10')
      .then(res => res.json())
      .then(setNotes)
      .catch((err: ApiError) => setError(err.message));
  }, [auth.api]);

  // ...
}
```

Pass a path, not a full URL. `auth.api()` attaches the bearer token automatically and rejects non-2xx responses with `ApiError({ status, message })`. A `451` from the consents rule or a `403` from an ACL is something you branch on rather than parse. A plain `fetch` to the same URL is unauthenticated — the service answers 401.

The [Home page](../source-map.md#home) includes a working "Fetch /demo" button that demonstrates this pattern.

## See Also

- [Architecture Overview](../architecture/overview.md) — how the auth provider, routing, and consents gate work
- [Service Setup](../operations/service-setup.md) — setup steps, claims, and how the consents gate is installed
- [Operations & Runbook](../operations/runbook.md) — feature-flag drift, version drift, and permanently-blocked users
- [Testing Guidance](../testing/guidance.md) — what to test client-side for auth and the consents gate
