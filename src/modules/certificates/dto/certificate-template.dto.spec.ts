import { plainToInstance } from 'class-transformer';
import { ValidationError, validate } from 'class-validator';
import {
  CertificateBrandingDto,
  CertificateLayoutDto,
  CertificateSignatureDto,
  CreateCertificateTemplateDto,
  PreviewCertificateTemplateDto,
  QueryCertificateTemplatesDto,
  UpdateCertificateTemplateDto,
} from './certificate-template.dto';

const collectProperties = (errors: ValidationError[]): string[] =>
  errors.flatMap((error) => [error.property, ...collectProperties(error.children ?? [])]);

const validBranding = {
  organizationName: 'SorobanLard Academy',
  primaryColor: '#1A365D',
  secondaryColor: '#C9A227',
  logoUrl: 'https://cdn.sorobanlard.com/brand/logo.png',
  backgroundImageUrl: 'https://cdn.sorobanlard.com/brand/background.png',
  fontFamily: 'Times-Roman',
  footerText: 'Verify this credential at sorobanlard.com/certificates',
};

const validLayout = {
  orientation: 'LANDSCAPE',
  titleText: 'Certificate of Completion',
  subtitleText: 'Vocational Skills Programme',
  bodyText: 'This certifies that {{studentName}} completed {{courseTitle}}.',
  showQrCode: true,
  showIssueDate: true,
  showCertificateId: false,
  margin: 48,
};

const validSignature = {
  name: 'Ada Lovelace',
  label: 'Director of Education',
  title: 'PhD',
  imageUrl: 'https://cdn.sorobanlard.com/signatures/ada.png',
};

