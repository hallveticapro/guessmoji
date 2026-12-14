import { describe, expect, it } from "vitest";
import {
  readCategoryRoundHistory,
  ROUND_HISTORY_STORAGE_KEY,
  writeCategoryRoundHistory,
} from "@/components/game/round-history-storage";

describe("round-history storage", () => {
  it("returns an empty history when storage has no document", () => {
    const storage = createMemoryStorage();

    expect(readCategoryRoundHistory(storage, "animals")).toEqual([]);
  });

  it("returns an empty history for malformed or invalid documents", () => {
    const storage = createMemoryStorage();

    storage.setItem(ROUND_HISTORY_STORAGE_KEY, "not-json");
    expect(readCategoryRoundHistory(storage, "animals")).toEqual([]);

    storage.setItem(
      ROUND_HISTORY_STORAGE_KEY,
      JSON.stringify({ version: 2, categories: { animals: ["cat"] } }),
    );
    expect(readCategoryRoundHistory(storage, "animals")).toEqual([]);

    storage.setItem(
      ROUND_HISTORY_STORAGE_KEY,
      JSON.stringify({ version: 1, categories: { animals: "cat" } }),
    );
    expect(readCategoryRoundHistory(storage, "animals")).toEqual([]);
  });

  it("round-trips category histories", () => {
    const storage = createMemoryStorage();

    writeCategoryRoundHistory(storage, "animals", ["cat", "dog"]);

    expect(readCategoryRoundHistory(storage, "animals")).toEqual([
      "cat",
      "dog",
    ]);
  });

  it("keeps histories isolated by category", () => {
    const storage = createMemoryStorage();

    writeCategoryRoundHistory(storage, "animals", ["cat"]);
    writeCategoryRoundHistory(storage, "space", ["moon"]);

    expect(readCategoryRoundHistory(storage, "animals")).toEqual(["cat"]);
    expect(readCategoryRoundHistory(storage, "space")).toEqual(["moon"]);
  });

  it("handles unavailable and quota-limited storage", () => {
    expect(readCategoryRoundHistory(undefined, "animals")).toEqual([]);
    expect(() =>
      writeCategoryRoundHistory(undefined, "animals", ["cat"]),
    ).not.toThrow();

    const quotaStorage = {
      getItem() {
        return null;
      },
      setItem() {
        throw new Error("quota exceeded");
      },
    };

    expect(() =>
      writeCategoryRoundHistory(quotaStorage, "animals", ["cat"]),
    ).not.toThrow();
  });

  it("swallows storage read and write errors", () => {
    const throwingStorage = {
      getItem() {
        throw new Error("read failed");
      },
      setItem() {
        throw new Error("write failed");
      },
    };

    expect(readCategoryRoundHistory(throwingStorage, "animals")).toEqual([]);
    expect(() =>
      writeCategoryRoundHistory(throwingStorage, "animals", ["cat"]),
    ).not.toThrow();
  });

  it("preserves a newer history document when this app cannot read its version", () => {
    const storage = createMemoryStorage();
    const raw = JSON.stringify({
      version: 2,
      categories: { animals: ["cat"] },
      future: true,
    });
    storage.setItem(ROUND_HISTORY_STORAGE_KEY, raw);

    expect(readCategoryRoundHistory(storage, "animals")).toEqual([]);
    writeCategoryRoundHistory(storage, "animals", ["dog"]);

    expect(storage.getItem(ROUND_HISTORY_STORAGE_KEY)).toBe(raw);
  });

  it("does not write when reading the existing history fails", () => {
    const writes: string[] = [];
    const storage = {
      getItem() {
        throw new Error("Read blocked");
      },
      setItem(_key: string, value: string) {
        writes.push(value);
      },
    };

    writeCategoryRoundHistory(storage, "animals", ["cat"]);

    expect(writes).toEqual([]);
  });

  it("recovers malformed history while keeping the current versioned format", () => {
    const storage = createMemoryStorage();
    storage.setItem(ROUND_HISTORY_STORAGE_KEY, "not-json");

    writeCategoryRoundHistory(storage, "animals", ["cat"]);

    expect(
      JSON.parse(storage.getItem(ROUND_HISTORY_STORAGE_KEY) ?? ""),
    ).toEqual({
      version: 1,
      categories: { animals: ["cat"] },
    });
  });

  it("round-trips category names that also exist on Object.prototype", () => {
    const storage = createMemoryStorage();

    writeCategoryRoundHistory(storage, "__proto__", ["one"]);
    writeCategoryRoundHistory(storage, "constructor", ["two"]);
    writeCategoryRoundHistory(storage, "animals", ["cat"]);

    expect(readCategoryRoundHistory(storage, "__proto__")).toEqual(["one"]);
    expect(readCategoryRoundHistory(storage, "constructor")).toEqual(["two"]);
    expect(readCategoryRoundHistory(storage, "animals")).toEqual(["cat"]);
  });
});

function createMemoryStorage() {
  const values = new Map<string, string>();

  return {
    getItem(key: string) {
      return values.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      values.set(key, value);
    },
  };
}
