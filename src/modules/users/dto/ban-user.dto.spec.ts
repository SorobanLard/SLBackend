import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { BanUserDto } from "./ban-user.dto";

describe("BanUserDto (Issue #598)", () => {
  const parse = (plain: Record<string, unknown>): BanUserDto =>
    plainToInstance(BanUserDto, plain);

  const errorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const errors = await validate(parse(plain));
    return errors.map((error) => error.property).sort();
  };

  it("accepts a reason with no optional notes", async () => {
    const dto = parse({ reason: "Repeated harassment" });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.reason).toBe("Repeated harassment");
    expect(dto.notes).toBeUndefined();
  });

  it("accepts a reason and optional notes", async () => {
    const dto = parse({
      reason: "Violation of community guidelines",
      notes: "User was warned three times",
    });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.reason).toBe("Violation of community guidelines");
    expect(dto.notes).toBe("User was warned three times");
  });

  it("rejects a missing reason", async () => {
    expect(await errorProperties({})).toContain("reason");
  });

  it("rejects an empty reason", async () => {
    expect(await errorProperties({ reason: "" })).toContain("reason");
  });

  it("rejects a non-string reason", async () => {
    expect(await errorProperties({ reason: 123 })).toContain("reason");
  });

  it("rejects a non-string notes value", async () => {
    expect(
      await errorProperties({ reason: "Harassment", notes: 123 }),
    ).toContain("notes");
  });
});
