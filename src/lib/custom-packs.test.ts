import { describe, expect, it, vi } from "vitest";
import type { CustomPack } from "@/types/custom-pack";
import {
  createEmptyCard,
  createEmptyPack,
  exportLibraryBackup,
  exportPack,
  importBackup,
  readBackupFile,
  getPackProblems,
  importPack,
  isEmojiClue,
  MAX_CARDS,
  MAX_CLUE_EMOJI,
  MAX_IMPORT_BYTES,
  MAX_PACKS,
  PACK_LIMITS,
  packToGame,
  preparePackLibrary,
  readPackLibrary,
  serializePackLibrary,
} from "./custom-packs";

function example(): CustomPack {
  return {
    ...createEmptyPack(),
    name: "Weekend",
    description: "Things we do",
    cards: [
      {
        ...createEmptyCard(),
        answer: "Camping",
        emojis: "🏕️ 🌙",
        hint: "Outdoors",
        explanation: "A tent beneath the moon.",
        difficulty: "easy" as const,
      },
    ],
  };
}

describe("custom pack files", () => {
  it("prepares an independent, whitelisted snapshot with exactly the saved content", () => {
    const pack = example();
    const prepared = preparePackLibrary([
      { ...pack, extra: "ignored" } as CustomPack,
    ]);
    expect(readPackLibrary(prepared.serialized)).toEqual(prepared.packs);
    expect(prepared.packs).toEqual([pack]);
    pack.name = "Changed after preparation";
    pack.cards[0].answer = "Changed after preparation";
    expect(prepared.packs[0].name).toBe("Weekend");
    expect(prepared.packs[0].cards[0].answer).toBe("Camping");
    expect(Object.keys(prepared.packs[0])).not.toContain("extra");
  });

  it("serializes repeated library edits exactly like a fresh v1 snapshot", () => {
    const original = Array.from({ length: 6 }, (_, i) => ({
      ...example(),
      name: "Pack " + i,
      description: '"}],\n\u0000\t\\🪐',
    }));
    let previous = preparePackLibrary(original);
    for (let i = 0; i < 80; i++) {
      const order = [...previous.packs.slice(1), previous.packs[0]];
      if (i % 5 === 0) order.reverse();
      const index = i % order.length;
      order[index] = {
        ...order[index],
        name: "Round " + i,
        cards: [{ ...order[index].cards[0], answer: '" x ' + i + "🌟" }],
      };
      const next = preparePackLibrary(order);
      expect(next.serialized).toBe(
        JSON.stringify({ version: 1, packs: order }),
      );
      expect(readPackLibrary(next.serialized)).toEqual(order);
      expect(readPackLibrary(previous.serialized)).toEqual(previous.packs);
      previous = next;
    }
    expect(() =>
      preparePackLibrary([previous.packs[0], previous.packs[0]]),
    ).toThrow(/unique/);
    expect(preparePackLibrary([]).serialized).toBe('{"version":1,"packs":[]}');
  });

  it("keeps accepted card data immutable when another pack changes", () => {
    const first = preparePackLibrary([example(), createEmptyPack()]);
    expect(Reflect.set(first.packs[0], "name", "changed")).toBe(false);
    expect(Reflect.set(first.packs[0].cards, "length", 0)).toBe(false);
    expect(Reflect.set(first.packs[0].cards[0], "answer", "changed")).toBe(
      false,
    );
    const second = preparePackLibrary([
      first.packs[0],
      { ...first.packs[1], name: "New words" },
    ]);
    const loaded = readPackLibrary(second.serialized);
    expect(loaded[0]).toEqual(first.packs[0]);
    expect(loaded[1].name).toBe("New words");
  });

  it("honors edits to a mutable source and rejects untrusted fields even when frozen", () => {
    const source = example();
    const first = preparePackLibrary([source]);
    source.cards[0].answer = "Changed";
    const second = preparePackLibrary([source]);
    expect(readPackLibrary(first.serialized)[0].cards[0].answer).toBe(
      "Camping",
    );
    expect(readPackLibrary(second.serialized)[0].cards[0].answer).toBe(
      "Changed",
    );
    const frozen = Object.freeze({
      ...source,
      invalid: true,
      toJSON: () => ({ name: "Bad data" }),
    });
    expect(preparePackLibrary([frozen]).serialized).toBe(second.serialized);
    source.cards[0].answer = "a".repeat(PACK_LIMITS.answer + 1);
    expect(() => preparePackLibrary([frozen])).toThrow(/answer/);
  });

  it("rejects invalid edits and duplicate identities before serialization", () => {
    const pack = example();
    expect(() => serializePackLibrary([pack, pack])).toThrow(/unique/);
    expect(() =>
      serializePackLibrary([
        { ...pack, cards: [pack.cards[0], pack.cards[0]] },
      ]),
    ).toThrow(/unique/);
    expect(() =>
      serializePackLibrary([{ ...pack, name: "a".repeat(81) }]),
    ).toThrow(/Pack name/);
    expect(() => serializePackLibrary(new Array<CustomPack>(1))).toThrow();
    expect(() =>
      serializePackLibrary([{ ...pack, cards: new Array(1) }]),
    ).toThrow();
  });

  it("creates unique IDs when randomUUID is unavailable on HTTP", () => {
    const original = Object.getOwnPropertyDescriptor(crypto, "randomUUID");
    Object.defineProperty(crypto, "randomUUID", {
      value: undefined,
      configurable: true,
    });
    try {
      const ids = [
        createEmptyPack().id,
        createEmptyCard().id,
        createEmptyPack().id,
      ];
      expect(new Set(ids).size).toBe(3);
      for (const id of ids)
        expect(id).toMatch(
          /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
        );
    } finally {
      if (original) Object.defineProperty(crypto, "randomUUID", original);
      else Reflect.deleteProperty(crypto, "randomUUID");
    }
  });
  it("roundtrips every author field while giving each imported copy new identities", () => {
    const pack = example();
    const first = importPack(exportPack(pack));
    const second = importPack(exportPack(pack));
    expect(first).toMatchObject({
      name: pack.name,
      description: pack.description,
      icon: pack.icon,
      cards: [
        {
          answer: "Camping",
          emojis: "🏕️ 🌙",
          hint: "Outdoors",
          explanation: "A tent beneath the moon.",
          difficulty: "easy",
        },
      ],
    });
    expect(new Set([pack.id, first.id, second.id]).size).toBe(3);
    expect(
      new Set([pack.cards[0].id, first.cards[0].id, second.cards[0].id]).size,
    ).toBe(3);
  });

  it("exports and imports an unfinished draft for recovery", () => {
    const draft = createEmptyPack();
    draft.cards.push(createEmptyCard());
    expect(importPack(exportPack(draft)).cards[0].answer).toBe("");
    expect(importPack(exportPack(createEmptyPack())).cards).toEqual([]);
    expect(getPackProblems(draft)).toEqual([
      "Give your pack a name.",
      "Card 1: add an answer.",
      "Card 1: add a clue using only emoji.",
    ]);
  });

  it.each([
    ["bad JSON", "{"],
    [
      "unknown version",
      JSON.stringify({
        format: "guessmoji-custom-pack",
        version: 2,
        pack: example(),
      }),
    ],
    [
      "wrong format",
      JSON.stringify({ format: "other", version: 1, pack: example() }),
    ],
    [
      "missing required fields",
      JSON.stringify({
        format: "guessmoji-custom-pack",
        version: 1,
        pack: { name: "A" },
      }),
    ],
    [
      "invalid difficulty",
      JSON.stringify({
        format: "guessmoji-custom-pack",
        version: 1,
        pack: {
          ...example(),
          cards: [{ ...createEmptyCard(), difficulty: "impossible" }],
        },
      }),
    ],
    [
      "oversized card list",
      JSON.stringify({
        format: "guessmoji-custom-pack",
        version: 1,
        pack: {
          ...example(),
          cards: Array.from({ length: MAX_CARDS + 1 }, createEmptyCard),
        },
      }),
    ],
    [
      "oversized field",
      JSON.stringify({
        format: "guessmoji-custom-pack",
        version: 1,
        pack: { ...example(), name: "a".repeat(81) },
      }),
    ],
    ["oversized bytes", "🦋".repeat(MAX_IMPORT_BYTES / 4 + 1)],
  ])("rejects %s without partially importing", (_label, text) => {
    expect(() => importPack(text)).toThrow();
  });

  it("whitelists fields and drops prototype-related payload properties", () => {
    const json = JSON.parse(exportPack(example()));
    json.pack.extra = "untrusted";
    json.pack.cards[0].extra = "untrusted";
    Object.defineProperty(json.pack, "__proto__", {
      value: { polluted: true },
      enumerable: true,
    });
    const imported = importPack(JSON.stringify(json));
    expect(Object.keys(imported)).not.toContain("extra");
    expect(Object.keys(imported)).not.toContain("__proto__");
    expect(Object.keys(imported.cards[0])).not.toContain("extra");
    expect(({} as { polluted?: boolean }).polluted).toBeUndefined();
  });

  it("preserves library identities and rejects corrupt or unsupported existing storage", () => {
    const pack = example();
    expect(readPackLibrary(serializePackLibrary([pack]))).toEqual([pack]);
    expect(readPackLibrary(null)).toEqual([]);
    expect(() => readPackLibrary("oops")).toThrow();
    expect(() => readPackLibrary('{"version":9,"packs":[]}')).toThrow(
      /version/,
    );
    expect(() =>
      serializePackLibrary(
        Array.from({ length: MAX_PACKS + 1 }, createEmptyPack),
      ),
    ).toThrow();
  });
});

