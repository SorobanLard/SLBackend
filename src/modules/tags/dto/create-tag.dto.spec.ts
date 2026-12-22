import "reflect-metadata";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { CreateTagDto } from "./create-tag.dto";

const createDto = (plain: Record<string, unknown>): CreateTagDto =>
  plainToInstance(CreateTagDto, plain);

const getErrorProperties = async (
  plain: Record<string, unknown>,
): Promise<string[]> => {
  const errors = await validate(createDto(plain));
  return errors.map((e) => e.property).sort();
};

describe("CreateTagDto", () => {
  describe("valid payloads", () => {
    it("accepts a representative label", async () => {
      const dto = createDto({ label: "Web Design" });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.label).toBe("Web Design");
    });

    it("accepts the minimum length of 2 characters", async () => {
      const dto = createDto({ label: "UI" });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.label).toBe("UI");
    });

    it("accepts the maximum length of 50 characters", async () => {
      const label = "a".repeat(50);
      const dto = createDto({ label });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.label).toBe(label);
    });

    it("accepts accented and unicode letters", async () => {
      const errors = await validate(createDto({ label: "Café Crème" }));

      expect(errors).toHaveLength(0);
    });

    it("accepts digits, spaces, hyphens and ampersands", async () => {
      const errors = await validate(
        createDto({ label: "Web-2 & 2024 Design" }),
      );

      expect(errors).toHaveLength(0);
    });
  });

  describe("invalid payloads", () => {
    it("rejects a missing label", async () => {
      expect(await getErrorProperties({})).toEqual(["label"]);
    });

    it("rejects an empty label", async () => {
      expect(await getErrorProperties({ label: "" })).toEqual(["label"]);
    });

    it("rejects a label shorter than 2 characters", async () => {
      expect(await getErrorProperties({ label: "A" })).toEqual(["label"]);
    });

    it("rejects a label longer than 50 characters", async () => {
      expect(await getErrorProperties({ label: "a".repeat(51) })).toEqual([
        "label",
      ]);
    });

    it("rejects a label that is not a string", async () => {
      expect(await getErrorProperties({ label: 123 })).toEqual(["label"]);
      expect(await getErrorProperties({ label: null })).toEqual(["label"]);
      expect(await getErrorProperties({ label: ["Web Design"] })).toEqual([
        "label",
      ]);
      expect(
        await getErrorProperties({ label: { text: "Web Design" } }),
      ).toEqual(["label"]);
    });

    it("rejects a label with disallowed characters", async () => {
      expect(await getErrorProperties({ label: "Web_Design" })).toEqual([
        "label",
      ]);
      expect(await getErrorProperties({ label: "Web Design!" })).toEqual([
        "label",
      ]);
      expect(await getErrorProperties({ label: "Web@Design" })).toEqual([
        "label",
      ]);
      expect(await getErrorProperties({ label: "<script>" })).toEqual([
        "label",
      ]);
      expect(await getErrorProperties({ label: "Design 🎉" })).toEqual([
        "label",
      ]);
    });
  });

  describe("transformations", () => {
    it("keeps the label value stable through plainToInstance", async () => {
      const dto = createDto({ label: "Web Design" });

      expect(dto).toBeInstanceOf(CreateTagDto);
      expect(dto.label).toBe("Web Design");
      expect(await validate(dto)).toHaveLength(0);
    });

    it("leaves the label undefined when omitted", () => {
      const dto = createDto({});

      expect(dto.label).toBeUndefined();
    });
  });
});
