---
type: Guide
title: Testing Guidance
description: How to verify changes safely in this repo — the real test posture (vitest is wired but the repo ships no test files), a compact manual matrix for the risky seams, invariants to preserve when editing routes or setup, and the app-versus-server testing boundary.
tags: [testing, vitest, manual-verification, invariants, consents, auth, feature-flags]
verified:
  - by: openwiki/0.9.0
    at: 2026-11-28T16:15:16.279Z
sources:
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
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
  - id: openwiki-source-62327449da47479a80c27d31
    resource: repo://src/oauth-url.ts
  - id: openwiki-source-69233b952dc2ecb1c3d6e3c1
    resource: repo://src/pages/auth/forgot-password/ForgotPassword.tsx
  - id: openwiki-source-c9161dbd621f22e3073aa0a1
    resource: repo://src/pages/auth/login/Login.tsx
  - id: openwiki-source-bbbc426be9a626165e738dce
    resource: repo://src/pages/auth/reset-password/ResetPassword.tsx
  - id: openwiki-source-9b67846f4bc6291f7850560e
    resource: repo://src/pages/auth/signup/Signup.tsx
  - id: openwiki-source-599eb255d8fa329c9092fdcb
    resource: repo://src/pages/auth/verify/Verify.tsx
  - id: openwiki-source-25246136842acdbaf0ab42fd
    resource: repo://src/pages/invitations/accept/Accept.tsx
  - id: openwiki-source-e31f18ccf81f23fb0b5d1a06
    resource: repo://src/pages/teams/detail/TeamDetail.tsx
  - id: openwiki-source-99507e9e04f5f6ea89671cc7
    resource: repo://src/pages/welcome/Welcome.tsx
  - id: openwiki-source-07aa4341cebe71bfc8fd2890
    resource: repo://src/routes.tsx
  - id: openwiki-source-c1d5327fe44e08cda82fcf83
    resource: repo://ulabase.setup.consents.ts
  - id: openwiki-source-34f568b222540eb11aa44859
    resource: repo://ulabase.setup.ts
  - id: openwiki-source-5e1b077422a94ae165e88e4e
    resource: repo://vite.config.ts
generated: { by: "openwiki/0.9.0", at: "2026-11-28T16:15:16.279Z" }
---

# Testing Guidance

## Test posture

`npm test` runs `vitest` (see `package.json`), and `vite.config.ts` provides the default Vite/Vitest pipeline. **No `*.test.*` or `*spec*` files exist in the repository.** Vitest is ready but unused.

Verification is therefore **manual**: run the dev server against a real Ulabase service (or a dry-run-checked one), exercise the flows below, and rely on the setup files' own check/apply idempotency for the service side (`ulabase setup --dry-run`).

```bash
npm test          # watch mode (Vitest default) — currently finds zero tests
npm test -- --run # single run
npm run dev       # the manual harness
```

## Invariants a change must not break

These are structural guarantees that are easy to violate in a one-file edit. Re-check them after any change to `App.tsx`, `routes.tsx`, `ConsentsGate.tsx`, `environment.ts`, or either setup file.

| Invariant | Why it matters |
|-----------|---------------|
| **`ConsentsGate` stays above the router** (`App.tsx` wraps `useRoutes` output) | A blocked user has no session — `/users/me` is refused with 451 — so `AuthGuard` would bounce them to login and they would never reach the overlay. The gate must be outside every guard. |
| **`Accept` stays unguarded on both paths** (`auth/activate` and `invitations/accept`) | The invitee may be signed out or have no account yet. Wrapping either path in `PublicGuard` or `AuthGuard` breaks activation for new users. |
| **`environment.ts` remains the single flags source** for both the app and `ulabase.setup.ts` | The setup file imports the same module to derive server toggles. Two copies of the flags will drift; the symptom is a 403 on a button the app rendered. |
| **`appPointsAtService` stays the last setup step** in both setup files | The app is pointed at the service only once everything else is in place. A setup that stopped halfway must leave the "connect your service" screen, not a sign-up page that fails. The consents variant filters it out of the reused base steps and re-appends it at the end for exactly this reason. |

## Manual verification matrix

Run these after any change to routes, feature flags, auth pages, or the consents gate.

