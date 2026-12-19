# Controller Testing Gaps Documentation

This document outlines identified controller testing gaps in the SorobanLard backend codebase that need to be addressed.

---

## Issue #380: Add unit tests for SmsController

**File:** `src/modules/notifications/sms.controller.ts`  
**Status:** ❌ No test file exists  
**Priority:** High  
**Related Issue:** https://github.com/soyaya/SLBackend/issues/380

### Problem
`SmsController` has no `.spec.ts` test file. Controller tests are critical because they verify:
- Guard and role wiring (`JwtAuthGuard`, `RolesGuard`)
- DTO validation is properly applied to each route
- Authorization logic works as expected
- Not just the underlying service logic

### Proposed Solution
Create `src/modules/notifications/sms.controller.spec.ts` with:

1. **Mock the injected service** and assert each route delegates correctly
2. **Test guard/decorator presence** on protected routes using Reflector metadata checks
3. **Catch accidental removal** of `@UseGuards`/`@Roles` decorators

### Test Cases to Cover
- [ ] Controller instantiation with mocked dependencies
- [ ] Each route delegates to the correct service method
- [ ] Guards are properly applied (`JwtAuthGuard`, `RolesGuard`)
- [ ] Role decorators are present on admin/instructor-only endpoints
- [ ] DTO validation is enforced on request bodies
- [ ] SMS sending endpoints work correctly
- [ ] Error handling for failed SMS delivery
- [ ] Rate limiting for SMS endpoints

### Example Test Structure
```typescript
describe('SmsController', () => {
  let controller: SmsController;
  let service: MockType<SmsService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SmsController],
      providers: [
        {
          provide: SmsService,
          useFactory: mockSmsService,
        },
      ],
    }).compile();

    controller = module.get<SmsController>(SmsController);
    service = module.get(SmsService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('Guards and Decorators', () => {
    it('should have JwtAuthGuard applied to protected routes', () => {
      const guards = Reflect.getMetadata('__guards__', SmsController.prototype.sendSms);
      expect(guards).toContain(JwtAuthGuard);
    });

    it('should have RolesGuard applied', () => {
      const guards = Reflect.getMetadata('__guards__', SmsController.prototype.sendSms);
      expect(guards).toContain(RolesGuard);
    });

    it('should have correct roles for admin-only endpoints', () => {
      const roles = Reflect.getMetadata('roles', SmsController.prototype.sendBulkSms);
      expect(roles).toContain('admin');
    });
  });

  describe('sendSms', () => {
    it('should delegate to service and return result', async () => {
      const dto = { phoneNumber: '+1234567890', message: 'Test' };
      const expectedResult = { success: true, messageId: '123' };
      
      service.sendSms.mockResolvedValue(expectedResult);

      const result = await controller.sendSms(dto);

      expect(service.sendSms).toHaveBeenCalledWith(dto);
      expect(result).toEqual(expectedResult);
    });
  });
});
```

---

## Issue #381: Add unit tests for UsersController

**File:** `src/modules/users/users.controller.ts`  
**Status:** ❌ No test file exists  
**Priority:** High  
**Related Issue:** https://github.com/soyaya/SLBackend/issues/381

### Problem
`UsersController` has no `.spec.ts` test file. This is a core controller handling user management functionality and needs comprehensive testing.

### Proposed Solution
Create `src/modules/users/users.controller.spec.ts` with:

1. **Mock the injected UsersService**
2. **Assert each route delegates correctly**
3. **Test guard/decorator presence** using Reflector metadata
4. **Verify role-based access control** is properly configured

### Test Cases to Cover
- [ ] Controller instantiation with mocked dependencies
- [ ] GET /users - list users (admin only)
- [ ] GET /users/:id - get user by ID
- [ ] PATCH /users/:id - update user
- [ ] DELETE /users/:id - delete user (admin only)
- [ ] GET /users/profile - get current user profile
- [ ] PATCH /users/profile - update current user profile
- [ ] Guards are properly applied to each route
- [ ] Role decorators restrict admin-only endpoints
- [ ] DTO validation works on update endpoints
- [ ] Query parameters (pagination, filtering) are handled
- [ ] Error handling for not found users

