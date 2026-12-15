"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createLibraryWriter } from "./library-writer";
import type { CustomPack } from "@/types/custom-pack";
import {
  CUSTOM_PACKS_STORAGE_KEY,
  MAX_PACKS,
  createEmptyPack,
  importBackup as parseImport,
  readPackLibrary,
  preparePackLibrary,
} from "@/lib/custom-packs";

type SaveState =
  "saved" | "saving" | "busy" | "unsaved" | "unavailable" | "conflict";
type LibraryState = {
  packs: CustomPack[];
  ready: boolean;
  saveState: SaveState;
  error: string | null;
};
const initial: LibraryState = {
  packs: [],
  ready: false,
  saveState: "saved",
  error: null,
};
// This tab's draft survives App Router history navigation even when browser
// storage cannot accept it. It is never shared with the server or other tabs.
let pendingSession: {
  state: LibraryState;
  expectedRaw: string | null | undefined;
  blocked: boolean;
} | null = null;

function guardPendingDraft(event: BeforeUnloadEvent) {
  if (!pendingSession) return;
  event.preventDefault();
  event.returnValue = "";
}

function cachePendingDraft(next: typeof pendingSession) {
  if (typeof window === "undefined") return;
  if (!pendingSession && next)
    window.addEventListener("beforeunload", guardPendingDraft);
  else if (pendingSession && !next)
    window.removeEventListener("beforeunload", guardPendingDraft);
  pendingSession = next;
}

const message = (error: unknown) =>
  error instanceof Error ? error.message : "Browser storage is unavailable.";

