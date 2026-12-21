import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { UpdateTagDto } from "./update-tag.dto";

describe("UpdateTagDto (Issue #597)", () => {
  const parse = (plain: Record<string, unknown>): UpdateTagDto =>
    plainToInstance(UpdateTagDto, plain);

  const errorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const errors = await validate(parse(plain));
    return errors.map((error) => error.property).sort();
  };

  it("accepts an empty payload because label is optional", async () => {
    const dto = parse({});

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.label).toBeUndefined();
  });

  it("accepts a valid label", async () => {
    const dto = parse({ label: "UI UX Design" });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.label).toBe("UI UX Design");
  });

  it("accepts the minimum label length", async () => {
    expect(await validate(parse({ label: "AB" }))).toHaveLength(0);
  });

  it("accepts the maximum label length", async () => {
    expect(await validate(parse({ label: "A".repeat(50) }))).toHaveLength(0);
  });

  it("accepts Unicode letters and ampersands", async () => {
    expect(
      await validate(parse({ label: "Design & Développement" })),
    ).toHaveLength(0);
  });

  it("rejects a non-string label", async () => {
    expect(await errorProperties({ label: 123 })).toContain("label");
  });

  it("rejects a label shorter than two characters", async () => {
    expect(await errorProperties({ label: "A" })).toContain("label");
  });

  it("rejects a label longer than fifty characters", async () => {
    expect(await errorProperties({ label: "A".repeat(51) })).toContain("label");
  });

  it("rejects characters outside the documented pattern", async () => {
    expect(await errorProperties({ label: "Design!" })).toContain("label");
  });
});
