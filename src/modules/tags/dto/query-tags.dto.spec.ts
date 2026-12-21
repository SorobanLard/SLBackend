import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { MAX_PAGE_SIZE } from "../../../common/dto/pagination-query.dto";
import { QueryTagsDto } from "./query-tags.dto";

describe("QueryTagsDto (Issues #596)", () => {
  const parse = (plain: Record<string, unknown>): QueryTagsDto =>
    plainToInstance(QueryTagsDto, plain, { enableImplicitConversion: true });

  const errorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const errors = await validate(parse(plain));
    return errors.map((error) => error.property).sort();
  };

  it("accepts an empty query", async () => {
    const dto = parse({});

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.search).toBeUndefined();
    expect(dto.page).toBeUndefined();
    expect(dto.limit).toBeUndefined();
  });

  it("accepts search with pagination and transforms query strings", async () => {
    const dto = parse({ search: "design", page: "2", limit: "50" });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.search).toBe("design");
    expect(dto.page).toBe(2);
    expect(dto.limit).toBe(50);
  });

  it("accepts the maximum page size", async () => {
    const dto = parse({ limit: String(MAX_PAGE_SIZE) });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.limit).toBe(MAX_PAGE_SIZE);
  });

  it("rejects a limit above the maximum page size", async () => {
    expect(
      await errorProperties({ limit: String(MAX_PAGE_SIZE + 1) }),
    ).toContain("limit");
  });

  it("rejects a limit below one", async () => {
    expect(await errorProperties({ limit: "0" })).toContain("limit");
  });

  it("rejects a non-integer page", async () => {
    expect(await errorProperties({ page: "1.5" })).toContain("page");
  });

  it("rejects a non-numeric limit", async () => {
    expect(await errorProperties({ limit: "abc" })).toContain("limit");
  });
});
