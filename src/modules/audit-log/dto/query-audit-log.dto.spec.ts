import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { QueryAuditLogDto } from './query-audit-log.dto';

describe('QueryAuditLogDto', () => {
  const createDto = (plain: Record<string, unknown>): QueryAuditLogDto =>
    plainToInstance(QueryAuditLogDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((error) => error.property).sort();
  };

  describe('success path', () => {
    it('should validate with all optional filters provided', async () => {
      const plain = {
        actorId: 'user-123',
        action: 'CREATE',
        targetType: 'USER',
        targetId: 'target-456',
        from: '2024-01-01T00:00:00.000Z',
        to: '2024-12-31T23:59:59.999Z',
        page: 1,
        limit: 20,
      };

      const dto = createDto(plain);
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.actorId).toBe('user-123');
      expect(dto.action).toBe('CREATE');
      expect(dto.targetType).toBe('USER');
      expect(dto.targetId).toBe('target-456');
      expect(dto.from).toBe('2024-01-01T00:00:00.000Z');
      expect(dto.to).toBe('2024-12-31T23:59:59.999Z');
      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(20);
    });

    it('should validate with only some optional filters provided', async () => {
      const dto = createDto({
        actorId: 'user-123',
        action: 'UPDATE',
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.actorId).toBe('user-123');
      expect(dto.action).toBe('UPDATE');
      expect(dto.targetType).toBeUndefined();
      expect(dto.targetId).toBeUndefined();
    });
  });

  describe('invalid input', () => {
    it('should reject an invalid action enum value', async () => {
      const errorProperties = await getErrorProperties({
        action: 'NOT_A_VALID_ACTION',
      });

      expect(errorProperties).toEqual(['action']);
    });

    it('should reject an invalid targetType enum value', async () => {
      const errorProperties = await getErrorProperties({
        targetType: 'NOT_A_VALID_TARGET',
      });

      expect(errorProperties).toEqual(['targetType']);
    });

    it('should reject a non-string actorId', async () => {
      const errorProperties = await getErrorProperties({
        actorId: 12345,
      });

      expect(errorProperties).toEqual(['actorId']);
    });

    it('should reject a non-string targetId', async () => {
      const errorProperties = await getErrorProperties({
        targetId: 12345,
      });

      expect(errorProperties).toEqual(['targetId']);
    });

    it('should reject an invalid date string for from', async () => {
      const errorProperties = await getErrorProperties({
        from: 'not-a-date',
      });

      expect(errorProperties).toEqual(['from']);
    });

    it('should reject an invalid date string for to', async () => {
      const errorProperties = await getErrorProperties({
        to: 'not-a-date',
      });

      expect(errorProperties).toEqual(['to']);
    });

    it('should reject invalid pagination values', async () => {
      const errorProperties = await getErrorProperties({
        page: 0,
        limit: 0,
      });

      expect(errorProperties).toEqual(['limit', 'page']);
    });

    it('should reject non-numeric pagination values', async () => {
      const errorProperties = await getErrorProperties({
        page: 'abc',
        limit: 'xyz',
      });

      expect(errorProperties).toEqual(['limit', 'page']);
    });

    it('should report all invalid properties deterministically', async () => {
      const errorProperties = await getErrorProperties({
        actorId: 123,
        action: 'INVALID',
        targetType: 'INVALID',
        targetId: 456,
        from: 'bad-date',
        to: 'bad-date',
        page: -1,
        limit: -5,
      });

      expect(errorProperties).toEqual([
        'action',
        'actorId',
        'from',
        'limit',
        'page',
        'targetId',
        'targetType',
        'to',
      ]);
    });
  });

  describe('edge cases', () => {
    it('should pass when all optional filters are omitted', async () => {
      const dto = createDto({});
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.actorId).toBeUndefined();
      expect(dto.action).toBeUndefined();
      expect(dto.targetType).toBeUndefined();
      expect(dto.targetId).toBeUndefined();
      expect(dto.from).toBeUndefined();
      expect(dto.to).toBeUndefined();
    });

    it('should accept valid ISO date strings for from and to', async () => {
      const dto = createDto({
        from: '2024-06-15T12:30:00.000Z',
        to: '2024-06-16T12:30:00.000Z',
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.from).toBe('2024-06-15T12:30:00.000Z');
      expect(dto.to).toBe('2024-06-16T12:30:00.000Z');
    });

    it('should transform string query values appropriately', async () => {
      const dto = createDto({
        page: '2',
        limit: '50',
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(2);
      expect(dto.limit).toBe(50);
    });

    it('should accept a single valid filter in isolation', async () => {
      const dto = createDto({ targetId: 'target-789' });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.targetId).toBe('target-789');
    });
  });
});