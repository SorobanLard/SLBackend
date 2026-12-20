import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { SetPrerequisitesDto } from './set-prerequisites.dto';

describe('SetPrerequisitesDto (Issue #533)', () => {
  const createDto = (plain: Record<string, unknown>): SetPrerequisitesDto =>
    plainToInstance(SetPrerequisitesDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((e) => e.property).sort();
  };

  describe('success path', () => {
    it('accepts a single prerequisite course id', async () => {
      const dto = createDto({ prerequisiteIds: ['course-101'] });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.prerequisiteIds).toEqual(['course-101']);
    });

    it('accepts an empty array to clear all prerequisites', async () => {
      const dto = createDto({ prerequisiteIds: [] });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.prerequisiteIds).toEqual([]);
    });

    it('accepts multiple prerequisite course ids', async () => {
      const dto = createDto({
        prerequisiteIds: ['course-101', 'course-102', 'course-103'],
      });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.prerequisiteIds).toEqual([
        'course-101',
        'course-102',
        'course-103',
      ]);
    });

    it('accepts the maximum allowed number of prerequisites (20)', async () => {
      const prerequisiteIds = Array.from(
        { length: 20 },
        (_, i) => `course-${i + 1}`,
      );
      const dto = createDto({ prerequisiteIds });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.prerequisiteIds).toHaveLength(20);
    });

    it('preserves the submitted order of prerequisite ids', async () => {
      const dto = createDto({ prerequisiteIds: ['course-2', 'course-1'] });

      expect(dto.prerequisiteIds).toEqual(['course-2', 'course-1']);
    });
  });

  describe('failure path', () => {
    it('rejects a missing prerequisiteIds field', async () => {
      expect(await getErrorProperties({})).toEqual(['prerequisiteIds']);
    });

    it('rejects a non-array prerequisiteIds value', async () => {
      expect(await getErrorProperties({ prerequisiteIds: 'course-101' })).toEqual(
        ['prerequisiteIds'],
      );
    });

    it('rejects null prerequisiteIds', async () => {
      expect(await getErrorProperties({ prerequisiteIds: null })).toEqual([
        'prerequisiteIds',
      ]);
    });

    it('rejects more than 20 prerequisite ids', async () => {
      const prerequisiteIds = Array.from(
        { length: 21 },
        (_, i) => `course-${i + 1}`,
      );

      expect(await getErrorProperties({ prerequisiteIds })).toEqual([
        'prerequisiteIds',
      ]);
    });

    it('rejects non-string entries in prerequisiteIds', async () => {
      expect(await getErrorProperties({ prerequisiteIds: [123] })).toEqual([
        'prerequisiteIds',
      ]);
      expect(await getErrorProperties({ prerequisiteIds: ['course-101', null] })).toEqual(
        ['prerequisiteIds'],
      );
      expect(
        await getErrorProperties({ prerequisiteIds: [{ id: 'course-101' }] }),
      ).toEqual(['prerequisiteIds']);
    });
  });
});
