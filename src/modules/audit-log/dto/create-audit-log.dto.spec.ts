import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { AuditAction } from '../enums/audit-action.enum';
import { AuditTargetType } from '../enums/audit-target-type.enum';
import { CreateAuditLogDto } from './create-audit-log.dto';

describe('CreateAuditLogDto', () => {
  const createDto = (payload: Record<string, unknown>): CreateAuditLogDto =>
    plainToInstance(CreateAuditLogDto, payload);

  const getErrorProperties = async (
    payload: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(payload);
    const errors = await validate(dto);
    return errors.map((error) => error.property).sort();
  };

  describe('success path', () => {
    it('should validate a DTO with all fields provided', async () => {
      const payload = {
        action: AuditAction.CREATE,
        targetType: AuditTargetType.USER,
        targetId: 'user-123',
        metadata: { source: 'api', reason: 'test' },
        ipAddress: '192.168.1.1',
      };

      const dto = createDto(payload);
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto).toBeInstanceOf(CreateAuditLogDto);
      expect(dto.action).toBe(AuditAction.CREATE);
      expect(dto.targetType).toBe(AuditTargetType.USER);
      expect(dto.targetId).toBe('user-123');
      expect(dto.metadata).toEqual({ source: 'api', reason: 'test' });
      expect(dto.ipAddress).toBe('192.168.1.1');
    });

    it('should validate a DTO with only required fields', async () => {
      const payload = {
        action: AuditAction.UPDATE,
        targetType: AuditTargetType.ROLE,
        targetId: 'role-456',
      };

      const dto = createDto(payload);
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.action).toBe(AuditAction.UPDATE);
      expect(dto.targetType).toBe(AuditTargetType.ROLE);
      expect(dto.targetId).toBe('role-456');
      expect(dto.metadata).toBeUndefined();
      expect(dto.ipAddress).toBeUndefined();
    });

    it('should accept every AuditAction enum value', async () => {
      for (const action of Object.values(AuditAction)) {
        const dto = createDto({
          action,
          targetType: AuditTargetType.USER,
          targetId: 'target-1',
        });

        const errors = await validate(dto);

        expect(errors).toHaveLength(0);
        expect(dto.action).toBe(action);
      }
    });

    it('should accept every AuditTargetType enum value', async () => {
      for (const targetType of Object.values(AuditTargetType)) {
        const dto = createDto({
          action: AuditAction.CREATE,
          targetType,
          targetId: 'target-1',
        });

        const errors = await validate(dto);

        expect(errors).toHaveLength(0);
        expect(dto.targetType).toBe(targetType);
      }
    });
  });

  describe('invalid input', () => {
    it('should fail when action is missing', async () => {
      const properties = await getErrorProperties({
        targetType: AuditTargetType.USER,
        targetId: 'user-123',
      });

      expect(properties).toEqual(['action']);
    });

    it('should fail when targetType is missing', async () => {
      const properties = await getErrorProperties({
        action: AuditAction.CREATE,
        targetId: 'user-123',
      });

      expect(properties).toEqual(['targetType']);
    });

    it('should fail when targetId is missing', async () => {
      const properties = await getErrorProperties({
        action: AuditAction.CREATE,
        targetType: AuditTargetType.USER,
      });

      expect(properties).toEqual(['targetId']);
    });

    it('should fail when all required fields are missing', async () => {
      const properties = await getErrorProperties({});

      expect(properties).toEqual(['action', 'targetId', 'targetType']);
    });

    it('should fail when action is not a valid enum value', async () => {
      const properties = await getErrorProperties({
        action: 'INVALID_ACTION',
        targetType: AuditTargetType.USER,
        targetId: 'user-123',
      });

      expect(properties).toEqual(['action']);
    });

    it('should fail when targetType is not a valid enum value', async () => {
      const properties = await getErrorProperties({
        action: AuditAction.CREATE,
        targetType: 'INVALID_TARGET',
        targetId: 'user-123',
      });

      expect(properties).toEqual(['targetType']);
    });

    it('should fail when targetId is an empty string', async () => {
      const properties = await getErrorProperties({
        action: AuditAction.CREATE,
        targetType: AuditTargetType.USER,
        targetId: '',
      });

      expect(properties).toEqual(['targetId']);
    });

    it('should fail when targetId is not a string', async () => {
      const properties = await getErrorProperties({
        action: AuditAction.CREATE,
        targetType: AuditTargetType.USER,
        targetId: 12345,
      });

      expect(properties).toEqual(['targetId']);
    });

    it('should fail when metadata is a string', async () => {
      const properties = await getErrorProperties({
        action: AuditAction.CREATE,
        targetType: AuditTargetType.USER,
        targetId: 'user-123',
        metadata: 'not-an-object',
      });

      expect(properties).toEqual(['metadata']);
    });

    it('should fail when metadata is an array', async () => {
      const properties = await getErrorProperties({
        action: AuditAction.CREATE,
        targetType: AuditTargetType.USER,
        targetId: 'user-123',
        metadata: ['a', 'b'],
      });

      expect(properties).toEqual(['metadata']);
    });

    it('should fail when ipAddress is not a string', async () => {
      const properties = await getErrorProperties({
        action: AuditAction.CREATE,
        targetType: AuditTargetType.USER,
        targetId: 'user-123',
        ipAddress: 12345,
      });

      expect(properties).toEqual(['ipAddress']);
    });

    it('should report all invalid properties deterministically', async () => {
      const properties = await getErrorProperties({
        action: 'INVALID_ACTION',
        targetType: 'INVALID_TARGET',
        targetId: '',
        metadata: 'not-an-object',
        ipAddress: 12345,
      });

      expect(properties).toEqual([
        'action',
        'ipAddress',
        'metadata',
        'targetId',
        'targetType',
      ]);
    });
  });

  describe('edge cases', () => {
    it('should pass when optional metadata and ipAddress are omitted', async () => {
      const dto = createDto({
        action: AuditAction.DELETE,
        targetType: AuditTargetType.SESSION,
        targetId: 'session-789',
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.metadata).toBeUndefined();
      expect(dto.ipAddress).toBeUndefined();
    });

    it('should pass when metadata is an empty object', async () => {
      const dto = createDto({
        action: AuditAction.CREATE,
        targetType: AuditTargetType.USER,
        targetId: 'user-123',
        metadata: {},
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.metadata).toEqual({});
    });

    it('should pass when ipAddress is an empty string', async () => {
      const dto = createDto({
        action: AuditAction.CREATE,
        targetType: AuditTargetType.USER,
        targetId: 'user-123',
        ipAddress: '',
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.ipAddress).toBe('');
    });

    it('should ignore extra unknown fields by default', async () => {
      const dto = createDto({
        action: AuditAction.CREATE,
        targetType: AuditTargetType.USER,
        targetId: 'user-123',
        unknownField: 'should-be-ignored',
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect((dto as unknown as Record<string, unknown>).unknownField).toBe(
        'should-be-ignored',
      );
    });

    it('should reject extra unknown fields when whitelist is enabled', async () => {
      const dto = createDto({
        action: AuditAction.CREATE,
        targetType: AuditTargetType.USER,
        targetId: 'user-123',
        unknownField: 'should-be-rejected',
      });

      const errors = await validate(dto, {
        whitelist: true,
        forbidNonWhitelisted: true,
      });

      expect(errors.map((error) => error.property)).toEqual(['unknownField']);
    });

    it('should return a deterministic error array for a single invalid field', async () => {
      const dto = createDto({
        action: AuditAction.CREATE,
        targetType: AuditTargetType.USER,
        targetId: '',
      });

      const errors = await validate(dto);

      expect(errors).toHaveLength(1);
      expect(errors[0].property).toBe('targetId');
      expect(errors[0].constraints).toBeDefined();
      expect(Object.keys(errors[0].constraints ?? {})).toEqual([
        'isNotEmpty',
      ]);
    });
  });
});