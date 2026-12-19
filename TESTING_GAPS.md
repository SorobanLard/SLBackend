# Testing Gaps Documentation

This document outlines identified testing gaps in the SorobanLard backend codebase that need to be addressed.

---

## Issue #393: Add unit tests for DbBackupVerificationController

**File:** `src/modules/backups/db-backup-verification.controller.ts`  
**Status:** ❌ No test file exists  
**Priority:** High  
**Related Issue:** https://github.com/ikufidelade1-cpu/SLBackend/issues/393

### Problem
`DbBackupVerificationController` has no `.spec.ts` test file. Controller tests are critical because they verify:
- Guard and role wiring (`JwtAuthGuard`, `RolesGuard`)
- DTO validation is properly applied to each route
- Authorization logic works as expected
- Not just the underlying service logic

### Proposed Solution
Create `src/modules/backups/db-backup-verification.controller.spec.ts` with:

1. **Mock the injected service** and assert each route delegates correctly
2. **Test guard/decorator presence** on protected routes using Reflector metadata checks
3. **Catch accidental removal** of `@UseGuards`/`@Roles` decorators

### Test Cases to Cover
- [ ] Controller instantiation with mocked dependencies
- [ ] Each route delegates to the correct service method
- [ ] Guards are properly applied (`JwtAuthGuard`, `RolesGuard`)
- [ ] Role decorators are present on protected endpoints
- [ ] DTO validation is enforced on request bodies
- [ ] Proper HTTP status codes are returned
- [ ] Error handling and edge cases

### Example Test Structure
```typescript
describe('DbBackupVerificationController', () => {
  let controller: DbBackupVerificationController;
  let service: MockType<DbBackupVerificationService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DbBackupVerificationController],
      providers: [
        {
          provide: DbBackupVerificationService,
          useFactory: mockDbBackupVerificationService,
        },
      ],
    }).compile();

    controller = module.get<DbBackupVerificationController>(DbBackupVerificationController);
    service = module.get(DbBackupVerificationService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('Guards and Decorators', () => {
    it('should have JwtAuthGuard applied', () => {
      const guards = Reflect.getMetadata('__guards__', DbBackupVerificationController);
      expect(guards).toContain(JwtAuthGuard);
    });

    it('should have RolesGuard applied', () => {
      const guards = Reflect.getMetadata('__guards__', DbBackupVerificationController);
      expect(guards).toContain(RolesGuard);
    });
  });

  // Add route-specific tests here
});
```

---

## Issue #394: Add unit tests for TopCoursesController

**File:** `src/modules/reports/top-courses.controller.ts`  
**Status:** ❌ No test file exists  
**Priority:** High  
**Related Issue:** https://github.com/ikufidelade1-cpu/SLBackend/issues/394

### Problem
`TopCoursesController` has no `.spec.ts` test file. This controller handles reporting functionality and needs tests to verify:
- Guard and role wiring is correct
- DTO validation works properly
- Routes are protected appropriately
- Service delegation is correct

### Proposed Solution
Create `src/modules/reports/top-courses.controller.spec.ts` with:

1. **Mock the injected service** (TopCoursesService or similar)
2. **Assert each route delegates correctly** to service methods
3. **Test guard/decorator presence** using Reflector metadata
4. **Verify role-based access control** is properly configured

### Test Cases to Cover
- [ ] Controller instantiation with mocked dependencies
- [ ] Each route delegates to the correct service method
- [ ] Guards are properly applied (`JwtAuthGuard`, `RolesGuard`)
- [ ] Role decorators are present (e.g., `@Roles('admin', 'instructor')`)
- [ ] Query parameter validation and transformation
- [ ] Pagination parameters are handled correctly
- [ ] Response formatting matches expected structure
- [ ] Error handling for invalid requests

