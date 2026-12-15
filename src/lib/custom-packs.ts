import { clueGlyphs } from "@/lib/emoji";
import type { CustomCard, CustomPack } from "@/types/custom-pack";
import type { Category, Puzzle } from "@/types/puzzle";

export const CUSTOM_PACKS_STORAGE_KEY = "guessmoji:customPacks";
export const MAX_PACKS = 30;
export const MAX_CARDS = 100;
export const MAX_CLUE_EMOJI = 8;
export const MAX_IMPORT_BYTES = 1_000_000;
export const PACK_LIMITS = {
  name: 80,
  description: 300,
  icon: 32,
  answer: 120,
  emojis: 200,
  hint: 300,
  explanation: 1000,
} as const;
const VERSION = 1;
const FORMAT = "guessmoji-custom-pack";
const LIBRARY_FORMAT = "guessmoji-custom-library";
const MAX_LIBRARY_BYTES = MAX_IMPORT_BYTES * MAX_PACKS;

function newId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  // randomUUID requires HTTPS; getRandomValues also works on local HTTP hosts.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function createEmptyCard(): CustomCard {
  return {
    id: newId(),
    answer: "",
    emojis: "",
    difficulty: "medium",
    hint: "",
    explanation: "",
  };
}

export function createEmptyPack(): CustomPack {
  const now = Date.now();
  return {
    id: newId(),
    name: "",
    description: "",
    icon: "🎨",
    cards: [],
    createdAt: now,
    updatedAt: now,
  };
}

function object(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error(`${label} must be an object.`);
  return value as Record<string, unknown>;
}

function string(
  value: unknown,
  label: string,
  limit: number,
  required = false,
): string {
  if (
    typeof value !== "string" ||
    value.length > limit ||
    (required && !value.trim())
  ) {
    throw new Error(
      `${label} must be ${required ? "a nonempty" : "a"} string of at most ${limit} characters.`,
    );
  }
  return value;
}

function timestamp(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0)
    throw new Error(`${label} must be a valid timestamp.`);
  return value;
}

function parseCard(value: unknown, index: number): CustomCard {
  const row = object(value, `Card ${index + 1}`);
  if (!["easy", "medium", "hard"].includes(row.difficulty as string))
    throw new Error(`Card ${index + 1} has an invalid difficulty.`);
  return {
    id: string(row.id, `Card ${index + 1} ID`, 100, true),
    answer: string(row.answer, `Card ${index + 1} answer`, PACK_LIMITS.answer),
    emojis: string(row.emojis, `Card ${index + 1} clue`, PACK_LIMITS.emojis),
    difficulty: row.difficulty as CustomCard["difficulty"],
    hint: string(row.hint, `Card ${index + 1} hint`, PACK_LIMITS.hint),
    explanation: string(
      row.explanation,
      `Card ${index + 1} explanation`,
      PACK_LIMITS.explanation,
    ),
  };
}

// Only snapshots we validated and froze can reuse their serialized cards.
const encodedPacks = new WeakMap<object, string>();

function isSnapshot(value: unknown): value is CustomPack {
  return typeof value === "object" && value !== null && encodedPacks.has(value);
}

function parsePack(value: unknown): CustomPack {
  if (isSnapshot(value)) return value;
  const row = object(value, "Pack");
  if (!Array.isArray(row.cards) || row.cards.length > MAX_CARDS)
    throw new Error(`A pack must contain at most ${MAX_CARDS} cards.`);
  const cards = Array.from(row.cards, parseCard);
  if (new Set(cards.map((card) => card.id)).size !== cards.length)
    throw new Error("Card IDs must be unique within a pack.");
  return {
    id: string(row.id, "Pack ID", 100, true),
    name: string(row.name, "Pack name", PACK_LIMITS.name),
    description: string(
      row.description,
      "Pack description",
      PACK_LIMITS.description,
    ),
    icon: string(row.icon, "Pack icon", PACK_LIMITS.icon),
    cards,
    createdAt: timestamp(row.createdAt, "Created time"),
    updatedAt: timestamp(row.updatedAt, "Updated time"),
  };
}

