import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CommentReviewStatus } from '@prisma/client';
import { ReviewCommentDto } from './review-comment.dto';

describe('ReviewCommentDto (Issue #537)', () => {
  const createDto = (plain: Record<string, unknown>): ReviewCommentDto =>
    plainToInstance(ReviewCommentDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((e) => e.property).sort();
  };

  describe('success path', () => {
    it('accepts a minimal payload with only reviewStatus', async () => {
      const dto = createDto({ reviewStatus: CommentReviewStatus.PENDING });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.reviewStatus).toBe(CommentReviewStatus.PENDING);
      expect(dto.moderationNotes).toBeUndefined();
      expect(dto.hidden).toBeUndefined();
    });

    it('accepts a full valid payload', async () => {
      const dto = createDto({
        reviewStatus: CommentReviewStatus.REJECTED,
        moderationNotes: 'Contains abusive language',
        hidden: true,
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.reviewStatus).toBe(CommentReviewStatus.REJECTED);
      expect(dto.moderationNotes).toBe('Contains abusive language');
      expect(dto.hidden).toBe(true);
    });

    it.each(Object.values(CommentReviewStatus))(
      'accepts the documented reviewStatus value %s',
      async (status) => {
        const dto = createDto({ reviewStatus: status });
        const errors = await validate(dto);

        expect(errors).toHaveLength(0);
        expect(dto.reviewStatus).toBe(status);
      },
    );

    it('accepts an empty moderationNotes string (IsString only checks type)', async () => {
      const dto = createDto({
        reviewStatus: CommentReviewStatus.APPROVED,
        moderationNotes: '',
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.moderationNotes).toBe('');
    });

    it('accepts hidden as false', async () => {
      const dto = createDto({
        reviewStatus: CommentReviewStatus.APPROVED,
        hidden: false,
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.hidden).toBe(false);
    });
  });

  describe('invalid input', () => {
    it('rejects a missing reviewStatus', async () => {
      expect(await getErrorProperties({})).toContain('reviewStatus');
    });

    it('rejects an unknown reviewStatus value', async () => {
      expect(
        await getErrorProperties({ reviewStatus: 'ARCHIVED' }),
      ).toContain('reviewStatus');
    });

    it('rejects a non-string reviewStatus', async () => {
      expect(await getErrorProperties({ reviewStatus: 1 })).toContain(
        'reviewStatus',
      );
    });

    it('rejects a non-string moderationNotes', async () => {
      expect(
        await getErrorProperties({
          reviewStatus: CommentReviewStatus.APPROVED,
          moderationNotes: 42,
        }),
      ).toContain('moderationNotes');
    });

    it('rejects a non-boolean hidden', async () => {
      expect(
        await getErrorProperties({
          reviewStatus: CommentReviewStatus.APPROVED,
          hidden: 'true',
        }),
      ).toContain('hidden');
    });
  });

  describe('transformations', () => {
    it('keeps provided values stable through plainToInstance', () => {
      const dto = createDto({
        reviewStatus: CommentReviewStatus.APPROVED,
        moderationNotes: 'Looks good',
        hidden: false,
      });

      expect(dto).toBeInstanceOf(ReviewCommentDto);
      expect(dto.reviewStatus).toBe(CommentReviewStatus.APPROVED);
      expect(dto.moderationNotes).toBe('Looks good');
      expect(dto.hidden).toBe(false);
    });

    it('leaves omitted optional fields undefined', () => {
      const dto = createDto({ reviewStatus: CommentReviewStatus.PENDING });

      expect(dto.moderationNotes).toBeUndefined();
      expect(dto.hidden).toBeUndefined();
    });
  });
});