### Example Test Structure
```typescript
describe('TopCoursesController', () => {
  let controller: TopCoursesController;
  let service: MockType<TopCoursesService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TopCoursesController],
      providers: [
        {
          provide: TopCoursesService,
          useFactory: mockTopCoursesService,
        },
      ],
    }).compile();

    controller = module.get<TopCoursesController>(TopCoursesController);
    service = module.get(TopCoursesService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('Guards and Decorators', () => {
    it('should have JwtAuthGuard applied to protected routes', () => {
      const metadata = Reflect.getMetadata('__guards__', TopCoursesController);
      expect(metadata).toBeDefined();
    });
  });

  // Add route-specific tests here
});
```

---

## Issue #395: Add unit tests for JwtAuthGuard

**File:** `src/common/guards/jwt-auth.guard.ts`  
**Status:** ❌ No test file exists  
**Priority:** Critical  
**Related Issue:** https://github.com/ikufidelade1-cpu/SLBackend/issues/395

### Problem
`JwtAuthGuard` is a JWT authentication guard with no `.spec.ts` file. This is **critical** because:
- It sits on the request path for every protected route
- Any regression affects the entire application's security
- It's a core security component that must be thoroughly tested

### Proposed Solution
Create `src/common/guards/jwt-auth.guard.spec.ts` with comprehensive tests covering:

1. **Main behavior** - token validation, guard decision logic
2. **Edge cases** - missing headers, invalid tokens, expired tokens
3. **Security scenarios** - oversized payloads, malformed tokens
4. **Error responses** - correct HTTP status codes and messages

### Test Cases to Cover
- [ ] Guard allows requests with valid JWT tokens
- [ ] Guard blocks requests without Authorization header
- [ ] Guard blocks requests with invalid JWT tokens
- [ ] Guard blocks requests with expired JWT tokens
- [ ] Guard blocks requests with malformed Authorization header
- [ ] Guard handles oversized tokens gracefully
- [ ] Guard returns correct error responses (401 Unauthorized)
- [ ] Guard extracts user data correctly from valid tokens
- [ ] Guard handles JwtService errors appropriately
- [ ] Guard respects the execution context (HTTP, WebSocket, etc.)

### Example Test Structure
```typescript
describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;
  let jwtService: MockType<JwtService>;
  let reflector: MockType<Reflector>;

  beforeEach(() => {
    jwtService = {
      verify: jest.fn(),
    };
    reflector = {
      get: jest.fn(),
    };
    guard = new JwtAuthGuard(jwtService as any, reflector as any);
  });

  describe('canActivate', () => {
    it('should return true for valid JWT token', async () => {
      const mockContext = createMockExecutionContext({
        headers: { authorization: 'Bearer valid.jwt.token' },
      });

      jwtService.verify.mockReturnValue({ userId: 1, email: 'test@example.com' });

      const result = await guard.canActivate(mockContext);
      expect(result).toBe(true);
    });

    it('should throw UnauthorizedException when Authorization header is missing', async () => {
      const mockContext = createMockExecutionContext({
        headers: {},
      });

      await expect(guard.canActivate(mockContext)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException for invalid token', async () => {
      const mockContext = createMockExecutionContext({
        headers: { authorization: 'Bearer invalid.token' },
      });

      jwtService.verify.mockImplementation(() => {
        throw new Error('Invalid token');
      });

      await expect(guard.canActivate(mockContext)).rejects.toThrow(UnauthorizedException);
    });

    // Add more test cases here
  });
});
```

---

## Issue #396: Add unit tests for RolesGuard

**File:** `src/common/guards/roles.guard.ts`  
**Status:** ❌ No test file exists  
**Priority:** Critical  
**Related Issue:** https://github.com/ikufidelade1-cpu/SLBackend/issues/396

### Problem
`RolesGuard` is an RBAC (Role-Based Access Control) guard with no `.spec.ts` file. This is **critical** because:
- It sits on the request path for every role-protected route
- Any regression affects application-wide authorization
- It's a core security component for access control

### Proposed Solution
Create `src/common/guards/roles.guard.spec.ts` with comprehensive tests covering:

