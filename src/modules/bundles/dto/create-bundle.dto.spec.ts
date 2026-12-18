import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateBundleDto } from './create-bundle.dto';

const validPayload = (): object => ({
  title: 'Tailoring Starter Pack',
  courseIds: ['course-1', 'course-2'],
  price: 79.99,
});

describe('CreateBundleDto', () => {
  it('should pass validation with required fields only', async () => {
    const dto = plainToInstance(CreateBundleDto, validPayload());

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  it('should pass validation with all optional fields provided', async () => {
    const dto = plainToInstance(CreateBundleDto, {
      ...validPayload(),
      description: 'Great starter bundle',
      thumbnailUrl: 'https://example.com/thumb.png',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.description).toBe('Great starter bundle');
    expect(dto.thumbnailUrl).toBe('https://example.com/thumb.png');
  });

  it('should pass validation when optional fields are omitted', async () => {
    const dto = plainToInstance(CreateBundleDto, validPayload());

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.description).toBeUndefined();
    expect(dto.thumbnailUrl).toBeUndefined();
  });

  it('should fail validation when title is missing', async () => {
    const { title: _t, ...rest } = validPayload() as any;
    const dto = plainToInstance(CreateBundleDto, rest);

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'title');
    expect(err).toBeDefined();
  });

  it('should fail validation when title is an empty string', async () => {
    const dto = plainToInstance(CreateBundleDto, {
      ...validPayload(),
      title: '',
    });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'title');
    expect(err).toBeDefined();
    expect(err?.constraints?.isNotEmpty).toBeDefined();
  });

  it('should fail validation when title is not a string', async () => {
    const dto = plainToInstance(CreateBundleDto, {
      ...validPayload(),
      title: 42,
    });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'title');
    expect(err).toBeDefined();
    expect(err?.constraints?.isString).toBeDefined();
  });

  it('should fail validation when courseIds has fewer than 2 entries', async () => {
    const dto = plainToInstance(CreateBundleDto, {
      ...validPayload(),
      courseIds: ['course-1'],
    });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'courseIds');
    expect(err).toBeDefined();
    expect(err?.constraints?.arrayMinSize).toBeDefined();
  });

  it('should pass validation when courseIds has exactly 2 entries (boundary)', async () => {
    const dto = plainToInstance(CreateBundleDto, {
      ...validPayload(),
      courseIds: ['course-1', 'course-2'],
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  it('should fail validation when courseIds contains duplicate entries', async () => {
    const dto = plainToInstance(CreateBundleDto, {
      ...validPayload(),
      courseIds: ['course-1', 'course-1'],
    });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'courseIds');
    expect(err).toBeDefined();
    expect(err?.constraints?.arrayUnique).toBeDefined();
  });

  it('should fail validation when courseIds contains a non-string element', async () => {
    const dto = plainToInstance(CreateBundleDto, {
      ...validPayload(),
      courseIds: ['course-1', 123],
    });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'courseIds');
    expect(err).toBeDefined();
    expect(err?.constraints?.isString).toBeDefined();
  });

  it('should fail validation when courseIds is missing', async () => {
    const { courseIds: _c, ...rest } = validPayload() as any;
    const dto = plainToInstance(CreateBundleDto, rest);

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'courseIds');
    expect(err).toBeDefined();
  });

  it('should fail validation when price is missing', async () => {
    const { price: _p, ...rest } = validPayload() as any;
    const dto = plainToInstance(CreateBundleDto, rest);

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'price');
    expect(err).toBeDefined();
  });

  it('should fail validation when price is below 0', async () => {
    const dto = plainToInstance(CreateBundleDto, {
      ...validPayload(),
      price: -1,
    });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'price');
    expect(err).toBeDefined();
    expect(err?.constraints?.min).toBeDefined();
  });

  it('should pass validation when price is exactly 0 (boundary)', async () => {
    const dto = plainToInstance(CreateBundleDto, {
      ...validPayload(),
      price: 0,
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  it('should fail validation when description is not a string', async () => {
    const dto = plainToInstance(CreateBundleDto, {
      ...validPayload(),
      description: 999,
    });

    const errors = await validate(dto);

    const err = errors.find((e) => e.property === 'description');
    expect(err).toBeDefined();
    expect(err?.constraints?.isString).toBeDefined();
  });
});
