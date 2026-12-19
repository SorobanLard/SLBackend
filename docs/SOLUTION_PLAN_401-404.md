# Solution plan: issues #401 to #404

How each issue would be solved. This document only describes the approach; no spec files are added here.

The tests use Jest (`npm test`). The issues' "invalid tokens" and "oversized payloads" bullets are generic; they are applied only where the code actually reads that input.

## #401: `TransformInterceptor` (new `src/common/interceptors/transform.interceptor.spec.ts`)

No spec exists. The interceptor wraps every response as `{ success: true, data, timestamp }` and passes a `StreamableFile` through unchanged.

- **Wrapping:** a handler returning an object, array, string, number or `null`/`undefined` produces `{ success: true, data, timestamp }` with `data` equal to the input.
- **Timestamp:** with `jest.useFakeTimers().setSystemTime(...)`, `timestamp` equals the ISO string of that time.
- **Streams:** a `StreamableFile` is returned as the same instance, not wrapped.
- **Errors:** if the handler's observable errors, the error propagates and is not wrapped.
- **Setup:** call `intercept(context, { handle: () => of(value) })` with a stub `ExecutionContext`, and read the result with `lastValueFrom`.

## #402: `HttpCacheInterceptor` (new `src/common/cache/cache.interceptor.spec.ts`)

No spec exists in this repo. The class exported from `cache.interceptor.ts` is named `HttpCacheInterceptor`, not `CacheInterceptor`. Mock `CacheService` (`buildKey`, `get`, `set`) and `Reflector` (`getAllAndOverride`).

- **No namespace:** with no cache namespace metadata, it calls `next.handle()` and never touches the cache or sets a header.
- **Non-GET:** a `POST`, `PUT` or `DELETE` request goes straight to the handler, even when a namespace is set.
- **Hit:** a cached value (not `null`) is returned without calling the handler, and `X-Cache-Status: HIT` is set.
- **Miss:** a `null` result sets `X-Cache-Status: MISS`, calls the handler and stores the response with the configured TTL.
- **Key building:** `buildKey` receives the namespace and the merged `params` and `query`.
- **Falsy values:** a cached `0`, `false` or empty string still counts as a hit, because only `null` means a miss.
- **Handler error:** nothing is cached when the handler errors.

## #403: `RateLimitMiddleware` (new `src/common/middleware/rate-limit.middleware.spec.ts`)

No spec exists. Use a stub `ConfigService` and fake timers.

- **Standard budget:** the first `RATE_LIMIT_STANDARD_MAX` requests call `next()`; the next one gets 429, `Retry-After`, and the JSON body with `retryAfterSeconds`.
- **Headers:** `X-RateLimit-Limit`, `-Remaining` (never below 0) and `-Reset` are set on every response.
- **Sensitive routes:** paths under `/api/v1/auth` use `RATE_LIMIT_SENSITIVE_MAX` and a separate bucket from standard routes for the same IP.
- **Exemptions:** `/api/v1/health`, `/docs` and `/docs-json` are never counted, and IPs in `RATE_LIMIT_EXEMPT_IPS` bypass limits.
- **Query string:** `?x=1` does not change which bucket a path falls into.
- **Window reset:** after advancing time past `RATE_LIMIT_WINDOW_MS`, the count restarts.
- **Isolation:** two IPs have separate buckets; a missing `req.ip` does not throw.
- **Eviction:** with 5,000 or more buckets, expired ones are pruned when a new bucket is created.

## #404: `WebhookSignatureMiddleware` (existing `src/common/middleware/webhook-signature.middleware.spec.ts`)

A spec already exists with two tests: it accepts a valid signature and rejects an invalid one of the same length. Remaining gaps to cover:

- **Missing header:** no signature header gives `UnauthorizedException` (401).
- **Header formats:** `sha256=<hex>` (GitHub-style), plain hex, `x-hub-signature-256` and Stripe's `t=...,v1=<hex>` are all accepted when valid; a Stripe header without `v1=` is rejected.
- **Secrets:** a provider-specific `WEBHOOK_SECRET_<NAME>` is used for `/webhooks/<name>`, with fallback to `WEBHOOK_SECRET`; with no secret at all it throws `ForbiddenException` (403).
- **Raw body:** a missing or empty `rawBody` gives 403.
- **Bad signatures:** a wrong-length hex string, non-hex characters and a wrong secret all give 403 without throwing anything else.
- **`next()`:** it is called exactly once on success and never on failure.

Run `npx jest src/common/middleware/webhook-signature.middleware.spec.ts` first to confirm what the two existing tests already assert.

## Order

1. #401 and #403 (new files, simple inputs).
2. #402 (new file, needs mocks).
3. #404 (extends an existing spec).