describe("custom game validation", () => {
  it("allows complex graphemes but bounds playable clue length for small screens", () => {
    const pack = example();
    pack.cards[0].emojis = Array.from(
      { length: MAX_CLUE_EMOJI },
      () => "👨‍👩‍👧‍👦",
    ).join(" ");
    expect(getPackProblems(pack)).toEqual([]);
    pack.cards[0].emojis += " 🎉";
    expect(getPackProblems(pack)).toEqual([
      "Card 1: use at most 8 emoji so the clue fits the screen.",
    ]);
    expect(importPack(exportPack(pack)).cards[0].emojis).toBe(
      pack.cards[0].emojis,
    );
  });
  it("counts joined emoji, flags, keycaps, modifiers and whitespace consistently", () => {
    const pack = example();
    pack.cards[0].emojis = " 👨‍👩‍👧‍👦\t🇺🇸 1️⃣ 👍🏽 🏕️ 🌙 🎉 🎈 ";
    expect(getPackProblems(pack)).toEqual([]);
    pack.cards[0].emojis += "\n🚀";
    expect(getPackProblems(pack)).toEqual([
      "Card 1: use at most 8 emoji so the clue fits the screen.",
    ]);
    pack.cards[0].emojis += " words";
    expect(getPackProblems(pack)).toEqual([
      "Card 1: add a clue using only emoji.",
    ]);
  });
  it.each([
    "🎉",
    "👨‍👩‍👧‍👦",
    "🇺🇸",
    "1️⃣",
    "🏕️ 🌙",
    "👍🏽",
    "🏴\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}",
  ])("accepts an emoji clue %s", (clue) =>
    expect(isEmojiClue(clue)).toBe(true),
  );
  it.each(["", "  ", "Camping 🏕️", "1", "#", "🏽", "hello", "🎉+🎈"])(
    "rejects non-clue %s",
    (clue) => expect(isEmojiClue(clue)).toBe(false),
  );
  it("identifies incomplete cards and maps populated optional reveal fields only", () => {
    const pack = example();
    expect(getPackProblems(pack)).toEqual([]);
    pack.cards.push({ ...createEmptyCard(), answer: "Party", emojis: "🎉" });
    const game = packToGame(pack);
    expect(game.category.id).toBe(`custom-${pack.id}`);
    expect(game.puzzles[0]).toMatchObject({
      categoryId: game.category.id,
      hint: "Outdoors",
      explanation: "A tent beneath the moon.",
    });
    expect(game.puzzles[1]).not.toHaveProperty("hint");
    expect(game.puzzles[1]).not.toHaveProperty("explanation");
    pack.cards[1].emojis = "word";
    expect(getPackProblems(pack)).toEqual([
      "Card 2: add a clue using only emoji.",
    ]);
    expect(() => packToGame(pack)).toThrow(/Card 2/);
  });
});

