import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateReviewDto } from './update-review.dto';

describe('UpdateReviewDto (Issue #591)', () => {
  const createDto = (plain: Record<string, unknown>): UpdateReviewDto =>
    plainToInstance(UpdateReviewDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((error) => error.property).sort();
  };

  it('accepts an empty payload because every field is optional', async () => {
    const dto = createDto({});

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.rating).toBeUndefined();
    expect(dto.comment).toBeUndefined();
  });

  it('accepts a fully populated payload', async () => {
    const dto = createDto({
      rating: 4,
      comment: 'Updated thoughts on the course.',
    });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.rating).toBe(4);
    expect(dto.comment).toBe('Updated thoughts on the course.');
  });

  it.each([1, 2, 3, 4, 5])('accepts rating value %i', async (rating) => {
    expect(await validate(createDto({ rating }))).toHaveLength(0);
  });

  it('accepts rating and comment independently', async () => {
    expect(await validate(createDto({ rating: 5 }))).toHaveLength(0);
    expect(
      await validate(createDto({ comment: 'Useful course update' })),
    ).toHaveLength(0);
  });

  it('accepts a comment at the 1000-character boundary', async () => {
    const comment = 'a'.repeat(1000);
    const dto = createDto({ comment });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.comment).toHaveLength(1000);
  });

  it('accepts an empty comment', async () => {
    expect(await validate(createDto({ comment: '' }))).toHaveLength(0);
  });

  it('rejects ratings outside 1 through 5', async () => {
    expect(await getErrorProperties({ rating: 0 })).toEqual(['rating']);
    expect(await getErrorProperties({ rating: 6 })).toEqual(['rating']);
  });

  it('rejects fractional and non-numeric ratings', async () => {
    expect(await getErrorProperties({ rating: 2.5 })).toEqual(['rating']);
    expect(await getErrorProperties({ rating: '4' })).toEqual(['rating']);
  });

  it('rejects a non-string comment', async () => {
    expect(await getErrorProperties({ comment: false })).toEqual(['comment']);
  });

  it('rejects a comment over 1000 characters', async () => {
    expect(await getErrorProperties({ comment: 'a'.repeat(1001) })).toEqual([
      'comment',
    ]);
  });

  it('reports every invalid optional field at once', async () => {
    expect(
      await getErrorProperties({ rating: 0, comment: 'a'.repeat(1001) }),
    ).toEqual(['comment', 'rating']);
  });
});
