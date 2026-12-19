# Solution plan: issues #397 to #400

How each issue would be solved. This document only describes the approach; no spec files are added here.

The tests use Jest (`npm test`). Each issue's "oversized payloads" and "missing headers" bullets are generic; they are applied only where the code actually reads that input.

## #397: `RoleThrottlerGuard` (new `src/common/guards/role-throttler.guard.spec.ts`)

No spec exists. The guard keeps per-role buckets in memory, so tests construct it directly with a stub `ConfigService` and fake timers (`jest.useFakeTimers()`), with a mock `ExecutionContext` returning a request and a response (`setHeader`, `status().json()`).

- **Buckets by role:** anonymous requests use `anon:<ip>` with the limit from `ROLE_THROTTLE_ANON_LIMIT` (default 20); an authenticated `req.user` of `STUDENT`, `INSTRUCTOR` or `ADMIN` uses its own, larger limit.
- **Allow, then block:** the first `limit` calls return `true`; call `limit + 1` returns `false`, sets status 429, sets `Retry-After` and sends the JSON body with `retryAfterSeconds`.
- **Headers:** `X-RateLimit-Bucket`, `-Limit`, `-Remaining` (decreasing, never below 0) and `-Reset` are set on every response.
- **Window reset:** after advancing time past `ROLE_THROTTLE_WINDOW_MS`, the count restarts.
- **Token handling:** a valid bearer token signed with `JWT_SECRET` places the caller in its role bucket; an expired, malformed or wrongly signed token falls back to `anon`; a missing `Authorization` header or a non-`Bearer` scheme falls back to `anon`.
- **Unknown role:** a role without a configured limit uses the `anon` bucket.
- **Isolation:** two different users (or IPs) do not share a bucket.
- **Eviction:** with more than 10,000 buckets, expired ones are pruned on the next new bucket.

## #398: `WebhookSkipGuard` (new `src/common/guards/webhook-skip.guard.spec.ts`)

No spec exists. The guard never blocks; it only stamps the request.

- **Skip metadata present** (on handler or on class): `canActivate` returns `true` and sets `req._webhookSignatureSkipped = true`. Use a real `Reflector` with `Reflect.defineMetadata(SKIP_WEBHOOK_SIGNATURE_KEY, true, ...)`, or a mocked `getAllAndOverride`.
- **Metadata absent:** returns `true` and does not set the property.
- **Override order:** handler metadata overrides class metadata (`getAllAndOverride`).
- **Never blocks:** returns `true` in every case.

## #399: `GoogleAuthGuard` (existing `src/modules/auth/google-auth.guard.spec.ts`)

A spec already exists with three tests: missing state, state not matching the cookie, and state not in the server store. Remaining gaps to cover:

- **Valid callback:** matching state, cookie and server store lets the request through to Passport and clears the `google_oauth_state` cookie.
- **Consumed state:** a state that was already consumed is rejected.
- **Start of the flow:** for a non-callback path, `getAuthenticateOptions` sets the `google_oauth_state` cookie (`httpOnly`, `sameSite: lax`, 5 minutes, `secure` following `request.secure`) and returns `{ state }`.
- **Callback options:** for a `/callback` path, `getAuthenticateOptions` returns `{}`.
- **Cookie parsing:** a missing or malformed `Cookie` header is rejected rather than throwing.

## #400: `HttpExceptionFilter` (existing `src/common/filters/http-exception.filter.spec.ts`)

A spec already exists with tests for Sentry capture, expected client errors not being reported, Prisma `P2002`, `P2025` and `P2003` mapping, stack traces not leaking, event scrubbing and Sentry configuration. Remaining gaps to cover:

- **Plain `HttpException`:** status and message come through in the response body, including array messages from validation errors.
- **Unknown error:** a non-`HttpException` error returns 500 with a generic message and no internal details.
- **Unmapped Prisma code:** a Prisma error with a code outside the mapped ones falls back to 500.
- **Response shape:** every error response includes the same stable fields.

Before writing any of these, run `npx jest src/common/filters src/modules/auth/google-auth.guard.spec.ts` to confirm what the existing specs already assert, so nothing is duplicated.

## Order

1. #397 and #398 (new files, no existing tests to reconcile).
2. #399 and #400 (extend existing specs).