| Seam | How to exercise | What must hold |
|------|----------------|----------------|
| **Feature flags remove routes and links together** | Set `passwordReset: false` in `src/environments/environment.ts`, run the dev server, visit `/auth/login`. Repeat with `emailRegistration`/`oauthLogin` off and with `teamInvitations` off. | `/auth/forgot-password` is unregistered **and** the "Forgot password?" link on Login disappears with it. With registration off, `/auth/signup` is unregistered and the "Sign up" / "Create an account" links on Welcome and Login are gone. With `teamInvitations` off, both `auth/activate` and `invitations/accept` are unregistered. The UI never offers a button for a route that does not exist. |
| **Invitation page on both paths** | Open `/auth/activate?email=…&token=…` (new-user link) and `/invitations/accept?email=…&token=…` (existing-user link), signed out. | Both render the same `Accept` component with no guard. Missing params → "Invalid invitation link". 404 → "This invitation is invalid or has expired." New user sees a password form (`auth.activate`); existing user sees login + accept (`auth.login` then `auth.acceptInvite`). |
| **Fragment-token login landing** | Complete a sign-in or OAuth redirect that returns `#access_token=…` in the URL fragment. | `App.tsx` `consumeFragmentToken()` picks up `access_token`, calls `setToken` + `scheduleRefresh`, then strips the fragment via `history.replaceState`. The `flow=signup` query param sets the just-signed-up flag and is also stripped. |
| **ConsentsGate fires on 451 before AuthGuard can bounce** | With the consents gate installed on the service, sign in as a user who has not accepted the current terms. | The first request (session restore, `/users/me`) returns 451. `consentsOnError` sets the blocked flag. `ConsentsGate` — sitting above the router — shows the overlay. An `AuthGuard`-protected page is never reached and never redirects to login. |
| **Setup re-runs change nothing when already configured** | `ulabase setup --srv <srvid> --dry-run` (add `--file ulabase.setup.consents.ts` for the gate variant) against a service that is already set up. | Every step reports satisfied; a non-dry re-run writes nothing. `--dry-run` is the honest answer to "what is this service missing?". |

## The consents flow

```mermaid
sequenceDiagram
    participant App as App
    participant API as Ulabase Service
    participant Gate as ConsentsGate
    participant Signal as consents-signal
    participant Auth as useAuth

    App->>API: /users/me (session restore)
    API-->>App: 451 Unavailable For Legal Reasons
    App->>Signal: consentsOnError({status: 451})
    Signal->>Signal: setBlocked(true)
    Signal-->>Gate: listener(true)
    Gate->>Gate: Show overlay with checkboxes

    Note over Gate: User checks both boxes and clicks accept

    Gate->>Auth: acceptConsents()
    Auth-->>Gate: success

    alt Current path starts with /auth
        Gate->>App: window.location.assign("/")
    else Other paths
        Gate->>Auth: checkSession()
        Auth-->>Gate: session restored
        Gate->>Signal: setBlocked(false)
        Signal-->>Gate: listener(false)
        Gate->>Gate: Hide overlay, show children
    end
```

*The consents flow: 451 triggers the blocked signal, the overlay appears; acceptance either navigates home (for `/auth` paths) or restores the session and hides the overlay.*

## App-versus-server testing boundary

App tests cover the behavior the client owns: routing, feature-flag-driven route registration, auth-page flows, and consents overlay behavior. Server-side Guards rule condition, permission predicate and `mergeRequest` semantics, and JWT claim configuration are owned by `ulabase.setup.consents.ts` (with the accounts half in `ulabase.setup.ts`) and their idempotent check/apply steps — `ulabase setup --dry-run`, not vitest, validates that half.

The consents split is explicit: `consents-signal.ts` and `ConsentsGate.tsx` state nothing about consent versions — the server stamps them in the permission's `mergeRequest` and compares them in the Guards rule. Client tests prove overlay and signal behavior; they cannot prove that acceptance is stamped with the versions the rule demands.

### What to avoid

- Don't test `@ulabase/kit-react` internals (covered by kit tests).
- Don't snapshot-test disposable skin CSS — the starter is designed to be reskinned.
- Don't test Ulabase service-side Guards rule or permission logic (covered by service and setup idempotency).

## Recommended test targets (when tests are added)

Create files alongside sources using `.test.ts` / `.test.tsx`.

### Unit: utilities