describe('CreateCertificateTemplateDto', () => {
  it('should pass validation with a fully populated payload', async () => {
    const dto = plainToInstance(CreateCertificateTemplateDto, {
      name: 'Tailoring — Classic Landscape',
      category: 'Tailoring',
      branding: validBranding,
      layout: validLayout,
      signatures: [validSignature],
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.name).toBe('Tailoring — Classic Landscape');
    expect(dto.category).toBe('Tailoring');
    expect(dto.branding).toBeInstanceOf(CertificateBrandingDto);
    expect(dto.layout).toBeInstanceOf(CertificateLayoutDto);
    expect(dto.signatures).toHaveLength(1);
    expect(dto.signatures?.[0]).toBeInstanceOf(CertificateSignatureDto);
  });

  it('should pass validation with only the required name and category', async () => {
    const dto = plainToInstance(CreateCertificateTemplateDto, {
      name: 'Minimal template',
      category: 'Tailoring',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.branding).toBeUndefined();
    expect(dto.layout).toBeUndefined();
    expect(dto.signatures).toBeUndefined();
  });

  it('should fail validation when name is omitted', async () => {
    const dto = plainToInstance(CreateCertificateTemplateDto, {
      category: 'Tailoring',
    });

    const errors = await validate(dto);

    expect(errors.map((error) => error.property)).toContain('name');
  });

  it('should fail validation with an IsNotEmpty error when name is an empty string', async () => {
    const dto = plainToInstance(CreateCertificateTemplateDto, {
      name: '',
      category: 'Tailoring',
    });

    const errors = await validate(dto);

    const nameError = errors.find((error) => error.property === 'name');

    expect(nameError?.constraints?.isNotEmpty).toBeDefined();
  });

  it('should fail validation with a MaxLength error when name exceeds 120 characters', async () => {
    const dto = plainToInstance(CreateCertificateTemplateDto, {
      name: 'a'.repeat(121),
      category: 'Tailoring',
    });

    const errors = await validate(dto);

    const nameError = errors.find((error) => error.property === 'name');

    expect(nameError?.constraints?.maxLength).toBeDefined();
  });

  it('should fail validation when category is omitted', async () => {
    const dto = plainToInstance(CreateCertificateTemplateDto, {
      name: 'Tailoring template',
    });

    const errors = await validate(dto);

    expect(errors.map((error) => error.property)).toContain('category');
  });

  it('should fail validation with an IsString error when category is a number', async () => {
    const dto = plainToInstance(CreateCertificateTemplateDto, {
      name: 'Tailoring template',
      category: 123,
    });

    const errors = await validate(dto);

    const categoryError = errors.find((error) => error.property === 'category');

    expect(categoryError?.constraints?.isString).toBeDefined();
  });

  it('should propagate nested validation failures for invalid branding', async () => {
    const dto = plainToInstance(CreateCertificateTemplateDto, {
      name: 'Tailoring template',
      category: 'Tailoring',
      branding: { ...validBranding, primaryColor: 'blue', logoUrl: 'not-a-url' },
    });

    const errors = await validate(dto);

    expect(errors.map((error) => error.property)).toContain('branding');
    expect(collectProperties(errors)).toContain('primaryColor');
    expect(collectProperties(errors)).toContain('logoUrl');
  });

  it('should reject a primaryColor that is not a #RRGGBB hex value', async () => {
    const dto = plainToInstance(CreateCertificateTemplateDto, {
      name: 'Tailoring template',
      category: 'Tailoring',
      branding: { ...validBranding, primaryColor: '#1A36' },
    });

    const errors = await validate(dto);

    expect(collectProperties(errors)).toContain('primaryColor');
  });

  it('should accept the documented margin boundaries of 20 and 80', async () => {
    const minEdge = plainToInstance(CreateCertificateTemplateDto, {
      name: 'Tailoring template',
      category: 'Tailoring',
      layout: { ...validLayout, margin: 20 },
    });
    const maxEdge = plainToInstance(CreateCertificateTemplateDto, {
      name: 'Tailoring template',
      category: 'Tailoring',
      layout: { ...validLayout, margin: 80 },
    });

    const minEdgeErrors = await validate(minEdge);
    const maxEdgeErrors = await validate(maxEdge);

    expect(minEdgeErrors).toHaveLength(0);
    expect(maxEdgeErrors).toHaveLength(0);
  });

  it('should reject layout margins outside the 20–80 range', async () => {
    const tooSmall = plainToInstance(CreateCertificateTemplateDto, {
      name: 'Tailoring template',
      category: 'Tailoring',
      layout: { ...validLayout, margin: 19 },
    });
    const tooLarge = plainToInstance(CreateCertificateTemplateDto, {
      name: 'Tailoring template',
      category: 'Tailoring',
      layout: { ...validLayout, margin: 81 },
    });

    const tooSmallErrors = await validate(tooSmall);
    const tooLargeErrors = await validate(tooLarge);

    expect(tooSmallErrors.map((error) => error.property)).toContain('layout');
    expect(collectProperties(tooSmallErrors)).toContain('margin');
    expect(tooLargeErrors.map((error) => error.property)).toContain('layout');
    expect(collectProperties(tooLargeErrors)).toContain('margin');
  });

  it('should reject a layout orientation outside PORTRAIT/LANDSCAPE', async () => {
    const dto = plainToInstance(CreateCertificateTemplateDto, {
      name: 'Tailoring template',
      category: 'Tailoring',
      layout: { ...validLayout, orientation: 'DIAGONAL' },
    });

    const errors = await validate(dto);

    expect(collectProperties(errors)).toContain('orientation');
  });

  it('should propagate nested validation failures for an invalid signature entry', async () => {
    const dto = plainToInstance(CreateCertificateTemplateDto, {
      name: 'Tailoring template',
      category: 'Tailoring',
      signatures: [validSignature, { label: 'Director of Education' }],
    });

    const errors = await validate(dto);

    expect(errors.map((error) => error.property)).toContain('signatures');
    expect(collectProperties(errors)).toContain('name');
  });

  it('should reject signatures that is not an array', async () => {
    const dto = plainToInstance(CreateCertificateTemplateDto, {
      name: 'Tailoring template',
      category: 'Tailoring',
      signatures: validSignature,
    });

    const errors = await validate(dto);

    expect(errors.map((error) => error.property)).toContain('signatures');
  });
});

describe('UpdateCertificateTemplateDto', () => {
  it('should pass validation with an empty payload because every field is optional', async () => {
    const dto = plainToInstance(UpdateCertificateTemplateDto, {});

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.name).toBeUndefined();
    expect(dto.category).toBeUndefined();
  });

  it('should pass validation with a partial payload', async () => {
    const dto = plainToInstance(UpdateCertificateTemplateDto, {
      category: 'Carpentry',
      layout: { orientation: 'PORTRAIT', margin: 20 },
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.category).toBe('Carpentry');
    expect(dto.layout).toBeInstanceOf(CertificateLayoutDto);
    expect(dto.layout?.orientation).toBe('PORTRAIT');
  });

  it('should fail validation with a MaxLength error when name exceeds 120 characters', async () => {
    const dto = plainToInstance(UpdateCertificateTemplateDto, {
      name: 'a'.repeat(121),
    });

    const errors = await validate(dto);

    const nameError = errors.find((error) => error.property === 'name');

    expect(nameError?.constraints?.maxLength).toBeDefined();
  });

  it('should fail validation with an IsNotEmpty error when category is an empty string', async () => {
    const dto = plainToInstance(UpdateCertificateTemplateDto, {
      category: '',
    });

    const errors = await validate(dto);

    const categoryError = errors.find((error) => error.property === 'category');

    expect(categoryError?.constraints?.isNotEmpty).toBeDefined();
  });

  it('should propagate nested validation failures for invalid layout values', async () => {
    const dto = plainToInstance(UpdateCertificateTemplateDto, {
      layout: { margin: 500 },
    });

    const errors = await validate(dto);

    expect(errors.map((error) => error.property)).toContain('layout');
    expect(collectProperties(errors)).toContain('margin');
  });
});

describe('PreviewCertificateTemplateDto', () => {
  it('should pass validation when every field is omitted', async () => {
    const dto = plainToInstance(PreviewCertificateTemplateDto, {});

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.studentName).toBeUndefined();
  });

  it('should pass validation with valid preview fields', async () => {
    const dto = plainToInstance(PreviewCertificateTemplateDto, {
      studentName: 'Jane Okonkwo',
      courseTitle: 'Professional Tailoring',
      certificateId: 'CERT-PREVIEW',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.studentName).toBe('Jane Okonkwo');
    expect(dto.courseTitle).toBe('Professional Tailoring');
    expect(dto.certificateId).toBe('CERT-PREVIEW');
  });

  it('should fail validation with an IsNotEmpty error when studentName is an empty string', async () => {
    const dto = plainToInstance(PreviewCertificateTemplateDto, {
      studentName: '',
    });

    const errors = await validate(dto);

    const studentNameError = errors.find((error) => error.property === 'studentName');

    expect(studentNameError?.constraints?.isNotEmpty).toBeDefined();
  });

  it('should fail validation with an IsString error when courseTitle is a number', async () => {
    const dto = plainToInstance(PreviewCertificateTemplateDto, {
      courseTitle: 123,
    });

    const errors = await validate(dto);

    const courseTitleError = errors.find((error) => error.property === 'courseTitle');

    expect(courseTitleError?.constraints?.isString).toBeDefined();
  });
});

describe('QueryCertificateTemplatesDto', () => {
  it('should pass validation with a valid category filter', async () => {
    const dto = plainToInstance(QueryCertificateTemplatesDto, {
      category: 'Tailoring',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.category).toBe('Tailoring');
  });

  it('should pass validation when every filter is omitted', async () => {
    const dto = plainToInstance(QueryCertificateTemplatesDto, {});

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.category).toBeUndefined();
    expect(dto.isActive).toBeUndefined();
  });

  it('should fail validation with an IsString error when category is a number', async () => {
    const dto = plainToInstance(QueryCertificateTemplatesDto, {
      category: 123,
    });

    const errors = await validate(dto);

    const categoryError = errors.find((error) => error.property === 'category');

    expect(categoryError?.constraints?.isString).toBeDefined();
  });

  it('should accept boolean isActive values', async () => {
    const dtoTrue = plainToInstance(QueryCertificateTemplatesDto, {
      isActive: true,
    });
    const dtoFalse = plainToInstance(QueryCertificateTemplatesDto, {
      isActive: false,
    });

    const errorsTrue = await validate(dtoTrue);
    const errorsFalse = await validate(dtoFalse);

    expect(errorsTrue).toHaveLength(0);
    expect(errorsFalse).toHaveLength(0);
    expect(dtoTrue.isActive).toBe(true);
    expect(dtoFalse.isActive).toBe(false);
  });

  it('should transform the string "true" into a boolean isActive', async () => {
    const dto = plainToInstance(QueryCertificateTemplatesDto, {
      isActive: 'true',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.isActive).toBe(true);
  });

  it('should transform the string "false" into a boolean isActive', async () => {
    const dto = plainToInstance(QueryCertificateTemplatesDto, {
      isActive: 'false',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.isActive).toBe(false);
  });

  it('should transform an empty isActive string into undefined', async () => {
    const dto = plainToInstance(QueryCertificateTemplatesDto, {
      isActive: '',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.isActive).toBeUndefined();
  });

  it('should fail validation with an IsBoolean error for an untransformable isActive value', async () => {
    const dto = plainToInstance(QueryCertificateTemplatesDto, {
      isActive: 'yes',
    });

    const errors = await validate(dto);

    const isActiveError = errors.find((error) => error.property === 'isActive');

    expect(isActiveError?.constraints?.isBoolean).toBeDefined();
  });

  it('should validate inherited pagination fields with valid page and limit', async () => {
    const dto = plainToInstance(QueryCertificateTemplatesDto, {
      page: 1,
      limit: 20,
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.page).toBe(1);
    expect(dto.limit).toBe(20);
  });

  it('should transform query-string pagination values into numbers', async () => {
    const dto = plainToInstance(QueryCertificateTemplatesDto, {
      page: '2',
      limit: '50',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.page).toBe(2);
    expect(dto.limit).toBe(50);
  });

  it('should reject pagination values outside the documented bounds', async () => {
    const dto = plainToInstance(QueryCertificateTemplatesDto, {
      page: 0,
      limit: 101,
    });

    const errors = await validate(dto);

    expect(errors.map((error) => error.property)).toContain('page');
    expect(errors.map((error) => error.property)).toContain('limit');
  });
});
