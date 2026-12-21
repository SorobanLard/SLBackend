import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { SuspendUserDto } from "./suspend-user.dto";

describe("SuspendUserDto (Issue #599)", () => {
  const parse = (plain: Record<string, unknown>): SuspendUserDto =>
    plainToInstance(SuspendUserDto, plain);

  const errorProperties = async (
    plain: Record<string, unknown>,
  ): Promise<string[]> => {
    const errors = await validate(parse(plain));
    return errors.map((error) => error.property).sort();
  };

  it("accepts valid required fields without optional notes", async () => {
    const dto = parse({
      reason: "Pending investigation",
      suspendedUntil: "2026-08-15T00:00:00Z",
    });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.reason).toBe("Pending investigation");
    expect(dto.suspendedUntil).toBe("2026-08-15T00:00:00Z");
    expect(dto.notes).toBeUndefined();
  });

  it("accepts valid optional notes", async () => {
    const dto = parse({
      reason: "Temporary suspension",
      suspendedUntil: "2026-08-15T00:00:00Z",
      notes: "Appeal under review",
    });

    expect(await validate(dto)).toHaveLength(0);
    expect(dto.notes).toBe("Appeal under review");
  });

  it("rejects a missing reason", async () => {
    expect(
      await errorProperties({ suspendedUntil: "2026-08-15T00:00:00Z" }),
    ).toContain("reason");
  });

  it("rejects an empty reason", async () => {
    expect(
      await errorProperties({
        reason: "",
        suspendedUntil: "2026-08-15T00:00:00Z",
      }),
    ).toContain("reason");
  });

  it("rejects a non-string reason", async () => {
    expect(
      await errorProperties({
        reason: 123,
        suspendedUntil: "2026-08-15T00:00:00Z",
      }),
    ).toContain("reason");
  });

  it("rejects a missing suspension date", async () => {
    expect(
      await errorProperties({ reason: "Pending investigation" }),
    ).toContain("suspendedUntil");
  });

  it("rejects a malformed suspension date", async () => {
    expect(
      await errorProperties({
        reason: "Pending investigation",
        suspendedUntil: "not-a-date",
      }),
    ).toContain("suspendedUntil");
  });

  it("rejects a non-string suspension date", async () => {
    expect(
      await errorProperties({
        reason: "Pending investigation",
        suspendedUntil: 123,
      }),
    ).toContain("suspendedUntil");
  });

  it("rejects a non-string notes value", async () => {
    expect(
      await errorProperties({
        reason: "Pending investigation",
        suspendedUntil: "2026-08-15T00:00:00Z",
        notes: 123,
      }),
    ).toContain("notes");
  });
});