| File | What to prove |
|------|---------------|
| `src/consents-signal.ts` | `setBlocked(true)` → `isBlocked()` is `true`; subscribe/unsubscribe lifecycle; `consentsOnError` sets blocked only for status 451. |
| `src/just-signed-up.ts` | `setJustSignedUp(true)` → `isJustSignedUp()` is `true`; reset to `false` returns `false`. |
| `src/oauth-url.ts` | `oauthUrl('google')` returns the correct URL pattern. |

### Component: auth pages

| Component | Key cases |
|-----------|-----------|
| `Login` | Form validation on blur; 401 → "Invalid email or password."; `auth.login` then navigate to `/`; OAuth buttons when `oauthLogin` is on; `error` search param through `ERROR_MESSAGES` (`invalid_token`, `token_expired`); `passwordReset` flag gates the "Forgot password?" link; `emailRegistration`/`oauthLogin` gates "Create an account". |
| `Signup` | Validation (name, email, password ≥ 8); `auth.register()`; "Check your email" on success; 409 duplicate; OAuth buttons when enabled. |
| `Verify` | Missing `email`/`token` → "Invalid link"; `error` param → "Verification failed"; otherwise `auth.verify(email, token)` and redirect to returned URL. |
| `Accept` | Served at both `auth/activate` and `invitations/accept`, unguarded; missing params → error; new user → password form (`auth.activate`); existing user → login + accept; 404 → expired message. |
| `ForgotPassword` | Submits email; shows success. |
| `ResetPassword` | Validates token from URL; submits new password. |

### Component: TeamDetail invitation resend

Test the cooldown against a frozen clock:

- `withLastSends` seeds `resendCooldownsRef` from each pending invitation's last send.
- `Resend` is disabled until `RESEND_COOLDOWN_MS` (5 minutes) elapses; the button reads `Wait …` with remaining minutes (`resendCooldownLeft`).
- On `auth.resendInvite()` failure the service's reason appears via `resendError`; on success the cooldown restarts from the send time.

### Component: ConsentsGate

1. Overlay renders when `isBlocked()` is `true`; children render unchanged when not blocked.
2. "I accept" is disabled until both checkboxes are checked.
3. Acceptance calls `auth.acceptConsents()`, then — for non-`/auth` paths — `auth.checkSession()` then `setBlocked(false)`.
4. For `/auth` paths, acceptance calls `window.location.assign('/')` instead of `checkSession()`.
5. If `auth.acceptConsents()` throws, the error message "We could not record your acceptance" appears.
6. "Sign out" clears the blocked flag and calls `auth.logout()`.
7. During acceptance the button reads "Saving…" and is disabled.

### Integration: routing

Verify the route table exactly as `routes.tsx` defines it:

- Unauthenticated `/home` → redirected to `/auth/login` via `AuthGuard` wrapping the `Shell` layout that owns the `home` child.
- Authenticated `/auth/login` → redirected to `/` via `PublicGuard`.
- `passwordReset: false` drops the forgot-password route (and the Login link).
- `teamInvitations` registers `auth/activate` and `invitations/accept`, both rendering `<Accept />` unguarded; turning the flag off removes both.
- Catch-all `'*'` renders `<Welcome />` (the public first page), not `<Home />`.
- `/` renders `<Welcome />`; a signed-in user landing there is sent on to `/home`.

## Quiet-validation habits

- **Prove the changed behavior, not the whole app.** A consents-signal change is proven by a narrow signal test; a route-flag change by the routing tests. Don't run the full suite to answer a one-file question.
- **Keep failure output intact.** Never swallow, truncate, or summarize a failing assertion — the complete output is the debugging artifact.
- **Auth/consents changes are quiet by default.** The overlay and signal are UX, not enforcement (the rule lives on the server). Assert overlay rendering, checkbox gating, and `acceptConsents()`/`checkSession()` sequencing — not 451 payloads or rule text.
- **Server drift is a dry-run question.** If a change touches version strings, the Guards condition, or the acceptance permission, validate with `ulabase setup --dry-run` against the target service; do not encode service state in client tests.

## See Also

- [Auth & Teams](../domain/auth-and-teams.md) — detailed consents flow and feature flag definitions
- [Service Setup](../operations/service-setup.md) — the check/apply idempotency that owns server-side validation
- [Source Map](../source-map.md) — what each file does
- [Architecture Overview](../architecture/overview.md) — component tree and fragment-token capture