### Example Test Structure
```typescript
describe('UsersController', () => {
  let controller: UsersController;
  let service: MockType<UsersService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        {
          provide: UsersService,
          useFactory: mockUsersService,
        },
      ],
    }).compile();

    controller = module.get<UsersController>(UsersController);
    service = module.get(UsersService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('Guards and Decorators', () => {
    it('should have JwtAuthGuard applied', () => {
      const guards = Reflect.getMetadata('__guards__', UsersController);
      expect(guards).toBeDefined();
    });

    it('should restrict admin endpoints with Roles decorator', () => {
      const roles = Reflect.getMetadata('roles', UsersController.prototype.deleteUser);
      expect(roles).toContain('admin');
    });
  });

  describe('findAll', () => {
    it('should return paginated users list', async () => {
      const query = { page: 1, limit: 10 };
      const expectedResult = {
        data: [{ id: 1, email: 'test@example.com' }],
        total: 1,
        page: 1,
        limit: 10,
      };

      service.findAll.mockResolvedValue(expectedResult);

      const result = await controller.findAll(query);

      expect(service.findAll).toHaveBeenCalledWith(query);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('findOne', () => {
    it('should return a single user by ID', async () => {
      const userId = '1';
      const expectedUser = { id: 1, email: 'test@example.com' };

      service.findOne.mockResolvedValue(expectedUser);

      const result = await controller.findOne(userId);

      expect(service.findOne).toHaveBeenCalledWith(userId);
      expect(result).toEqual(expectedUser);
    });
  });
});
```

---

## Issue #382: Add unit tests for ReviewsController

**File:** `src/modules/reviews/reviews.controller.ts`  
**Status:** ❌ No test file exists  
**Priority:** High  
**Related Issue:** https://github.com/soyaya/SLBackend/issues/382

### Problem
`ReviewsController` has no `.spec.ts` test file. This controller handles course reviews and ratings, which are important for platform quality.

### Proposed Solution
Create `src/modules/reviews/reviews.controller.spec.ts` with:

1. **Mock the injected ReviewsService**
2. **Assert each route delegates correctly**
3. **Test guard/decorator presence**
4. **Verify authorization** (students can only review enrolled courses)

### Test Cases to Cover
- [ ] Controller instantiation with mocked dependencies
- [ ] POST /reviews - create review (authenticated students only)
- [ ] GET /reviews - list reviews with filtering
- [ ] GET /reviews/:id - get review by ID
- [ ] PATCH /reviews/:id - update own review
- [ ] DELETE /reviews/:id - delete own review
- [ ] GET /courses/:courseId/reviews - get reviews for a course
- [ ] Guards are properly applied
- [ ] DTO validation for create/update review
- [ ] Rating validation (1-5 stars)
- [ ] Only enrolled students can review
- [ ] Only review author can update/delete
- [ ] Query filters (course, rating, date range)

### Example Test Structure
```typescript
describe('ReviewsController', () => {
  let controller: ReviewsController;
  let service: MockType<ReviewsService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ReviewsController],
      providers: [
        {
          provide: ReviewsService,
          useFactory: mockReviewsService,
        },
      ],
    }).compile();

    controller = module.get<ReviewsController>(ReviewsController);
    service = module.get(ReviewsService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('Guards and Decorators', () => {
    it('should have JwtAuthGuard on create review', () => {
      const guards = Reflect.getMetadata('__guards__', ReviewsController.prototype.create);
      expect(guards).toContain(JwtAuthGuard);
    });

    it('should require student role for review creation', () => {
      const roles = Reflect.getMetadata('roles', ReviewsController.prototype.create);
      expect(roles).toContain('student');
    });
  });

  describe('create', () => {
    it('should create a new review', async () => {
      const createDto = {
        courseId: 1,
        rating: 5,
        comment: 'Great course!',
      };
      const user = { id: 1, role: 'student' };
      const expectedReview = { id: 1, ...createDto, userId: user.id };

      service.create.mockResolvedValue(expectedReview);

      const result = await controller.create(createDto, user);

      expect(service.create).toHaveBeenCalledWith(createDto, user.id);
      expect(result).toEqual(expectedReview);
    });
  });

  describe('findByCourse', () => {
    it('should return reviews for a specific course', async () => {
      const courseId = '1';
      const query = { page: 1, limit: 10 };
      const expectedResult = {
        data: [{ id: 1, courseId: 1, rating: 5 }],
        total: 1,
        averageRating: 5,
      };

      service.findByCourse.mockResolvedValue(expectedResult);

      const result = await controller.findByCourse(courseId, query);

      expect(service.findByCourse).toHaveBeenCalledWith(courseId, query);
      expect(result).toEqual(expectedResult);
    });
  });
});
```

---

## Issue #384: Add unit tests for LeaderboardController

**File:** `src/modules/gamification/leaderboard.controller.ts`  
**Status:** ❌ No test file exists  
**Priority:** Medium  
**Related Issue:** https://github.com/soyaya/SLBackend/issues/384

### Problem
`LeaderboardController` has no `.spec.ts` test file. This controller handles gamification leaderboard functionality.

### Proposed Solution
Create `src/modules/gamification/leaderboard.controller.spec.ts` with:

1. **Mock the injected LeaderboardService**
2. **Assert each route delegates correctly**
3. **Test guard/decorator presence**
4. **Verify leaderboard calculation logic delegation**