function exceedsByteLimit(text: string, limit: number): boolean {
  // Each UTF-16 code unit encodes to at most three UTF-8 bytes.
  return (
    text.length > limit ||
    (text.length > limit / 3 &&
      new TextEncoder().encode(text).byteLength > limit)
  );
}

function parseJson(text: string, limit: number): unknown {
  if (exceedsByteLimit(text, limit))
    throw new Error(
      `File is too large. Maximum size is ${limit.toLocaleString()} bytes.`,
    );
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("This is not a valid JSON pack file.");
  }
}

export function exportPack(pack: CustomPack): string {
  const row = { format: FORMAT, version: VERSION, pack: parsePack(pack) };
  const formatted = JSON.stringify(row, null, 2);
  if (!exceedsByteLimit(formatted, MAX_IMPORT_BYTES)) return formatted;
  return JSON.stringify({ ...row, pack: withFreshIds(row.pack) });
}

export function importPack(text: string): CustomPack {
  return importSingle(object(parseJson(text, MAX_IMPORT_BYTES), "Pack file"));
}

function importSingle(row: Record<string, unknown>) {
  if (row.format !== FORMAT)
    throw new Error("This is not a Guessmoji custom pack file.");
  if (row.version !== VERSION)
    throw new Error("This pack file uses an unsupported version.");
  return copyPack(parsePack(row.pack));
}

function withFreshIds(pack: CustomPack): CustomPack {
  return {
    ...pack,
    id: newId(),
    cards: pack.cards.map((card) => ({ ...card, id: newId() })),
  };
}

function copyPack(pack: CustomPack): CustomPack {
  const now = Date.now();
  return { ...withFreshIds(pack), createdAt: now, updatedAt: now };
}

export function exportLibraryBackup(packs: CustomPack[]): string {
  if (!packs.length) throw new Error("There are no packs to back up.");
  const row = {
    format: LIBRARY_FORMAT,
    version: VERSION,
    packs: parseLibraryPacks(packs),
  };
  const backup = JSON.stringify(row);
  if (!exceedsByteLimit(backup, MAX_LIBRARY_BYTES)) return backup;
  return JSON.stringify({ ...row, packs: row.packs.map(withFreshIds) });
}

export async function readBackupFile(file: Blob): Promise<string> {
  if (file.size > MAX_LIBRARY_BYTES)
    throw new Error(
      "This file is too large. A library backup can be up to 30 MB.",
    );
  if (
    file.size > MAX_IMPORT_BYTES &&
    !(await file.slice(0, 512).text()).includes(LIBRARY_FORMAT)
  )
    throw new Error(
      "Choose a single-pack file up to 1 MB or a library backup.",
    );
  return file.text();
}

export function importBackup(text: string): CustomPack[] {
  const large = exceedsByteLimit(text, MAX_IMPORT_BYTES);
  if (large && !text.slice(0, 512).includes(LIBRARY_FORMAT))
    throw new Error("This pack file is too large. Choose a file up to 1 MB.");
  const row = object(
    parseJson(text, large ? MAX_LIBRARY_BYTES : MAX_IMPORT_BYTES),
    "Backup",
  );
  if (row.format !== LIBRARY_FORMAT) {
    if (large)
      throw new Error("This pack file is too large. Choose a file up to 1 MB.");
    return [importSingle(row)];
  }
  if (row.version !== VERSION)
    throw new Error(
      "This library backup uses an unsupported format or version.",
    );
  const packs = parseLibraryPacks(row.packs);
  if (!packs.length) throw new Error("This library backup contains no packs.");
  return packs.map(copyPack);
}

export function readPackLibrary(raw: string | null): CustomPack[] {
  if (raw === null) return [];
  const row = object(parseJson(raw, MAX_LIBRARY_BYTES), "Saved library");
  if (row.version !== VERSION)
    throw new Error("The saved library uses an unsupported version.");
  return parseLibraryPacks(row.packs);
}

