import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  TopCoursesMetric,
  TopCoursesQueryDto,
  TopCoursesWindow,
} from './top-courses-query.dto';

describe('TopCoursesQueryDto (Issue #588)', () => {
  const createDto = (plain: Record<string, unknown>): TopCoursesQueryDto =>
    plainToInstance(TopCoursesQueryDto, plain);

  const getErrorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const dto = createDto(plain);
    const errors = await validate(dto);
    return errors.map((error) => error.property).sort();
  };

  it('accepts omitted fields and preserves defaults', async () => {
    const dto = createDto({});

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.metric).toBe(TopCoursesMetric.ENROLLMENTS);
    expect(dto.window).toBe(TopCoursesWindow.ALL_TIME);
    expect(dto.limit).toBe(10);
  });

  it('accepts a fully populated payload', async () => {
    const dto = createDto({
      metric: TopCoursesMetric.REVENUE,
      window: TopCoursesWindow.LAST_30_DAYS,
      limit: 25,
    });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.metric).toBe(TopCoursesMetric.REVENUE);
    expect(dto.window).toBe(TopCoursesWindow.LAST_30_DAYS);
    expect(dto.limit).toBe(25);
  });

  it.each(Object.values(TopCoursesMetric))(
    'accepts metric value %s',
    async (metric) => {
      expect(await validate(createDto({ metric }))).toHaveLength(0);
    },
  );

  it.each(Object.values(TopCoursesWindow))(
    'accepts window value %s',
    async (window) => {
      expect(await validate(createDto({ window }))).toHaveLength(0);
    },
  );

  it('transforms a query-string limit into a number', async () => {
    const dto = createDto({ limit: '50' });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.limit).toBe(50);
  });

  it('accepts limit boundaries', async () => {
    expect(await validate(createDto({ limit: 1 }))).toHaveLength(0);
    expect(await validate(createDto({ limit: 100 }))).toHaveLength(0);
  });

  it('rejects unknown metric and window values', async () => {
    expect(
      await getErrorProperties({ metric: 'POPULARITY', window: '365d' }),
    ).toEqual(['metric', 'window']);
  });

  it('rejects limit values outside 1 through 100', async () => {
    expect(await getErrorProperties({ limit: 0 })).toEqual(['limit']);
    expect(await getErrorProperties({ limit: 101 })).toEqual(['limit']);
  });

  it('rejects fractional and non-numeric limits', async () => {
    expect(await getErrorProperties({ limit: 1.5 })).toEqual(['limit']);
    expect(await getErrorProperties({ limit: 'many' })).toEqual(['limit']);
  });
});
