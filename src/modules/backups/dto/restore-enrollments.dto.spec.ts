import { plainToInstance } from 'class-transformer';
import { ValidationError, validate } from 'class-validator';
import { EnrollmentStatus } from '@prisma/client';
import {
  EnrollmentConflictStrategy,
  RestoreEnrollmentRecordDto,
  RestoreEnrollmentsDto,
  RestoreLessonProgressDto,
} from './restore-enrollments.dto';

const collectProperties = (errors: ValidationError[]): string[] =>
  errors.flatMap((error) => [error.property, ...collectProperties(error.children ?? [])]);

const STUDENT_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa6';

const validLessonProgress = {
  lessonId: 'lesson-1',
  completed: true,
  watchedSecs: 120,
  completedAt: '2024-05-01T09:00:00.000Z',
};

const validEnrollment = {
  id: 'enr-1',
  studentId: STUDENT_ID,
  courseId: 'course-1',
  amountPaid: 15000,
  txHash: 'tx-abc123',
  status: EnrollmentStatus.ACTIVE,
  progressPercent: 45,
  completedAt: '2024-05-01T10:00:00.000Z',
  enrolledAt: '2024-04-01T08:30:00.000Z',
  lessonProgress: [validLessonProgress],
};

describe('RestoreEnrollmentsDto', () => {
  it('should pass validation with a fully populated payload', async () => {
    const dto = plainToInstance(RestoreEnrollmentsDto, {
      enrollments: [validEnrollment],
      conflictStrategy: EnrollmentConflictStrategy.OVERWRITE,
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.conflictStrategy).toBe(EnrollmentConflictStrategy.OVERWRITE);
    expect(dto.enrollments).toHaveLength(1);
    expect(dto.enrollments[0]).toBeInstanceOf(RestoreEnrollmentRecordDto);
    expect(dto.enrollments[0].lessonProgress?.[0]).toBeInstanceOf(RestoreLessonProgressDto);
  });

  it('should default conflictStrategy to undefined when omitted', async () => {
    const dto = plainToInstance(RestoreEnrollmentsDto, {
      enrollments: [validEnrollment],
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.conflictStrategy).toBeUndefined();
  });

  it('should accept every documented conflict strategy', async () => {
    for (const strategy of Object.values(EnrollmentConflictStrategy)) {
      const dto = plainToInstance(RestoreEnrollmentsDto, {
        enrollments: [{ studentId: STUDENT_ID, courseId: 'course-1', amountPaid: 0 }],
        conflictStrategy: strategy,
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.conflictStrategy).toBe(strategy);
    }
  });

  it('should fail validation when enrollments is omitted', async () => {
    const dto = plainToInstance(RestoreEnrollmentsDto, {});

    const errors = await validate(dto);

    const enrollmentsError = errors.find((error) => error.property === 'enrollments');

    expect(enrollmentsError).toBeDefined();
    expect(enrollmentsError?.constraints?.isArray).toBeDefined();
  });

  it('should fail validation with an ArrayMinSize error for an empty enrollments array', async () => {
    const dto = plainToInstance(RestoreEnrollmentsDto, {
      enrollments: [],
    });

    const errors = await validate(dto);

    const enrollmentsError = errors.find((error) => error.property === 'enrollments');

    expect(enrollmentsError?.constraints?.arrayMinSize).toBeDefined();
  });

  it('should fail validation when enrollments is not an array', async () => {
    const dto = plainToInstance(RestoreEnrollmentsDto, {
      enrollments: validEnrollment,
    });

    const errors = await validate(dto);

    expect(errors.map((error) => error.property)).toContain('enrollments');
  });

  it('should fail validation with an IsEnum error for an unknown conflict strategy', async () => {
    const dto = plainToInstance(RestoreEnrollmentsDto, {
      enrollments: [{ studentId: STUDENT_ID, courseId: 'course-1', amountPaid: 0 }],
      conflictStrategy: 'REPLACE_ALL',
    });

    const errors = await validate(dto);

    const strategyError = errors.find((error) => error.property === 'conflictStrategy');

    expect(strategyError?.constraints?.isEnum).toBeDefined();
  });

  it('should propagate nested validation failures when a record is missing studentId', async () => {
    const dto = plainToInstance(RestoreEnrollmentsDto, {
      enrollments: [{ courseId: 'course-1', amountPaid: 0 }],
    });

    const errors = await validate(dto);

    expect(errors.map((error) => error.property)).toContain('enrollments');
    expect(collectProperties(errors)).toContain('studentId');
  });

  it('should propagate nested validation failures when a record has an invalid amountPaid', async () => {
    const dto = plainToInstance(RestoreEnrollmentsDto, {
      enrollments: [{ studentId: STUDENT_ID, courseId: 'course-1', amountPaid: -1 }],
    });

    const errors = await validate(dto);

    expect(collectProperties(errors)).toContain('amountPaid');
  });

  it('should propagate nested validation failures when a record has an invalid status', async () => {
    const dto = plainToInstance(RestoreEnrollmentsDto, {
      enrollments: [
        { studentId: STUDENT_ID, courseId: 'course-1', amountPaid: 0, status: 'PAUSED' },
      ],
    });

    const errors = await validate(dto);

    expect(collectProperties(errors)).toContain('status');
  });

  it('should accept progressPercent boundary values of 0 and 100', async () => {
    const minEdge = plainToInstance(RestoreEnrollmentsDto, {
      enrollments: [
        { studentId: STUDENT_ID, courseId: 'course-1', amountPaid: 0, progressPercent: 0 },
      ],
    });
    const maxEdge = plainToInstance(RestoreEnrollmentsDto, {
      enrollments: [
        { studentId: STUDENT_ID, courseId: 'course-1', amountPaid: 0, progressPercent: 100 },
      ],
    });

    const minEdgeErrors = await validate(minEdge);
    const maxEdgeErrors = await validate(maxEdge);

    expect(minEdgeErrors).toHaveLength(0);
    expect(maxEdgeErrors).toHaveLength(0);
  });

  it('should reject progressPercent values outside the 0–100 range', async () => {
    const tooSmall = plainToInstance(RestoreEnrollmentsDto, {
      enrollments: [
        { studentId: STUDENT_ID, courseId: 'course-1', amountPaid: 0, progressPercent: -1 },
      ],
    });
    const tooLarge = plainToInstance(RestoreEnrollmentsDto, {
      enrollments: [
        { studentId: STUDENT_ID, courseId: 'course-1', amountPaid: 0, progressPercent: 101 },
      ],
    });

    const tooSmallErrors = await validate(tooSmall);
    const tooLargeErrors = await validate(tooLarge);

    expect(collectProperties(tooSmallErrors)).toContain('progressPercent');
    expect(collectProperties(tooLargeErrors)).toContain('progressPercent');
  });

  it('should reject a record whose completedAt is not an ISO date string', async () => {
    const dto = plainToInstance(RestoreEnrollmentsDto, {
      enrollments: [
        {
          studentId: STUDENT_ID,
          courseId: 'course-1',
          amountPaid: 0,
          completedAt: 'not-a-date',
        },
      ],
    });

    const errors = await validate(dto);

    expect(collectProperties(errors)).toContain('completedAt');
  });

  it('should keep a record valid when its optional fields are omitted', async () => {
    const dto = plainToInstance(RestoreEnrollmentsDto, {
      enrollments: [{ studentId: STUDENT_ID, courseId: 'course-1', amountPaid: 0 }],
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.enrollments[0].id).toBeUndefined();
    expect(dto.enrollments[0].lessonProgress).toBeUndefined();
  });

  it('should propagate nested lesson progress failures for an invalid watchedSecs value', async () => {
    const dto = plainToInstance(RestoreEnrollmentsDto, {
      enrollments: [
        {
          studentId: STUDENT_ID,
          courseId: 'course-1',
          amountPaid: 0,
          lessonProgress: [{ ...validLessonProgress, watchedSecs: -5 }],
        },
      ],
    });

    const errors = await validate(dto);

    expect(collectProperties(errors)).toContain('watchedSecs');
  });

  it('should propagate nested lesson progress failures when lessonId is missing', async () => {
    const dto = plainToInstance(RestoreEnrollmentsDto, {
      enrollments: [
        {
          studentId: STUDENT_ID,
          courseId: 'course-1',
          amountPaid: 0,
          lessonProgress: [{ completed: false }],
        },
      ],
    });

    const errors = await validate(dto);

    expect(collectProperties(errors)).toContain('lessonId');
  });
});