### Test Cases to Cover
- [ ] Controller instantiation with mocked dependencies
- [ ] GET /leaderboard - get global leaderboard
- [ ] GET /leaderboard/course/:courseId - get course-specific leaderboard
- [ ] GET /leaderboard/user/:userId - get user rank and stats
- [ ] Guards are properly applied
- [ ] Query parameters (timeframe, limit, offset)
- [ ] Response includes rank, points, badges
- [ ] Pagination works correctly
- [ ] Cache headers are set for performance
- [ ] Error handling for invalid course/user IDs

### Example Test Structure
```typescript
describe('LeaderboardController', () => {
  let controller: LeaderboardController;
  let service: MockType<LeaderboardService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LeaderboardController],
      providers: [
        {
          provide: LeaderboardService,
          useFactory: mockLeaderboardService,
        },
      ],
    }).compile();

    controller = module.get<LeaderboardController>(LeaderboardController);
    service = module.get(LeaderboardService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('Guards and Decorators', () => {
    it('should have JwtAuthGuard applied', () => {
      const guards = Reflect.getMetadata('__guards__', LeaderboardController.prototype.getGlobal);
      expect(guards).toContain(JwtAuthGuard);
    });
  });

  describe('getGlobal', () => {
    it('should return global leaderboard', async () => {
      const query = { limit: 10, timeframe: 'week' };
      const expectedResult = {
        leaderboard: [
          { rank: 1, userId: 1, username: 'User1', points: 1000 },
          { rank: 2, userId: 2, username: 'User2', points: 900 },
        ],
        total: 2,
      };

      service.getGlobalLeaderboard.mockResolvedValue(expectedResult);

      const result = await controller.getGlobal(query);

      expect(service.getGlobalLeaderboard).toHaveBeenCalledWith(query);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('getCourseLeaderboard', () => {
    it('should return course-specific leaderboard', async () => {
      const courseId = '1';
      const query = { limit: 10 };
      const expectedResult = {
        courseId: 1,
        leaderboard: [
          { rank: 1, userId: 1, points: 500 },
        ],
      };

      service.getCourseLeaderboard.mockResolvedValue(expectedResult);

      const result = await controller.getCourseLeaderboard(courseId, query);

      expect(service.getCourseLeaderboard).toHaveBeenCalledWith(courseId, query);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('getUserRank', () => {
    it('should return user rank and stats', async () => {
      const userId = '1';
      const expectedResult = {
        userId: 1,
        globalRank: 42,
        points: 750,
        badges: ['early-bird', 'course-completionist'],
      };

      service.getUserRank.mockResolvedValue(expectedResult);

      const result = await controller.getUserRank(userId);

      expect(service.getUserRank).toHaveBeenCalledWith(userId);
      expect(result).toEqual(expectedResult);
    });
  });
});
```

---

## Priority and Impact

### High Priority
- **UsersController** (#381) - Core user management functionality
- **ReviewsController** (#382) - Important for platform quality and trust
- **SmsController** (#380) - Critical notification system

### Medium Priority
- **LeaderboardController** (#384) - Gamification feature, less critical but important for engagement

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
   - Controllers: 90%+ coverage
   - All routes must be tested
   - Guards and decorators must be verified

### Mock Factory Pattern

```typescript
type MockType<T> = {
  [P in keyof T]?: jest.Mock<any, any>;
};

const mockServiceFactory = (): MockType<ServiceClass> => ({
  findAll: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
});
```

### Testing Reflector Metadata

```typescript
import { Reflector } from '@nestjs/core';

// Check for guards
const guards = Reflector.createDecorator<Type<CanActivate>[]>();
const controllerGuards = Reflect.getMetadata('__guards__', Controller);

// Check for roles
const roles = Reflect.getMetadata('roles', Controller.prototype.methodName);
expect(roles).toContain('admin');
```

### Running Tests

```bash
# Run all tests
npm run test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:cov

# Run specific test file
npm run test -- users.controller.spec.ts
```

---

## Related Documentation

- [NestJS Testing Documentation](https://docs.nestjs.com/fundamentals/testing)
- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [NestJS Controllers Documentation](https://docs.nestjs.com/controllers)
- [NestJS Guards Documentation](https://docs.nestjs.com/guards)

---

## Contributing

When implementing these tests:

1. Create a new branch: `git checkout -b test/issue-###-controller-name`
2. Add the test file following the structure above
3. Ensure all tests pass: `npm run test`
4. Check coverage: `npm run test:cov`
5. Commit with descriptive message: `test: Add unit tests for ControllerName (closes #XXX)`
6. Push and create PR referencing the issue

---

## Test Coverage Goals

| Controller | Current Coverage | Target Coverage | Priority |
|------------|------------------|-----------------|----------|
| SmsController | 0% | 90%+ | High |
| UsersController | 0% | 95%+ | High |
| ReviewsController | 0% | 90%+ | High |
| LeaderboardController | 0% | 85%+ | Medium |

---

**Last Updated:** December 19, 2026  
**Maintained By:** SorobanLard Development Team
