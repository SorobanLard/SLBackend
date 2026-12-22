import "reflect-metadata";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { MergeTagsDto } from "./merge-tags.dto";

const createDto = (plain: Record<string, unknown>): MergeTagsDto =>
  plainToInstance(MergeTagsDto, plain);

const getErrorProperties = async (
  plain: Record<string, unknown>,
): Promise<string[]> => {
  const errors = await validate(createDto(plain));
  return errors.map((e) => e.property).sort();
};

describe("MergeTagsDto", () => {
  describe("valid payloads", () => {
    it("accepts a single source tag id", async () => {
      const dto = createDto({ sourceTagIds: ["uuid-source-1"] });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.sourceTagIds).toEqual(["uuid-source-1"]);
    });

    it("accepts multiple source tag ids", async () => {
      const sourceTagIds = ["uuid-source-1", "uuid-source-2", "uuid-source-3"];
      const dto = createDto({ sourceTagIds });
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.sourceTagIds).toEqual(sourceTagIds);
    });

    it("preserves the submitted order of source tag ids", async () => {
      const dto = createDto({
        sourceTagIds: ["uuid-source-2", "uuid-source-1"],
      });

      expect(dto.sourceTagIds).toEqual(["uuid-source-2", "uuid-source-1"]);
    });
  });

  describe("invalid payloads", () => {
    it("rejects a missing sourceTagIds field", async () => {
      expect(await getErrorProperties({})).toEqual(["sourceTagIds"]);
    });

    it("rejects a non-array sourceTagIds value", async () => {
      expect(
        await getErrorProperties({ sourceTagIds: "uuid-source-1" }),
      ).toEqual(["sourceTagIds"]);
      expect(await getErrorProperties({ sourceTagIds: 123 })).toEqual([
        "sourceTagIds",
      ]);
      expect(await getErrorProperties({ sourceTagIds: null })).toEqual([
        "sourceTagIds",
      ]);
    });

    it("rejects an empty sourceTagIds array", async () => {
      expect(await getErrorProperties({ sourceTagIds: [] })).toEqual([
        "sourceTagIds",
      ]);
    });

    it("rejects non-string entries in sourceTagIds", async () => {
      expect(await getErrorProperties({ sourceTagIds: [123] })).toEqual([
        "sourceTagIds",
      ]);
      expect(
        await getErrorProperties({ sourceTagIds: ["uuid-source-1", null] }),
      ).toEqual(["sourceTagIds"]);
      expect(
        await getErrorProperties({
          sourceTagIds: [{ id: "uuid-source-1" }],
        }),
      ).toEqual(["sourceTagIds"]);
    });
  });

  describe("transformations", () => {
    it("keeps sourceTagIds stable through plainToInstance", async () => {
      const sourceTagIds = ["uuid-source-1", "uuid-source-2"];
      const dto = createDto({ sourceTagIds });

      expect(dto).toBeInstanceOf(MergeTagsDto);
      expect(dto.sourceTagIds).toEqual(sourceTagIds);
      expect(await validate(dto)).toHaveLength(0);
    });

    it("leaves sourceTagIds undefined when omitted", () => {
      const dto = createDto({});

      expect(dto.sourceTagIds).toBeUndefined();
    });
  });
});