function parseLibraryPacks(value: unknown): CustomPack[] {
  if (!Array.isArray(value) || value.length > MAX_PACKS)
    throw new Error(`A library must contain at most ${MAX_PACKS} packs.`);
  const packs = Array.from(value, parsePack);
  if (new Set(packs.map((pack) => pack.id)).size !== packs.length)
    throw new Error("Saved pack IDs must be unique.");
  return packs;
}

export function serializePackLibrary(packs: CustomPack[]): string {
  return preparePackLibrary(packs).serialized;
}

function encodeSnapshot(pack: CustomPack): string {
  const cached = encodedPacks.get(pack);
  if (cached) return cached;
  const json = JSON.stringify(pack);
  pack.cards.forEach(Object.freeze);
  Object.freeze(pack.cards);
  Object.freeze(pack);
  encodedPacks.set(pack, json);
  return json;
}

export function preparePackLibrary(packs: CustomPack[]): {
  packs: CustomPack[];
  serialized: string;
} {
  const safePacks = parseLibraryPacks(packs);
  const fragments = safePacks.map(encodeSnapshot);
  const serialized = `{"version":${VERSION},"packs":[${fragments.join(",")}]}`;
  if (exceedsByteLimit(serialized, MAX_LIBRARY_BYTES))
    throw new Error("The saved library is too large.");
  return { packs: safePacks, serialized };
}

function countClueEmoji(value: string): number | null {
  const symbols = clueGlyphs(value);
  for (const segment of symbols) {
    if (
      !/^[#*0-9]\uFE0F?\u20E3$/u.test(segment) &&
      !/^🏴[\u{E0020}-\u{E007E}]+\u{E007F}$/u.test(segment) &&
      !(
        /^[\p{Extended_Pictographic}\p{Emoji_Presentation}\p{Regional_Indicator}\p{Emoji_Modifier}\uFE0F\u200D]+$/u.test(
          segment,
        ) &&
        /[\p{Extended_Pictographic}\p{Emoji_Presentation}\p{Regional_Indicator}]/u.test(
          segment,
        ) &&
        !/^\p{Emoji_Modifier}+$/u.test(segment)
      )
    )
      return null;
  }
  return symbols.length || null;
}

export function isEmojiClue(value: string): boolean {
  return countClueEmoji(value) !== null;
}

type CardProblem = { field: "answer" | "emojis"; message: string };

export function getCardProblems(card: CustomCard): CardProblem[] {
  const problems: CardProblem[] = [];
  if (!card.answer.trim())
    problems.push({ field: "answer", message: "add an answer." });
  const count = countClueEmoji(card.emojis);
  if (count === null)
    problems.push({ field: "emojis", message: "add a clue using only emoji." });
  else if (count > MAX_CLUE_EMOJI)
    problems.push({
      field: "emojis",
      message: `use at most ${MAX_CLUE_EMOJI} emoji so the clue fits the screen.`,
    });
  return problems;
}

export function getPackProblems(pack: CustomPack): string[] {
  const problems: string[] = [];
  if (!pack.name.trim()) problems.push("Give your pack a name.");
  if (!pack.cards.length) problems.push("Add at least one card to play.");
  pack.cards.forEach((card, index) => {
    for (const { message } of getCardProblems(card)) {
      problems.push(`Card ${index + 1}: ${message}`);
    }
  });
  return problems;
}

export function packToGame(pack: CustomPack): {
  category: Category;
  puzzles: Puzzle[];
} {
  const problems = getPackProblems(pack);
  if (problems.length) throw new Error(problems.join(" "));
  const categoryId = `custom-${pack.id}`;
  return {
    category: {
      id: categoryId,
      slug: categoryId,
      name: pack.name.trim(),
      description: pack.description.trim(),
      ...(pack.icon.trim() ? { icon: pack.icon.trim() } : {}),
    },
    puzzles: pack.cards.map((card) => ({
      id: `${categoryId}-${card.id}`,
      categoryId,
      answer: card.answer.trim(),
      emojis: card.emojis.trim(),
      difficulty: card.difficulty,
      ...(card.hint.trim() ? { hint: card.hint.trim() } : {}),
      ...(card.explanation.trim()
        ? { explanation: card.explanation.trim() }
        : {}),
    })),
  };
}
