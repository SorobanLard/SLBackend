import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateReviewDto } from './create-review.dto';

describe('CreateReviewDto (Issue #590)', () => {
  const createDto = (plain: Record<string, unknown>): CreateReviewDto =>
    plainToInstance(CreateReviewDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((error) => error.property).sort();
  };

  it('accepts a minimal valid payload', async () => {
    const dto = createDto({ rating: 4 });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.rating).toBe(4);
    expect(dto.comment).toBeUndefined();
  });

  it('accepts a fully populated payload', async () => {
    const dto = createDto({
      rating: 5,
      comment: 'Clear explanations and practical exercises.',
    });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.rating).toBe(5);
    expect(dto.comment).toBe('Clear explanations and practical exercises.');
  });

  it.each([1, 2, 3, 4, 5])('accepts rating value %i', async (rating) => {
    expect(await validate(createDto({ rating }))).toHaveLength(0);
  });

  it('accepts a comment at the 1000-character boundary', async () => {
    const comment = 'a'.repeat(1000);
    const dto = createDto({ rating: 3, comment });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.comment).toHaveLength(1000);
  });

  it('accepts an empty comment', async () => {
    const dto = createDto({ rating: 3, comment: '' });

    expect(await validate(dto)).toHaveLength(0);
  });

  it('rejects a missing rating', async () => {
    expect(await getErrorProperties({})).toEqual(['rating']);
  });

  it('rejects ratings outside 1 through 5', async () => {
    expect(await getErrorProperties({ rating: 0 })).toEqual(['rating']);
    expect(await getErrorProperties({ rating: 6 })).toEqual(['rating']);
  });

  it('rejects fractional and non-numeric ratings', async () => {
    expect(await getErrorProperties({ rating: 3.5 })).toEqual(['rating']);
    expect(await getErrorProperties({ rating: '4' })).toEqual(['rating']);
  });

  it('rejects a non-string comment', async () => {
    expect(await getErrorProperties({ rating: 4, comment: 123 })).toEqual([
      'comment',
    ]);
  });

  it('rejects a comment over 1000 characters', async () => {
    expect(
      await getErrorProperties({ rating: 4, comment: 'a'.repeat(1001) }),
    ).toEqual(['comment']);
  });
});