describe("portable library backups", () => {
  it("restores both unfinished and ready packs as independent copies", () => {
    const packs = [
      example(),
      { ...createEmptyPack(), cards: [createEmptyCard()] },
    ];
    const text = exportLibraryBackup(packs);
    const restored = importBackup(text);
    const repeated = importBackup(text);
    expect(restored.map((pack) => pack.name)).toEqual(["Weekend", ""]);
    expect(restored[1].cards[0].answer).toBe("");
    for (const [i, pack] of restored.entries()) {
      expect(pack.cards[0].answer).toBe(packs[i].cards[0].answer);
      expect(new Set([pack.id, packs[i].id, repeated[i].id]).size).toBe(3);
      expect(
        new Set([
          pack.cards[0].id,
          packs[i].cards[0].id,
          repeated[i].cards[0].id,
        ]).size,
      ).toBe(3);
    }
    expect(importBackup(exportPack(packs[0]))[0].cards[0].answer).toBe(
      "Camping",
    );
    expect(() => importPack(text)).toThrow();
  });

  it("rejects invalid, ambiguous or out-of-range library data", () => {
    const pack = example();
    const data = JSON.parse(exportLibraryBackup([pack]));
    for (const patch of [
      { version: 2 },
      { format: "other" },
      { packs: [] },
      { packs: [pack, pack] },
      { packs: Array(MAX_PACKS + 1).fill(pack) },
      {
        packs: [
          pack,
          {
            ...createEmptyPack(),
            cards: [{ ...createEmptyCard(), difficulty: "insane" }],
          },
        ],
      },
    ]) {
      expect(() =>
        importBackup(JSON.stringify({ ...data, ...patch })),
      ).toThrow();
    }
    const danger = {
      ...data,
      packs: [
        {
          ...pack,
          unexpected: "ignore",
          cards: [{ ...pack.cards[0], extra: 42 }],
        },
      ],
    };
    const [safe] = importBackup(JSON.stringify(danger));
    expect(safe).not.toHaveProperty("unexpected");
    expect(safe.cards[0]).not.toHaveProperty("extra");
  });

  it("keeps the single pack limit and checks the size before reading a large file", async () => {
    const large = new Blob([
      exportPack(example()),
      " ".repeat(MAX_IMPORT_BYTES),
    ]);
    const read = vi.spyOn(large, "text");
    await expect(readBackupFile(large)).rejects.toThrow(/1 MB/);
    expect(read).not.toHaveBeenCalled();
    expect(() =>
      importBackup(exportPack(example()) + " ".repeat(MAX_IMPORT_BYTES)),
    ).toThrow(/too large/);
    const tooLarge = {
      size: MAX_PACKS * MAX_IMPORT_BYTES + 1,
      text: vi.fn(),
      slice: vi.fn(),
    } as unknown as Blob;
    await expect(readBackupFile(tooLarge)).rejects.toThrow(/too large/);
    expect(tooLarge.text).not.toHaveBeenCalled();
    expect(tooLarge.slice).not.toHaveBeenCalled();
  });

  it("keeps even maximally escaped fields in a portable single-pack file", () => {
    const fill = (n: number) => "\0".repeat(n);
    const full = {
      ...createEmptyPack(),
      id: fill(100),
      name: fill(PACK_LIMITS.name),
      description: fill(PACK_LIMITS.description),
      icon: fill(PACK_LIMITS.icon),
      cards: Array.from({ length: MAX_CARDS }, (_, index) => ({
        ...createEmptyCard(),
        id: String(index).padEnd(100, "\0"),
        emojis: fill(PACK_LIMITS.emojis),
        answer: fill(PACK_LIMITS.answer),
        explanation: fill(PACK_LIMITS.explanation),
        hint: fill(PACK_LIMITS.hint),
      })),
    };
    const text = exportPack(full);
    expect(new Blob([text]).size).toBeLessThanOrEqual(MAX_IMPORT_BYTES);
    const restored = importPack(text);
    expect(restored.cards.map((c) => c.answer)).toEqual(
      full.cards.map((c) => c.answer),
    );
    expect(restored.cards.at(-1)?.explanation).toBe(
      full.cards.at(-1)?.explanation,
    );
  });

  it("distinguishes a format marker in user prose from the document format", () => {
    const pack = { ...example(), name: "guessmoji-custom-library" };
    expect(importBackup(exportPack(pack))[0].name).toBe(pack.name);
    expect(() =>
      importBackup(exportPack(pack) + " ".repeat(MAX_IMPORT_BYTES)),
    ).toThrow(/too large/);
    const backup = JSON.stringify({
      version: 1,
      format: "guessmoji-custom-library",
      packs: [pack],
    });
    expect(importBackup(backup)[0].name).toBe(pack.name);
  });

  it("round trips a multi-megabyte library at the pack and card limits", async () => {
    const packs = Array.from({ length: MAX_PACKS }, (_, i) => ({
      ...createEmptyPack(),
      name: "Deck " + i,
      cards: Array.from({ length: MAX_CARDS }, () => ({
        ...createEmptyCard(),
        explanation: "A".repeat(600),
      })),
    }));
    const blob = new Blob([exportLibraryBackup(packs)]);
    expect(blob.size).toBeGreaterThan(MAX_IMPORT_BYTES);
    const restored = importBackup(await readBackupFile(blob));
    expect(restored).toHaveLength(MAX_PACKS);
    expect(restored.at(-1)?.cards.at(-1)?.explanation).toBe("A".repeat(600));
  });
});
