import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { RequestCourseBackupDto } from './course-backup.dto';
import { QueryCourseBackupsDto } from './course-backup.dto';
import { CourseBackupStatus } from '../enums/course-backup-status.enum';

describe('RequestCourseBackupDto', () => {
  it('should pass validation with a valid string courseId', async () => {
    const dto = plainToInstance(RequestCourseBackupDto, {
      courseId: 'course-123',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.courseId).toBe('course-123');
  });

  it('should pass validation when courseId is omitted because it is optional', async () => {
    const dto = plainToInstance(RequestCourseBackupDto, {});

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.courseId).toBeUndefined();
  });

  it('should fail validation with an IsString error when courseId is a number', async () => {
    const dto = plainToInstance(RequestCourseBackupDto, {
      courseId: 123,
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('courseId');
    expect(errors[0].constraints).toBeDefined();
    expect(errors[0].constraints?.isString).toBeDefined();
  });

  it('should fail validation with an IsString error when courseId is an object', async () => {
    const dto = plainToInstance(RequestCourseBackupDto, {
      courseId: { id: 'course-123' },
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('courseId');
    expect(errors[0].constraints).toBeDefined();
    expect(errors[0].constraints?.isString).toBeDefined();
  });

  it('should fail validation with an IsString error when courseId is an array', async () => {
    const dto = plainToInstance(RequestCourseBackupDto, {
      courseId: ['course-123'],
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('courseId');
    expect(errors[0].constraints?.isString).toBeDefined();
  });

  it('should fail validation with an IsString error when courseId is null', async () => {
    const dto = plainToInstance(RequestCourseBackupDto, {
      courseId: null,
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('courseId');
    expect(errors[0].constraints?.isString).toBeDefined();
  });
});

describe('QueryCourseBackupsDto', () => {
  it('should pass validation with a valid CourseBackupStatus enum value', async () => {
    const dto = plainToInstance(QueryCourseBackupsDto, {
      status: CourseBackupStatus.COMPLETED,
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.status).toBe(CourseBackupStatus.COMPLETED);
  });

  it('should pass validation when status is omitted because it is optional', async () => {
    const dto = plainToInstance(QueryCourseBackupsDto, {});

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.status).toBeUndefined();
  });

  it('should fail validation with an IsEnum error for an invalid status', async () => {
    const dto = plainToInstance(QueryCourseBackupsDto, {
      status: 'NOT_A_VALID_STATUS',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('status');
    expect(errors[0].constraints).toBeDefined();
    expect(errors[0].constraints?.isEnum).toBeDefined();
  });

  it('should fail validation with an IsEnum error when status is a number', async () => {
    const dto = plainToInstance(QueryCourseBackupsDto, {
      status: 999,
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('status');
    expect(errors[0].constraints?.isEnum).toBeDefined();
  });

  it('should accept boolean values for isAutomatic', async () => {
    const dtoTrue = plainToInstance(QueryCourseBackupsDto, {
      isAutomatic: true,
    });
    const dtoFalse = plainToInstance(QueryCourseBackupsDto, {
      isAutomatic: false,
    });

    const errorsTrue = await validate(dtoTrue);
    const errorsFalse = await validate(dtoFalse);

    expect(errorsTrue).toHaveLength(0);
    expect(errorsFalse).toHaveLength(0);
    expect(dtoTrue.isAutomatic).toBe(true);
    expect(dtoFalse.isAutomatic).toBe(false);
  });

  it('should pass validation when isAutomatic is omitted because it is optional', async () => {
    const dto = plainToInstance(QueryCourseBackupsDto, {});

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.isAutomatic).toBeUndefined();
  });

  it('should fail validation with an IsBoolean error for an invalid isAutomatic value', async () => {
    const dto = plainToInstance(QueryCourseBackupsDto, {
      isAutomatic: 'not-a-boolean',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('isAutomatic');
    expect(errors[0].constraints).toBeDefined();
    expect(errors[0].constraints?.isBoolean).toBeDefined();
  });

  it('should transform isAutomatic via @Type(() => Boolean)', async () => {
    const dto = plainToInstance(QueryCourseBackupsDto, {
      isAutomatic: 'true',
    });

    expect(typeof dto.isAutomatic).toBe('boolean');
    expect(dto.isAutomatic).toBe(true);

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  it('should transform falsy string isAutomatic values to false via @Type(() => Boolean)', async () => {
    const dto = plainToInstance(QueryCourseBackupsDto, {
      isAutomatic: '',
    });

    expect(typeof dto.isAutomatic).toBe('boolean');
    expect(dto.isAutomatic).toBe(false);

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  it('should validate inherited PaginationQueryDto fields with valid page and limit', async () => {
    const dto = plainToInstance(QueryCourseBackupsDto, {
      page: 1,
      limit: 10,
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.page).toBe(1);
    expect(dto.limit).toBe(10);
  });

  it('should pass validation when inherited pagination fields are omitted', async () => {
    const dto = plainToInstance(QueryCourseBackupsDto, {});

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.page).toBeUndefined();
    expect(dto.limit).toBeUndefined();
  });

  it('should fail validation for invalid inherited pagination fields', async () => {
    const dto = plainToInstance(QueryCourseBackupsDto, {
      page: 'not-a-number',
      limit: 'not-a-number',
    });

    const errors = await validate(dto);

    const pageError = errors.find((error) => error.property === 'page');
    const limitError = errors.find((error) => error.property === 'limit');

    expect(pageError).toBeDefined();
    expect(limitError).toBeDefined();
    expect(pageError?.constraints).toBeDefined();
    expect(limitError?.constraints).toBeDefined();
  });

  it('should validate boundary values for inherited pagination fields deterministically', async () => {
    const dto = plainToInstance(QueryCourseBackupsDto, {
      page: 0,
      limit: 0,
    });

    const errors = await validate(dto);

    const pageError = errors.find((error) => error.property === 'page');
    const limitError = errors.find((error) => error.property === 'limit');

    expect(pageError).toBeDefined();
    expect(limitError).toBeDefined();
  });

  it('should pass validation with all valid fields combined', async () => {
    const dto = plainToInstance(QueryCourseBackupsDto, {
      status: CourseBackupStatus.COMPLETED,
      isAutomatic: true,
      page: 2,
      limit: 20,
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.status).toBe(CourseBackupStatus.COMPLETED);
    expect(dto.isAutomatic).toBe(true);
    expect(dto.page).toBe(2);
    expect(dto.limit).toBe(20);
  });
});