// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCustomPacks } from "./useCustomPacks";
import {
  CUSTOM_PACKS_STORAGE_KEY,
  createEmptyPack,
  exportPack,
  exportLibraryBackup,
  MAX_PACKS,
  readPackLibrary,
  serializePackLibrary,
} from "@/lib/custom-packs";

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

describe("custom library persistence", () => {
  let library: ReturnType<typeof useCustomPacks>;
  let container: HTMLDivElement;
  let root: Root;
  function Harness() {
    library = useCustomPacks();
    return <div>{library.packs.map((pack) => pack.name).join("|")}</div>;
  }
  function mount() {
    act(() => root.render(<Harness />));
    act(() => vi.runAllTimers());
  }
  function createNamed(name: string) {
    let pack = createEmptyPack();
    act(() => {
      pack = library.createPack()!;
    });
    act(() => library.updatePack({ ...pack, name }));
    return pack.id;
  }
  function savedNames() {
    return readPackLibrary(
      window.localStorage.getItem(CUSTOM_PACKS_STORAGE_KEY),
    ).map((pack) => pack.name);
  }
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    window.localStorage.clear();
    // Deliberately reload successfully to discard this test's in-memory draft.
    act(() => library.reload());
    act(() => root.unmount());
    container.remove();
    vi.useRealTimers();
  });

  function queuedLocks() {
    const requests: { run: () => void; reject: (error: Error) => void }[] = [];
    let held = false;
    vi.stubGlobal("navigator", {
      locks: {
        request: (
          key: string,
          options: LockOptions,
          callback: (lock: object | null) => Promise<void> | undefined,
        ) =>
          new Promise<void>((resolve, reject) => {
            expect(key).toBe(CUSTOM_PACKS_STORAGE_KEY);
            expect(options).toMatchObject({ ifAvailable: true });
            requests.push({
              run: () => {
                if (held) {
                  callback(null);
                  resolve();
                  return;
                }
                held = true;
                void Promise.resolve(callback({})).then(() => {
                  held = false;
                  resolve();
                });
              },
              reject,
            });
          }),
      },
    });
    return {
      held: () => held,
      queued: () => requests.length,
      async grant() {
        const request = requests.shift();
        expect(request).toBeDefined();
        await act(async () => request!.run());
      },
      async fail() {
        const request = requests.shift();
        expect(request).toBeDefined();
        await act(async () => request!.reject(new Error("Lock unavailable")));
      },
    };
  }

  it("keeps rapid edits visible and saves only their latest snapshot while waiting for a lock", async () => {
    const locks = queuedLocks();
    mount();
    const id = createNamed("Latest title");
    act(() =>
      library.updatePack({
        ...library.packs[0],
        description: "Latest description",
      }),
    );
    expect(library.saveState).toBe("saving");
    expect(savedNames()).toEqual([]);
    const unload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(true);
    expect(locks.queued()).toBe(1);
    expect(library.packs[0]).toMatchObject({
      id,
      name: "Latest title",
      description: "Latest description",
    });
    await locks.grant();
    expect(library.saveState).toBe("saved");
    expect(
      readPackLibrary(window.localStorage.getItem(CUSTOM_PACKS_STORAGE_KEY))[0],
    ).toMatchObject({
      id,
      name: "Latest title",
      description: "Latest description",
    });
    const savedUnload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(savedUnload);
    expect(savedUnload.defaultPrevented).toBe(false);
  });

  it("preserves the losing draft when competing editors save from the same snapshot", async () => {
    const original = { ...createEmptyPack(), name: "Original" };
    window.localStorage.setItem(
      CUSTOM_PACKS_STORAGE_KEY,
      serializePackLibrary([original]),
    );
    const locks = queuedLocks();
    mount();
    const otherContainer = document.createElement("div");
    document.body.append(otherContainer);
    const otherRoot = createRoot(otherContainer);
    let other!: ReturnType<typeof useCustomPacks>;
    function OtherEditor() {
      other = useCustomPacks();
      return null;
    }
    act(() => otherRoot.render(<OtherEditor />));
    act(() => vi.runAllTimers());
    try {
      act(() =>
        library.updatePack({ ...library.packs[0], name: "First tab edit" }),
      );
      act(() =>
        other.updatePack({ ...other.packs[0], name: "Second tab edit" }),
      );
      await locks.grant();
      await locks.grant();
      expect(savedNames()).toEqual(["First tab edit"]);
      expect(other.packs[0].name).toBe("Second tab edit");
      expect(other.saveState).toBe("busy");
      expect(locks.held()).toBe(true);
      act(() => other.updatePack({ ...other.packs[0], name: "Kept editing" }));
      expect(locks.queued()).toBe(0);
      expect(savedNames()).toEqual(["First tab edit"]);
      await act(async () => root.unmount());
      expect(locks.held()).toBe(false);
      act(() => other.retrySave());
      expect(locks.queued()).toBe(0);
      expect(other.packs[0].name).toBe("Kept editing");
      expect(other.saveState).toBe("busy");
      expect(savedNames()).toEqual(["First tab edit"]);
      expect(library.packs[0].name).toBe("First tab edit");
      expect(library.saveState).toBe("saved");
    } finally {
      act(() => other.reload());
      act(() => otherRoot.unmount());
      otherContainer.remove();
    }
  });

  it("cancels pending writes when the user explicitly reloads the saved library", async () => {
    const locks = queuedLocks();
    mount();
    createNamed("Discarded pending draft");
    act(() => library.reload());
    await locks.grant();
    expect(locks.held()).toBe(false);
    expect(library.packs).toEqual([]);
    expect(library.saveState).toBe("saved");
    expect(savedNames()).toEqual([]);
  });

  it("resumes the latest pending draft after navigation and cancels the old editor's writes", async () => {
    const locks = queuedLocks();
    mount();
    const id = createNamed("Draft across navigation");
    act(() => root.unmount());
    root = createRoot(container);
    mount();
    expect(library.packs[0]).toMatchObject({
      id,
      name: "Draft across navigation",
    });
    act(() =>
      library.updatePack({ ...library.packs[0], name: "Changed after return" }),
    );
    await locks.grant();
    expect(library.packs[0].name).toBe("Changed after return");
    expect(savedNames()).toEqual([]);
    await locks.grant();
    expect(savedNames()).toEqual(["Changed after return"]);
    expect(library.saveState).toBe("saved");
  });

  it("retains the latest draft when acquiring a browser lock fails", async () => {
    const locks = queuedLocks();
    mount();
    createNamed("Recoverable draft");
    expect(library.saveState).toBe("saving");
    await locks.fail();
    expect(library.saveState).toBe("unsaved");
    expect(library.packs[0].name).toBe("Recoverable draft");
    expect(savedNames()).toEqual([]);
    act(() => library.retrySave());
    await locks.grant();
    expect(savedNames()).toEqual(["Recoverable draft"]);
    expect(library.saveState).toBe("saved");
  });

  it("cancels a pending write on a cross-tab event even if the storage cache is stale", async () => {
    const locks = queuedLocks();
    mount();
    createNamed("Draft");
    const remote = serializePackLibrary([
      { ...createEmptyPack(), name: "Other tab" },
    ]);
    act(() =>
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: CUSTOM_PACKS_STORAGE_KEY,
          newValue: remote,
        }),
      ),
    );
    await locks.grant();
    expect(library.saveState).toBe("conflict");
    expect(library.packs[0].name).toBe("Draft");
    expect(savedNames()).toEqual([]);
    act(() =>
      library.updatePack({ ...library.packs[0], name: "Local revision" }),
    );
    act(() => library.retrySave());
    expect(locks.queued()).toBe(0);
    expect(library.saveState).toBe("conflict");
    expect(savedNames()).toEqual([]);
  });

  it("preserves a successfully authored version if a late peer event replaces it", () => {
    mount();
    createNamed("First tab");
    const remote = serializePackLibrary([
      { ...createEmptyPack(), name: "Other tab" },
    ]);
    window.localStorage.setItem(CUSTOM_PACKS_STORAGE_KEY, remote);
    act(() =>
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: CUSTOM_PACKS_STORAGE_KEY,
          newValue: remote,
        }),
      ),
    );
    expect(library.saveState).toBe("conflict");
    expect(importedName(exportPack(library.packs[0]))).toBe("First tab");
    expect(savedNames()).toEqual(["Other tab"]);
  });

  it("releases the writer for a cached page and reads the current library on return", async () => {
    const locks = queuedLocks();
    mount();
    createNamed("First tab");
    await locks.grant();
    expect(locks.held()).toBe(true);
    await act(async () => {
      window.dispatchEvent(
        new PageTransitionEvent("pagehide", { persisted: true }),
      );
    });
    expect(locks.held()).toBe(false);
    window.localStorage.setItem(
      CUSTOM_PACKS_STORAGE_KEY,
      serializePackLibrary([{ ...createEmptyPack(), name: "Current" }]),
    );
    act(() =>
      window.dispatchEvent(
        new PageTransitionEvent("pageshow", { persisted: true }),
      ),
    );
    expect(library.packs[0].name).toBe("Current");
  });

  it("saves consecutive edits across pack switches synchronously", () => {
    mount();
    const first = createNamed("First");
    createNamed("Second");
    act(() =>
      library.updatePack({
        ...library.packs.find((pack) => pack.id === first)!,
        description: "Changed after switching",
      }),
    );
    expect(savedNames()).toEqual(["First", "Second"]);
    expect(
      readPackLibrary(window.localStorage.getItem(CUSTOM_PACKS_STORAGE_KEY))[0]
        .description,
    ).toBe("Changed after switching");
    expect(library.saveState).toBe("saved");
    act(() => root.unmount());
    root = createRoot(container);
    mount();
    expect(library.packs.map((pack) => pack.name)).toEqual(["First", "Second"]);
  });

  it("rejects invalid pack edits before changing either the draft or saved library", () => {
    mount();
    createNamed("Keep the valid pack");
    const before = window.localStorage.getItem(CUSTOM_PACKS_STORAGE_KEY);
    const pack = library.packs[0];
    expect(() =>
      library.updatePack({ ...pack, name: "x".repeat(81) }),
    ).toThrow();
    expect(library.packs[0]).toEqual(pack);
    expect(library.saveState).toBe("saved");
    expect(window.localStorage.getItem(CUSTOM_PACKS_STORAGE_KEY)).toBe(before);
    const unload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(false);
  });

  it("saves a sanitized snapshot that later caller mutations cannot alter", () => {
    mount();
    createNamed("Original");
    const edited = {
      ...library.packs[0],
      name: "Accepted edit",
      extra: "ignored",
    };
    act(() => library.updatePack(edited));
    edited.name = "Mutated by caller";
    expect(library.packs[0].name).toBe("Accepted edit");
    expect(Object.keys(library.packs[0])).not.toContain("extra");
    expect(savedNames()).toEqual(["Accepted edit"]);
  });

  it("retains a quota-failed draft, blocks unload, and retries saving", () => {
    mount();
    const write = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new DOMException("Quota full", "QuotaExceededError");
      });
    createNamed("Keep me");
    expect(library.saveState).toBe("unsaved");
    expect(library.packs[0].name).toBe("Keep me");
    expect(window.localStorage.getItem(CUSTOM_PACKS_STORAGE_KEY)).toBeNull();
    const unload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(true);
    write.mockRestore();
    act(() => library.retrySave());
    expect(library.saveState).toBe("saved");
    expect(savedNames()).toEqual(["Keep me"]);
    const cleanUnload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(cleanUnload);
    expect(cleanUnload.defaultPrevented).toBe(false);
  });

  it("keeps a failed-write draft across route unmount and remount, then retries", () => {
    mount();
    const write = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("Storage full");
      });
    const id = createNamed("History draft");
    act(() => root.unmount());
    const awayUnload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(awayUnload);
    expect(awayUnload.defaultPrevented).toBe(true);
    root = createRoot(container);
    mount();
    expect(library.packs[0]).toMatchObject({ id, name: "History draft" });
    expect(library.saveState).toBe("unsaved");
    const unload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(true);
    write.mockRestore();
    act(() => library.retrySave());
    expect(library.saveState).toBe("saved");
    expect(savedNames()).toEqual(["History draft"]);
    const savedUnload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(savedUnload);
    expect(savedUnload.defaultPrevented).toBe(false);
  });

  it("explicit successful reload discards the cached draft across remounts", () => {
    mount();
    const id = createNamed("Saved original");
    const write = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("Storage full");
      });
    act(() =>
      library.updatePack({ ...library.packs[0], name: "Discard this edit" }),
    );
    expect(library.saveState).toBe("unsaved");
    write.mockRestore();
    act(() => library.reload());
    expect(library.packs[0]).toMatchObject({ id, name: "Saved original" });
    expect(library.saveState).toBe("saved");
    act(() => root.unmount());
    root = createRoot(container);
    mount();
    expect(library.packs[0].name).toBe("Saved original");
    expect(library.saveState).toBe("saved");
  });

  it("keeps the original snapshot baseline when another tab changes storage while away", () => {
    mount();
    createNamed("Original");
    const write = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("Storage full");
      });
    act(() => library.updatePack({ ...library.packs[0], name: "Local draft" }));
    act(() => root.unmount());
    write.mockRestore();
    const remote = serializePackLibrary([
      { ...createEmptyPack(), name: "Remote while away" },
    ]);
    window.localStorage.setItem(CUSTOM_PACKS_STORAGE_KEY, remote);
    root = createRoot(container);
    mount();
    expect(library.packs[0].name).toBe("Local draft");
    act(() => library.retrySave());
    expect(library.saveState).toBe("conflict");
    expect(window.localStorage.getItem(CUSTOM_PACKS_STORAGE_KEY)).toBe(remote);
  });

  it("keeps cached drafts when a storage event arrives before remount hydration", () => {
    mount();
    const write = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("Storage full");
      });
    createNamed("Pending hydration draft");
    act(() => root.unmount());
    write.mockRestore();
    const remote = serializePackLibrary([
      { ...createEmptyPack(), name: "Remote event" },
    ]);
    window.localStorage.setItem(CUSTOM_PACKS_STORAGE_KEY, remote);
    root = createRoot(container);
    act(() => root.render(<Harness />));
    expect(library.ready).toBe(false);
    act(() =>
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: CUSTOM_PACKS_STORAGE_KEY,
          newValue: remote,
        }),
      ),
    );
    act(() => vi.runAllTimers());
    expect(library.packs[0].name).toBe("Pending hydration draft");
    expect(library.saveState).toBe("unsaved");
    act(() => library.retrySave());
    expect(library.saveState).toBe("conflict");
    expect(window.localStorage.getItem(CUSTOM_PACKS_STORAGE_KEY)).toBe(remote);
  });

  it("reads latest storage on cold hydration after an early storage event", () => {
    act(() => root.render(<Harness />));
    const latest = serializePackLibrary([
      { ...createEmptyPack(), name: "Latest before hydration" },
    ]);
    window.localStorage.setItem(CUSTOM_PACKS_STORAGE_KEY, latest);
    act(() =>
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: CUSTOM_PACKS_STORAGE_KEY,
          newValue: latest,
        }),
      ),
    );
    expect(library.ready).toBe(false);
    act(() => vi.runAllTimers());
    expect(library.packs[0].name).toBe("Latest before hydration");
    expect(library.saveState).toBe("saved");
  });

  it("retains blocked corrupt-storage drafts across route remounts", () => {
    const corrupt = '{"version":999,"packs":[]}';
    window.localStorage.setItem(CUSTOM_PACKS_STORAGE_KEY, corrupt);
    mount();
    createNamed("Blocked draft");
    act(() => root.unmount());
    root = createRoot(container);
    mount();
    expect(library.packs[0].name).toBe("Blocked draft");
    expect(library.saveState).toBe("unavailable");
    act(() => library.retrySave());
    expect(window.localStorage.getItem(CUSTOM_PACKS_STORAGE_KEY)).toBe(corrupt);
  });

  it("checks the expected snapshot before writing and retains conflicting drafts", () => {
    mount();
    const id = createNamed("Local");
    const remote = { ...createEmptyPack(), name: "Remote" };
    const remoteRaw = serializePackLibrary([remote]);
    window.localStorage.setItem(CUSTOM_PACKS_STORAGE_KEY, remoteRaw);
    act(() =>
      library.updatePack({
        ...library.packs.find((pack) => pack.id === id)!,
        name: "Unsaved local",
      }),
    );
    expect(library.saveState).toBe("conflict");
    expect(library.packs[0].name).toBe("Unsaved local");
    expect(window.localStorage.getItem(CUSTOM_PACKS_STORAGE_KEY)).toBe(
      remoteRaw,
    );
    act(() => library.retrySave());
    expect(library.saveState).toBe("conflict");
    act(() => library.reload());
    expect(library.packs[0].name).toBe("Remote");
    expect(library.saveState).toBe("saved");
  });

  it.each(["input", "textarea", "select"])(
    "refreshes a clean %s only after editing focus leaves",
    (field) => {
      const original = { ...createEmptyPack(), name: "Original" };
      window.localStorage.setItem(
        CUSTOM_PACKS_STORAGE_KEY,
        serializePackLibrary([original]),
      );
      mount();
      const editor = document.createElement("div");
      editor.dataset.packEditor = "";
      const input = document.createElement(field);
      editor.append(input);
      container.append(editor);
      input.focus();
      for (const name of ["Remote", "Latest"]) {
        const raw = serializePackLibrary([{ ...original, name }]);
        window.localStorage.setItem(CUSTOM_PACKS_STORAGE_KEY, raw);
        act(() => {
          window.dispatchEvent(
            new StorageEvent("storage", {
              key: CUSTOM_PACKS_STORAGE_KEY,
              newValue: raw,
            }),
          );
        });
        expect(library.packs[0].name).toBe("Original");
      }
      const unload = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(unload);
      expect(unload.defaultPrevented).toBe(false);
      act(() => input.blur());
      expect(library.packs[0].name).toBe("Latest");
      expect(library.saveState).toBe("saved");
    },
  );

  it("retains selected text on a stale storage event and never writes over the peer", () => {
    const original = { ...createEmptyPack(), name: "Sky watch" };
    window.localStorage.setItem(
      CUSTOM_PACKS_STORAGE_KEY,
      serializePackLibrary([original]),
    );
    mount();
    const editor = document.createElement("div");
    editor.dataset.packEditor = "";
    const input = document.createElement("input");
    editor.append(input);
    container.append(editor);
    input.focus();
    const write = vi.spyOn(Storage.prototype, "setItem");
    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: CUSTOM_PACKS_STORAGE_KEY,
          newValue: serializePackLibrary([{ ...original, name: "Orion" }]),
        }),
      );
    });
    act(() => library.updatePack({ ...library.packs[0], name: "Vega" }));
    act(() => input.blur());
    expect(library.packs[0].name).toBe("Vega");
    expect(library.saveState).toBe("conflict");
    expect(write).not.toHaveBeenCalled();
  });

  it("refreshes clean tabs from storage events and keeps unsaved tabs intact", () => {
    mount();
    const remote = serializePackLibrary([
      { ...createEmptyPack(), name: "Other tab" },
    ]);
    window.localStorage.setItem(CUSTOM_PACKS_STORAGE_KEY, remote);
    act(() =>
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: CUSTOM_PACKS_STORAGE_KEY,
          newValue: remote,
        }),
      ),
    );
    expect(library.packs[0].name).toBe("Other tab");
    const write = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("No space");
      });
    act(() => library.updatePack({ ...library.packs[0], name: "My draft" }));
    write.mockRestore();
    const changed = serializePackLibrary([
      { ...createEmptyPack(), name: "New remote" },
    ]);
    window.localStorage.setItem(CUSTOM_PACKS_STORAGE_KEY, changed);
    act(() =>
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: CUSTOM_PACKS_STORAGE_KEY,
          newValue: changed,
        }),
      ),
    );
    expect(library.packs[0].name).toBe("My draft");
    expect(library.saveState).toBe("conflict");
  });

  it.each(["corrupt JSON", '{"version":99,"packs":[]}'])(
    "never overwrites invalid library %s",
    (raw) => {
      window.localStorage.setItem(CUSTOM_PACKS_STORAGE_KEY, raw);
      mount();
      expect(library.ready).toBe(true);
      expect(library.saveState).toBe("unavailable");
      createNamed("Recovery draft");
      expect(library.packs[0].name).toBe("Recovery draft");
      expect(importedName(exportPack(library.packs[0]))).toBe("Recovery draft");
      act(() => library.retrySave());
      expect(window.localStorage.getItem(CUSTOM_PACKS_STORAGE_KEY)).toBe(raw);
    },
  );

  it("keeps an editable draft when reading storage is denied", () => {
    const read = vi
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => {
        throw new Error("Access denied");
      });
    mount();
    createNamed("Offline draft");
    expect(library.saveState).toBe("unavailable");
    expect(library.packs[0].name).toBe("Offline draft");
    read.mockRestore();
    act(() => library.retrySave());
    expect(library.saveState).toBe("saved");
    expect(savedNames()).toEqual(["Offline draft"]);
  });

  it("preserves an existing library when storage access recovers", () => {
    const existing = serializePackLibrary([
      { ...createEmptyPack(), name: "Existing" },
    ]);
    window.localStorage.setItem(CUSTOM_PACKS_STORAGE_KEY, existing);
    const read = vi
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => {
        throw new Error("Access denied");
      });
    mount();
    createNamed("Offline draft");
    read.mockRestore();
    act(() => library.retrySave());
    expect(library.saveState).toBe("conflict");
    expect(library.packs[0].name).toBe("Offline draft");
    expect(window.localStorage.getItem(CUSTOM_PACKS_STORAGE_KEY)).toBe(
      existing,
    );
  });

  it("imports an entire backup in a single write or leaves the current library alone", () => {
    const original = Array.from({ length: MAX_PACKS - 2 }, () =>
      createEmptyPack(),
    );
    window.localStorage.setItem(
      CUSTOM_PACKS_STORAGE_KEY,
      serializePackLibrary(original),
    );
    mount();
    const drafts = [
      { ...createEmptyPack(), name: "Comets" },
      { ...createEmptyPack(), name: "Stars" },
    ];
    const written = vi.spyOn(Storage.prototype, "setItem");
    const tooMany = exportLibraryBackup([...drafts, createEmptyPack()]);
    expect(() => library.importBackup(tooMany)).toThrow(/room/);
    const bad = JSON.parse(exportLibraryBackup(drafts));
    bad.packs[1].cards = [{ difficulty: "wrong" }];
    expect(() => library.importBackup(JSON.stringify(bad))).toThrow(
      /difficulty/,
    );
    expect(written).not.toHaveBeenCalled();
    expect(library.packs).toEqual(original);
    act(() => {
      library.importBackup(exportLibraryBackup(drafts));
    });
    expect(written).toHaveBeenCalledTimes(1);
    expect(savedNames().slice(-2)).toEqual(["Comets", "Stars"]);
    expect(library.packs.slice(0, -2)).toEqual(original);
  });

  it("rejects malformed imports and full libraries without changing saved packs", () => {
    const full = Array.from({ length: MAX_PACKS }, () => createEmptyPack());
    window.localStorage.setItem(
      CUSTOM_PACKS_STORAGE_KEY,
      serializePackLibrary(full),
    );
    mount();
    expect(() => library.importBackup(exportPack(createEmptyPack()))).toThrow(
      /full/,
    );
    act(() => {
      expect(library.createPack()).toBeNull();
    });
    expect(library.packs).toHaveLength(MAX_PACKS);
    act(() => library.deletePack(full[0].id));
    const before = window.localStorage.getItem(CUSTOM_PACKS_STORAGE_KEY);
    expect(() => library.importBackup("bad JSON")).toThrow();
    expect(window.localStorage.getItem(CUSTOM_PACKS_STORAGE_KEY)).toBe(before);
    act(() => {
      library.importBackup(
        exportPack({ ...createEmptyPack(), name: "Imported" }),
      );
    });
    expect(savedNames()).toContain("Imported");
  });
});

function importedName(text: string) {
  return JSON.parse(text).pack.name;
}
