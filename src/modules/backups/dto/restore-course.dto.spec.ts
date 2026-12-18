import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  RestoreCoursesDto,
  RestoreCourseBackupDto,
  RestoreModuleDto,
  RestoreLessonDto,
} from './restore-course.dto';

const validLesson = (): object => ({
  title: 'Intro Lesson',
  position: 0,
});

const validModule = (): object => ({
  title: 'Module One',
  position: 0,
});

const validCourse = (): object => ({
  id: 'course-abc',
  instructorAddress: '0xInstructor',
  title: 'My Course',
  category: 'Development',
  price: 49.99,
});

describe('RestoreLessonDto', () => {
  it('should pass validation with required fields only', async () => {
    const dto = plainToInstance(RestoreLessonDto, validLesson());

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  it('should pass validation with all optional fields provided', async () => {
    const dto = plainToInstance(RestoreLessonDto, {
      id: 'lesson-1',
      title: 'Full Lesson',
      description: 'A description',
      type: 'VIDEO',
      videoUrl: 'https://example.com/video',
      videoDuration: 120,
      content: 'Some content',
      resourceUrl: 'https://example.com/file.pdf',
      position: 1,
      isFree: true,
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  it('should fail validation when title is missing', async () => {
    const dto = plainToInstance(RestoreLessonDto, { position: 0 });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'title');
    expect(err).toBeDefined();
  });

  it('should fail validation when title exceeds 200 characters', async () => {
    const dto = plainToInstance(RestoreLessonDto, {
      title: 'a'.repeat(201),
      position: 0,
    });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'title');
    expect(err).toBeDefined();
    expect(err?.constraints?.maxLength).toBeDefined();
  });

  it('should pass validation when title is exactly 200 characters (boundary)', async () => {
    const dto = plainToInstance(RestoreLessonDto, {
      title: 'a'.repeat(200),
      position: 0,
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  it('should fail validation when position is missing', async () => {
    const dto = plainToInstance(RestoreLessonDto, { title: 'Lesson' });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'position');
    expect(err).toBeDefined();
  });

  it('should fail validation when position is below 0', async () => {
    const dto = plainToInstance(RestoreLessonDto, {
      title: 'Lesson',
      position: -1,
    });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'position');
    expect(err).toBeDefined();
    expect(err?.constraints?.min).toBeDefined();
  });

  it('should fail validation when isFree is not a boolean', async () => {
    const dto = plainToInstance(RestoreLessonDto, {
      title: 'Lesson',
      position: 0,
      isFree: 'yes',
    });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'isFree');
    expect(err).toBeDefined();
    expect(err?.constraints?.isBoolean).toBeDefined();
  });
});

describe('RestoreModuleDto', () => {
  it('should pass validation with required fields only', async () => {
    const dto = plainToInstance(RestoreModuleDto, validModule());

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  it('should pass validation with valid nested lessons', async () => {
    const dto = plainToInstance(RestoreModuleDto, {
      title: 'Module One',
      position: 0,
      lessons: [validLesson()],
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  it('should fail validation when title is missing', async () => {
    const dto = plainToInstance(RestoreModuleDto, { position: 0 });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'title');
    expect(err).toBeDefined();
  });

  it('should fail validation when title exceeds 200 characters', async () => {
    const dto = plainToInstance(RestoreModuleDto, {
      title: 'a'.repeat(201),
      position: 0,
    });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'title');
    expect(err).toBeDefined();
    expect(err?.constraints?.maxLength).toBeDefined();
  });

  it('should fail validation for a nested lesson with an invalid title', async () => {
    const dto = plainToInstance(RestoreModuleDto, {
      title: 'Module',
      position: 0,
      lessons: [{ position: 0 }],
    });

    const errors = await validate(dto);

    const moduleErr = errors.find((e) => e.property === 'lessons');
    expect(moduleErr).toBeDefined();
  });
});

describe('RestoreCourseBackupDto', () => {
  it('should pass validation with all required fields', async () => {
    const dto = plainToInstance(RestoreCourseBackupDto, validCourse());

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  it('should fail validation when id is missing', async () => {
    const { id: _id, ...rest } = validCourse() as any;
    const dto = plainToInstance(RestoreCourseBackupDto, rest);

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'id');
    expect(err).toBeDefined();
  });

  it('should fail validation when title exceeds 300 characters', async () => {
    const dto = plainToInstance(RestoreCourseBackupDto, {
      ...validCourse(),
      title: 'a'.repeat(301),
    });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'title');
    expect(err).toBeDefined();
    expect(err?.constraints?.maxLength).toBeDefined();
  });

  it('should pass validation when title is exactly 300 characters (boundary)', async () => {
    const dto = plainToInstance(RestoreCourseBackupDto, {
      ...validCourse(),
      title: 'a'.repeat(300),
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  it('should fail validation when price is below 0', async () => {
    const dto = plainToInstance(RestoreCourseBackupDto, {
      ...validCourse(),
      price: -1,
    });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'price');
    expect(err).toBeDefined();
    expect(err?.constraints?.min).toBeDefined();
  });

  it('should pass validation with valid nested modules', async () => {
    const dto = plainToInstance(RestoreCourseBackupDto, {
      ...validCourse(),
      modules: [{ title: 'Module One', position: 0 }],
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });
});

describe('RestoreCoursesDto', () => {
  it('should pass validation with one valid course', async () => {
    const dto = plainToInstance(RestoreCoursesDto, {
      courses: [validCourse()],
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  it('should pass validation with all optional fields', async () => {
    const dto = plainToInstance(RestoreCoursesDto, {
      courses: [validCourse()],
      scheduledFor: '2025-12-01T10:00:00.000Z',
      overwriteExisting: false,
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.scheduledFor).toBe('2025-12-01T10:00:00.000Z');
    expect(dto.overwriteExisting).toBe(false);
  });

  it('should fail validation when courses is empty', async () => {
    const dto = plainToInstance(RestoreCoursesDto, { courses: [] });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'courses');
    expect(err).toBeDefined();
    expect(err?.constraints?.arrayMinSize).toBeDefined();
  });

  it('should fail validation when courses is missing', async () => {
    const dto = plainToInstance(RestoreCoursesDto, {});

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'courses');
    expect(err).toBeDefined();
  });

  it('should fail validation when scheduledFor is not a valid ISO date string', async () => {
    const dto = plainToInstance(RestoreCoursesDto, {
      courses: [validCourse()],
      scheduledFor: 'not-a-date',
    });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'scheduledFor');
    expect(err).toBeDefined();
    expect(err?.constraints?.isDateString).toBeDefined();
  });

  it('should fail validation when overwriteExisting is not a boolean', async () => {
    const dto = plainToInstance(RestoreCoursesDto, {
      courses: [validCourse()],
      overwriteExisting: 'true',
    });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'overwriteExisting');
    expect(err).toBeDefined();
    expect(err?.constraints?.isBoolean).toBeDefined();
  });

  it('should fail validation for a nested invalid course', async () => {
    const dto = plainToInstance(RestoreCoursesDto, {
      courses: [{ id: 'x', instructorAddress: 'y', category: 'z', price: 10 }],
    });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'courses');
    expect(err).toBeDefined();
  });
});
