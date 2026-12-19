# Solution plan: issues #385 to #388

How each issue would be solved. This document only describes the approach; no spec files are added or changed here.

**Finding:** two of the four controllers have no spec (#387 and #388, so those issues are accurate). The other two (#385 and #386) already have specs that cover both things the issues ask for: delegation and guard/role metadata.

Tests use Jest (`npm test`). Follow the pattern in `learning-paths.controller.spec.ts`: build the controller with a mocked service, call each handler directly, and check metadata with `Reflect.getMetadata(GUARDS_METADATA, ...)` and `Reflect.getMetadata(ROLES_KEY, ...)`.

## #387: `QuizzesController` (new `src/modules/quizzes/quizzes.controller.spec.ts`)

No spec exists. The controller has `JwtAuthGuard` on the class and six routes.

- **Delegation** (mock `QuizzesService`):
  - `getQuestionsByLesson(lessonId, role)` calls `getQuestionsByLesson(lessonId, role)`.
  - `createQuestion(lessonId, dto, userId, role)` calls `createQuestion(lessonId, dto, userId, role)`.
  - `getQuestionById(id, role)`, `updateQuestion(id, dto, userId, role)`, `deleteQuestion(id, userId, role)` and `reorderQuestions(lessonId, dto, userId, role)` each pass their arguments through in that order.
  - The service's return value is returned unchanged.
- **Guards:** the class has `[JwtAuthGuard]`; `createQuestion`, `updateQuestion`, `deleteQuestion` and `reorderQuestions` have `[RolesGuard]` with roles `[INSTRUCTOR, ADMIN]`; `getQuestionsByLesson` and `getQuestionById` have no extra guard or roles (any signed-in user).
- **HTTP codes:** `createQuestion` has `@HttpCode(201)` and the update, delete and reorder routes have 200, checked with `Reflect.getMetadata('__httpCode__', ...)`.
- **Errors:** a service rejection (for example a `ForbiddenException` for a non-owner instructor) propagates unchanged.
- **DTO validation:** run `ValidationPipe` over `CreateQuestionDto`, `UpdateQuestionDto` and `ReorderQuestionsDto` with an invalid body and assert it fails; this is where the "invalid payloads" edge cases belong.

## #388: `QuizAttemptsController` (new `src/modules/quizzes/quiz-attempts.controller.spec.ts`)

No spec exists. `JwtAuthGuard` is on the class, with two routes under the same `quizzes` prefix.

- **Delegation** (mock `QuizAttemptsService`): `submitQuizAttempt(lessonId, dto, userId)` calls the service with the same three arguments; `getAttemptHistory(lessonId, userId)` calls `getAttemptHistory(userId, lessonId)`. Note the swapped argument order, which a test should pin down.
- **Guards:** the class has `[JwtAuthGuard]`, and neither handler has `RolesGuard` or roles (students submit attempts).
- **HTTP code:** `submitQuizAttempt` returns 200, not 201.
- **DTO validation:** an invalid `SubmitQuizAttemptDto` body (missing or wrongly typed answers) fails `ValidationPipe`.
- **Errors:** service errors propagate unchanged.

## #386: `LiveSessionsController` (existing `src/modules/live-sessions/live-sessions.controller.spec.ts`, 74 lines)

Covered: delegation for all five routes, `JwtAuthGuard` on `scheduleSession`, `updateSession` and `cancelSession`, and no guard on the two public GET routes.

Gaps: no role check on the write routes, which is correct only if any signed-in user may schedule sessions. Confirm that is intended, since the controller applies no `RolesGuard`. Add a test for service errors propagating. Otherwise this issue can be closed as done.

## #385: `LearningPathsController` (existing `src/modules/learning-paths/learning-paths.controller.spec.ts`, 114 lines)

Covered: delegation for every route (including `includeAll` for admins and non-admins), and class-level `JwtAuthGuard` and `RolesGuard` with the role metadata per route.

Gaps: none meaningful; optionally add a service-error propagation test. This issue can be closed as done.

## Order

1. #387 and #388 (new files; these are the real work).
2. #386 and #385 (verify, optional small additions, then close).
