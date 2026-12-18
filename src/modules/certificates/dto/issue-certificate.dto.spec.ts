import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  IssueCertificateDto,
  RevokeCertificateDto,
  UpdateCertificateTxHashDto,
} from './issue-certificate.dto';

const STUDENT_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
const COURSE_ID = '68b7e890-1c2d-4e5f-8a6b-7c8d9e0f1a2b';
const TX_HASH = '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08';

describe('IssueCertificateDto', () => {
  it('should pass validation with valid UUID studentId and courseId', async () => {
    const dto = plainToInstance(IssueCertificateDto, {
      studentId: STUDENT_ID,
      courseId: COURSE_ID,
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.studentId).toBe(STUDENT_ID);
    expect(dto.courseId).toBe(COURSE_ID);
  });

  it('should fail validation when studentId is omitted', async () => {
    const dto = plainToInstance(IssueCertificateDto, {
      courseId: COURSE_ID,
    });

    const errors = await validate(dto);

    const studentIdError = errors.find((error) => error.property === 'studentId');

    expect(studentIdError).toBeDefined();
    expect(studentIdError?.constraints).toBeDefined();
    expect(studentIdError?.constraints?.isUuid).toBeDefined();
  });

  it('should fail validation when courseId is omitted', async () => {
    const dto = plainToInstance(IssueCertificateDto, {
      studentId: STUDENT_ID,
    });

    const errors = await validate(dto);

    const courseIdError = errors.find((error) => error.property === 'courseId');

    expect(courseIdError).toBeDefined();
    expect(courseIdError?.constraints).toBeDefined();
    expect(courseIdError?.constraints?.isUuid).toBeDefined();
  });

  it('should fail validation with an IsUUID error when studentId is not a UUID', async () => {
    const dto = plainToInstance(IssueCertificateDto, {
      studentId: 'not-a-uuid',
      courseId: COURSE_ID,
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('studentId');
    expect(errors[0].constraints?.isUuid).toBeDefined();
  });

  it('should fail validation with an IsUUID error when courseId is a number', async () => {
    const dto = plainToInstance(IssueCertificateDto, {
      studentId: STUDENT_ID,
      courseId: 123,
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('courseId');
    expect(errors[0].constraints?.isUuid).toBeDefined();
  });

  it('should fail validation with an IsUUID error when courseId is null', async () => {
    const dto = plainToInstance(IssueCertificateDto, {
      studentId: STUDENT_ID,
      courseId: null,
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('courseId');
    expect(errors[0].constraints?.isUuid).toBeDefined();
  });
});

describe('UpdateCertificateTxHashDto', () => {
  it('should pass validation with a 64-character hexadecimal txHash', async () => {
    const dto = plainToInstance(UpdateCertificateTxHashDto, {
      txHash: TX_HASH,
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.txHash).toBe(TX_HASH);
  });

  it('should pass validation with an uppercase hexadecimal txHash', async () => {
    const uppercaseHash = TX_HASH.toUpperCase();
    const dto = plainToInstance(UpdateCertificateTxHashDto, {
      txHash: uppercaseHash,
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.txHash).toBe(uppercaseHash);
  });

  it('should fail validation when txHash is omitted', async () => {
    const dto = plainToInstance(UpdateCertificateTxHashDto, {});

    const errors = await validate(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('txHash');
    expect(errors[0].constraints?.isString).toBeDefined();
  });

  it('should fail validation when txHash is one character short', async () => {
    const dto = plainToInstance(UpdateCertificateTxHashDto, {
      txHash: TX_HASH.slice(0, 63),
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('txHash');
    expect(errors[0].constraints?.matches).toBeDefined();
  });

  it('should fail validation when txHash is one character too long', async () => {
    const dto = plainToInstance(UpdateCertificateTxHashDto, {
      txHash: `${TX_HASH}0`,
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('txHash');
    expect(errors[0].constraints?.matches).toBeDefined();
  });

  it('should fail validation when txHash contains non-hexadecimal characters', async () => {
    const dto = plainToInstance(UpdateCertificateTxHashDto, {
      txHash: 'z'.repeat(64),
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('txHash');
    expect(errors[0].constraints?.matches).toBeDefined();
  });

  it('should fail validation with an IsString error when txHash is a number', async () => {
    const dto = plainToInstance(UpdateCertificateTxHashDto, {
      txHash: 123,
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('txHash');
    expect(errors[0].constraints?.isString).toBeDefined();
  });
});

describe('RevokeCertificateDto', () => {
  it('should pass validation when reason is omitted because it is optional', async () => {
    const dto = plainToInstance(RevokeCertificateDto, {});

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.reason).toBeUndefined();
  });

  it('should pass validation with a valid string reason', async () => {
    const dto = plainToInstance(RevokeCertificateDto, {
      reason: 'Issued in error',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.reason).toBe('Issued in error');
  });

  it('should fail validation with an IsString error when reason is a number', async () => {
    const dto = plainToInstance(RevokeCertificateDto, {
      reason: 123,
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('reason');
    expect(errors[0].constraints?.isString).toBeDefined();
  });

  it('should fail validation with an IsString error when reason is an object', async () => {
    const dto = plainToInstance(RevokeCertificateDto, {
      reason: { text: 'Issued in error' },
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('reason');
    expect(errors[0].constraints?.isString).toBeDefined();
  });
});
