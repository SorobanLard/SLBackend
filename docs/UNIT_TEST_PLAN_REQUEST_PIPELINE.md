# Request pipeline unit-test plan (#401–#404)

This document records the proposed test-only work for the four request-pipeline
issues. It does not add or change production behavior.

## Shared approach

- Use the existing Jest setup and keep tests beside their implementation.
- Test each component directly with small mocks for NestJS contexts, handlers,
  configuration, cache services, and Express request/response objects.
- Assert observable outcomes and side effects (`next`, response headers/status,
  cache calls, returned values, and thrown errors), not implementation details.
- Avoid external services and avoid adding behavior that the component does not
  currently promise.

## #403 — `RateLimitMiddleware`

Add `src/common/middleware/rate-limit.middleware.spec.ts` to cover:

- Standard and sensitive-route limits, including independent per-IP buckets.
- Exempt paths and configured exempt IPs calling `next` without rate-limit
  headers or consuming a bucket.
- Query strings not changing the path classification, and a new window allowing
  requests again.
- The over-limit response: status `429`, JSON error shape, limit/remaining/reset
  headers, `Retry-After`, and no call to `next`.

Use a controlled clock for window-boundary checks and restore it after each
test. This middleware does not inspect request headers or payload size, so tests
should not invent missing-header or payload-size behavior for it.

## #404 — `WebhookSignatureMiddleware`

`src/common/middleware/webhook-signature.middleware.spec.ts` already exists in
the current checkout. Extend that file rather than creating a duplicate. Keep
the existing valid-signature and invalid-signature checks, and cover:

- Missing signatures (`401`) and missing/empty raw bodies (`403`).
- Invalid, malformed, and unsupported signature values (`403`), with no call to
  `next`; valid signatures should call `next`.
- Supported header formats, including `sha256=` and provider headers, and
  provider-specific secrets with fallback to the default secret.
- A realistically larger raw body to confirm the signature is calculated from
  the exact raw bytes.

There is no payload-size limit in this middleware. Do not assert a size-based
rejection or introduce one as part of this test-only work.

## #402 — `HttpCacheInterceptor`

Add `src/common/cache/cache.interceptor.spec.ts` to cover:

- Requests without cache metadata and non-`GET` requests bypassing the cache.
- Cache hits returning the cached value, setting `X-Cache-Status: HIT`, and not
  invoking the handler.
- Cache misses setting `X-Cache-Status: MISS`, invoking the handler, and
  writing the emitted value with the derived key and configured TTL.
- Cache keys incorporating route parameters and query values.
- Handler errors propagating without being cached.

Mock the reflector, execution context, cache service, and call handler; do not
connect to Redis or other infrastructure.

## #401 — `TransformInterceptor`

Add `src/common/interceptors/transform.interceptor.spec.ts` to cover:

- Ordinary values wrapped as `{ success: true, data, timestamp }`, with a valid
  ISO timestamp.
- `StreamableFile` values returned unchanged.
- Upstream errors propagating unchanged.
- Nullish and primitive values retaining their original `data` value.

This interceptor does not make request decisions or inspect headers/tokens or
payload sizes; tests should focus on its response transformation contract.

## Validation for the implementation work

Run the four focused specs together:

```bash
npm test -- --runInBand \
  common/middleware/rate-limit.middleware.spec.ts \
  common/middleware/webhook-signature.middleware.spec.ts \
  common/cache/cache.interceptor.spec.ts \
  common/interceptors/transform.interceptor.spec.ts
```

Then run `npm run build` to catch type errors. The test implementation should
remain isolated from production code unless a failing test demonstrates a
specific bug that is separately agreed as in scope.