1. **Main behavior** - role checking, access control decisions
2. **Edge cases** - missing roles, invalid roles, multiple roles
3. **Metadata handling** - reading `@Roles` decorator metadata
4. **Integration** - works correctly with request user object

### Test Cases to Cover
- [ ] Guard allows requests when user has required role
- [ ] Guard blocks requests when user lacks required role
- [ ] Guard allows requests when user has ANY of the required roles
- [ ] Guard allows requests when no roles are required (public route)
- [ ] Guard blocks requests when user object is missing
- [ ] Guard blocks requests when user.roles is missing
- [ ] Guard handles empty roles array correctly
- [ ] Guard handles case-sensitive role names correctly
- [ ] Guard reads roles metadata from Reflector correctly
- [ ] Guard returns false (not exception) for unauthorized access

### Example Test Structure
```typescript
describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: MockType<Reflector>;

  beforeEach(() => {
    reflector = {
      get: jest.fn(),
    };
    guard = new RolesGuard(reflector as any);
  });

  describe('canActivate', () => {
    it('should return true when user has required role', () => {
      const mockContext = createMockExecutionContext({
        user: { id: 1, roles: ['admin'] },
      });

      reflector.get.mockReturnValue(['admin']);

      const result = guard.canActivate(mockContext);
      expect(result).toBe(true);
    });

    it('should return false when user lacks required role', () => {
      const mockContext = createMockExecutionContext({
        user: { id: 1, roles: ['student'] },
      });

      reflector.get.mockReturnValue(['admin']);

      const result = guard.canActivate(mockContext);
      expect(result).toBe(false);
    });

    it('should return true when user has ANY of the required roles', () => {
      const mockContext = createMockExecutionContext({
        user: { id: 1, roles: ['instructor'] },
      });

      reflector.get.mockReturnValue(['admin', 'instructor']);

      const result = guard.canActivate(mockContext);
      expect(result).toBe(true);
    });

    it('should return true when no roles are required', () => {
      const mockContext = createMockExecutionContext({
        user: { id: 1, roles: ['student'] },
      });

      reflector.get.mockReturnValue(undefined);

      const result = guard.canActivate(mockContext);
      expect(result).toBe(true);
    });

    // Add more test cases here
  });
});
```

---

## Priority and Impact

### Critical Priority
- **JwtAuthGuard** (#395) - Core authentication, affects all protected routes
- **RolesGuard** (#396) - Core authorization, affects all role-protected routes

### High Priority
- **DbBackupVerificationController** (#393) - Important system functionality
- **TopCoursesController** (#394) - Important reporting feature

---

## Implementation Guidelines

### General Testing Best Practices

1. **Use NestJS Testing utilities**
   ```typescript
   import { Test, TestingModule } from '@nestjs/testing';
   ```

2. **Mock external dependencies**
   ```typescript
   const mockService = {
     method: jest.fn(),
   };
   ```

3. **Test isolation** - Each test should be independent

4. **Clear test descriptions** - Use descriptive `describe` and `it` blocks

5. **AAA Pattern** - Arrange, Act, Assert in each test

6. **Coverage targets**
   - Guards: 100% coverage (critical security components)
   - Controllers: 90%+ coverage
   - Edge cases must be covered

### Running Tests

```bash
# Run all tests
npm run test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:cov

# Run specific test file
npm run test -- jwt-auth.guard.spec.ts
```

---

## Related Documentation

- [NestJS Testing Documentation](https://docs.nestjs.com/fundamentals/testing)
- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [NestJS Guards Documentation](https://docs.nestjs.com/guards)

---

## Contributing

When implementing these tests:

1. Create a new branch: `git checkout -b test/issue-###-component-name`
2. Add the test file following the structure above
3. Ensure all tests pass: `npm run test`
4. Check coverage: `npm run test:cov`
5. Commit with descriptive message: `test: Add unit tests for ComponentName (closes ####)`
6. Push and create PR referencing the issue

---

**Last Updated:** December 19, 2026  
**Maintained By:** SorobanLard Development Team