export function useCustomPacks() {
  const [state, setState] = useState<LibraryState>(initial);
  const current = useRef(state);
  const expectedRaw = useRef<string | null | undefined>(undefined);
  const dirty = useRef(false);
  const blocked = useRef(false);
  const [writer] = useState(createLibraryWriter);
  const authored = useRef(false);
  const refreshOnBlur = useRef(false);

  const publish = useCallback((next: LibraryState) => {
    current.current = next;
    cachePendingDraft(
      dirty.current
        ? {
            state: next,
            expectedRaw: expectedRaw.current,
            blocked: blocked.current,
          }
        : null,
    );
    setState(next);
  }, []);

  const reload = useCallback(() => {
    refreshOnBlur.current = false;
    writer.cancel();
    try {
      const raw = window.localStorage.getItem(CUSTOM_PACKS_STORAGE_KEY);
      const packs = readPackLibrary(raw);
      expectedRaw.current = raw;
      blocked.current = false;
      dirty.current = false;
      authored.current = false;
      publish({ packs, ready: true, saveState: "saved", error: null });
    } catch (error) {
      blocked.current = true;
      publish({
        ...current.current,
        ready: true,
        saveState: "unavailable",
        error: `Could not load your library: ${message(error)} Your existing browser data has been preserved.`,
      });
    }
  }, [publish, writer]);

  const conflict = useCallback(() => {
    refreshOnBlur.current = false;
    writer.cancel();
    dirty.current = true;
    publish({
      ...current.current,
      saveState: "conflict",
      error:
        "This tab kept your draft. Use Export backup to keep a copy. Reload the saved library, then use Import pack to add your copy.",
    });
  }, [publish, writer]);

  const persist = useCallback(
    (packs: CustomPack[], serialized: string) => {
      if (
        current.current.saveState === "busy" ||
        current.current.saveState === "conflict"
      )
        return;
      if (blocked.current || expectedRaw.current === undefined) {
        publish({
          ...current.current,
          packs,
          saveState: "unavailable",
          error:
            "Saving is unavailable until the existing library can be loaded. Export your drafts to keep a copy.",
        });
        return;
      }
      const failed = (error: unknown) => {
        writer.cancel();
        publish({
          ...current.current,
          packs,
          saveState: "unsaved",
          error: `Your changes are in this tab but could not be saved: ${message(error)} Export a copy or retry saving.`,
        });
      };
      writer.submit({
        waiting: () =>
          publish({
            ...current.current,
            packs,
            saveState: "saving",
            error: null,
          }),
        busy: () =>
          publish({
            ...current.current,
            packs,
            saveState: "busy",
            error:
              "Use Export backup to keep this draft. After leaving My Packs in the other tab, reload the saved library and use Import pack to add your copy.",
          }),
        failed,
        write: () => {
          try {
            const raw = window.localStorage.getItem(CUSTOM_PACKS_STORAGE_KEY);
            if (raw !== expectedRaw.current) return conflict();
            window.localStorage.setItem(CUSTOM_PACKS_STORAGE_KEY, serialized);
            expectedRaw.current = serialized;
            dirty.current = false;
            authored.current = true;
            publish({ packs, ready: true, saveState: "saved", error: null });
          } catch (error) {
            failed(error);
          }
        },
      });
    },
    [conflict, publish, writer],
  );

  const edit = useCallback(
    (packs: CustomPack[]) => {
      const prepared = preparePackLibrary(packs);
      dirty.current = true;
      publish({ ...current.current, packs: prepared.packs });
      if (refreshOnBlur.current) conflict();
      else persist(prepared.packs, prepared.serialized);
    },
    [conflict, persist, publish],
  );

  useEffect(() => {
    // Defer hydration so the first client render matches the server render.
    const timer = window.setTimeout(() => {
      if (pendingSession) {
        expectedRaw.current = pendingSession.expectedRaw;
        blocked.current = pendingSession.blocked;
        dirty.current = true;
        const restored = pendingSession.state;
        publish(restored);
        if (restored.saveState === "saving") {
          const prepared = preparePackLibrary(restored.packs);
          persist(prepared.packs, prepared.serialized);
        }
      } else reload();
    }, 0);
    const onStorage = (event: StorageEvent) => {
      // Hydration will read the latest saved data or restore this tab's draft.
      // An event before then must not replace a pending session.
      if (!current.current.ready) return;
      if (event.key !== CUSTOM_PACKS_STORAGE_KEY && event.key !== null) return;
      if (event.storageArea && event.storageArea !== window.localStorage)
        return;
      if (event.key !== null && event.newValue === expectedRaw.current) return;
      if (dirty.current || authored.current) return conflict();
      if (
        document.activeElement?.matches(
          "[data-pack-editor] :is(input:not([type=search]),textarea,select)",
        )
      ) {
        refreshOnBlur.current = true;
        return;
      }
      reload();
    };
    const onFocusOut = () => {
      if (refreshOnBlur.current) reload();
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      if (!dirty.current) reload();
      else if (current.current.saveState === "saving") {
        const prepared = preparePackLibrary(current.current.packs);
        persist(prepared.packs, prepared.serialized);
      }
    };
    document.addEventListener("focusout", onFocusOut);
    window.addEventListener("storage", onStorage);
    window.addEventListener("pagehide", writer.cancel);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      writer.cancel();
      window.clearTimeout(timer);
      document.removeEventListener("focusout", onFocusOut);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pagehide", writer.cancel);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [conflict, persist, publish, reload, writer]);

  const createPack = useCallback((): CustomPack | null => {
    if (!current.current.ready) return null;
    if (current.current.packs.length >= MAX_PACKS) {
      publish({
        ...current.current,
        error: `Your library is full. You can keep up to ${MAX_PACKS} packs.`,
      });
      return null;
    }
    const pack = createEmptyPack();
    edit([...current.current.packs, pack]);
    return pack;
  }, [edit, publish]);

  const updatePack = useCallback(
    (pack: CustomPack) => {
      if (
        !current.current.ready ||
        !current.current.packs.some((saved) => saved.id === pack.id)
      )
        return;
      edit(
        current.current.packs.map((saved) =>
          saved.id === pack.id
            ? { ...pack, createdAt: saved.createdAt, updatedAt: Date.now() }
            : saved,
        ),
      );
    },
    [edit],
  );

  const deletePack = useCallback(
    (id: string) => {
      if (
        !current.current.ready ||
        !current.current.packs.some((pack) => pack.id === id)
      )
        return;
      edit(current.current.packs.filter((pack) => pack.id !== id));
    },
    [edit],
  );

  const importBackup = useCallback(
    (text: string): CustomPack[] => {
      if (!current.current.ready)
        throw new Error(
          "Wait for your library to load before importing a pack.",
        );
      if (current.current.packs.length >= MAX_PACKS)
        throw new Error(
          `Your library is full. You can keep up to ${MAX_PACKS} packs.`,
        );
      const packs = parseImport(text);
      const room = MAX_PACKS - current.current.packs.length;
      if (packs.length > room)
        throw new Error(
          `This backup has ${packs.length} packs, but there’s room for ${room}. Try another browser or import individual packs.`,
        );
      edit([...current.current.packs, ...packs]);
      return packs;
    },
    [edit],
  );

  const retrySave = useCallback(() => {
    if (!dirty.current) {
      reload();
      return;
    }
    if (blocked.current || expectedRaw.current === undefined) {
      try {
        const raw = window.localStorage.getItem(CUSTOM_PACKS_STORAGE_KEY);
        readPackLibrary(raw);
        if (raw !== null) {
          publish({
            ...current.current,
            saveState: "conflict",
            error:
              "A saved library already exists. Export your drafts before reloading it.",
          });
          return;
        }
        // With no existing data, retrying cannot overwrite another library.
        expectedRaw.current = null;
        blocked.current = false;
      } catch (error) {
        publish({
          ...current.current,
          saveState: "unavailable",
          error: `Saving is still unavailable: ${message(error)} Your drafts and existing browser data have been preserved.`,
        });
        return;
      }
    }
    const prepared = preparePackLibrary(current.current.packs);
    persist(prepared.packs, prepared.serialized);
  }, [persist, publish, reload]);

  return {
    ...state,
    createPack,
    updatePack,
    deletePack,
    importBackup,
    reload,
    retrySave,
  };
}
