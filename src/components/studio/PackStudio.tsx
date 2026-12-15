"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_PACKS, readBackupFile } from "@/lib/custom-packs";
import { useCustomPacks } from "./useCustomPacks";
import { PackEditor } from "./PackEditor";
import { downloadLibrary } from "./backup";
import { primaryButtonClass, quietButtonClass, panelClass } from "./styles";
import { Icon } from "@/components/ui/Icon";
import { Emoji, EmojiText } from "@/components/ui/Emoji";

export function PackStudio() {
  const library = useCustomPacks();
  const [selectedId, setSelectedId] = useState<string | null>(() =>
    typeof window === "undefined"
      ? null
      : new URLSearchParams(window.location.search).get("pack"),
  );
  const [importError, setImportError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [packSearch, setPackSearch] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const pack =
    library.packs.find((item) => item.id === selectedId) ?? library.packs[0];
  const atLimit = library.packs.length >= MAX_PACKS;
  const saving = library.saveState === "saving";
  const needsRecovery = library.saveState !== "saved" && !saving;
  const filteredPacks = library.packs.filter((item) =>
    (item.name.trim() || "Untitled pack")
      .toLocaleLowerCase()
      .includes(packSearch.trim().toLocaleLowerCase()),
  );

  useEffect(() => {
    if (library.saveState === "saved") return;
    function protectNavigation(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a[href]");
      if (
        !(anchor instanceof HTMLAnchorElement) ||
        anchor.hasAttribute("download")
      )
        return;
      const url = new URL(anchor.href, window.location.href);
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search
      )
        return;
      if (
        !window.confirm(
          "Your changes are not saved in this browser. Export a backup before leaving if you want to keep them. Leave the studio?",
        )
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
    document.addEventListener("click", protectNavigation, true);
    return () => document.removeEventListener("click", protectNavigation, true);
  }, [library.saveState]);

  function selectPack(id: string | null) {
    setSelectedId(id);
    setNotice(null);
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("pack", id);
    else url.searchParams.delete("pack");
    window.history.replaceState(window.history.state, "", url);
  }

  function createPack() {
    const created = library.createPack();
    if (created) {
      selectPack(created.id);
      setPackSearch("");
      requestAnimationFrame(() =>
        document.getElementById("pack-name")?.focus(),
      );
      setImportError(null);
    }
  }

  function backupLibrary() {
    try {
      downloadLibrary(library.packs);
      setImportError(null);
      setNotice(
        "Backup started. Use Import pack to restore copies from this file.",
      );
    } catch {
      setNotice(null);
      setImportError(
        "Couldn’t download the library. Export individual packs to keep a copy.",
      );
    }
  }

  async function readImport(file: File | undefined) {
    if (!file) return;
    setImportError(null);
    setNotice(null);
    setImporting(true);
    try {
      const text = await readBackupFile(file);
      if (!inputRef.current?.isConnected) return;
      const imported = library.importBackup(text);
      selectPack(imported[0].id);
      setPackSearch("");
      setNotice(
        imported.length === 1
          ? "Pack imported as a new copy. Your existing packs are unchanged."
          : `${imported.length} packs imported as new copies. Your existing packs are unchanged.`,
      );
    } catch (error) {
      setImportError(
        error instanceof Error
          ? error.message
          : "This file could not be read. Please try another pack backup.",
      );
    } finally {
      setImporting(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <section className="flex-1 bg-[#fffaf0] px-4 py-5 text-[#132f49] sm:px-6 sm:py-8 lg:px-8">
      <div className="mx-auto max-w-[1440px]">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h1 className="text-3xl font-bold sm:text-4xl">Custom Pack Studio</h1>
          {library.ready && !needsRecovery && pack && (
            <p className="flex items-center gap-2 text-sm font-bold text-[#006761]">
              <Icon name={saving ? "clock" : "check"} size={17} />
              {saving ? "Saving…" : "Saved in this browser"}
            </p>
          )}
        </div>
        {!library.ready ? (
          <div
            role="status"
            className="rounded-2xl border-2 border-[#d5e4df] bg-white p-8"
          >
            <p className="font-bold">Opening your pack library…</p>
          </div>
        ) : (
          <>
            {needsRecovery && (
              <div
                id="save-recovery"
                tabIndex={-1}
                className="mb-5 scroll-mt-4 rounded-2xl border border-[#e2c77f] bg-[#fff6dc] px-4 py-3"
              >
                <p role="alert" className="flex items-center gap-2 font-bold">
                  <Icon name="warning" size={17} />
                  {library.saveState === "conflict"
                    ? "Another tab changed your library"
                    : library.saveState === "busy"
                      ? "Another tab is editing your library"
                      : library.saveState === "unavailable"
                        ? "Browser saving is unavailable"
                        : "Changes are not saved yet"}
                </p>
                <div className="mt-2 text-sm leading-6 text-[#445d70]">
                  <p>
                    {library.error ||
                      "Your work is still here. Keep a backup while saving is unavailable."}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-3">
                    <button
                      type="button"
                      className={quietButtonClass}
                      disabled={library.packs.length === 0}
                      onClick={backupLibrary}
                    >
                      Back up all packs
                    </button>
                    {(library.saveState === "unavailable" ||
                      library.saveState === "unsaved") && (
                      <button
                        type="button"
                        className={quietButtonClass}
                        onClick={library.retrySave}
                      >
                        Retry saving
                      </button>
                    )}
                    <button
                      type="button"
                      className={quietButtonClass}
                      onClick={() => {
                        if (
                          window.confirm(
                            "Reload the saved library? Any changes that have not been saved will be lost. Export a backup first to keep them.",
                          )
                        )
                          library.reload();
                      }}
                    >
                      Reload saved library
                    </button>
                  </div>
                </div>
              </div>
            )}
            {notice && (
              <p
                role="status"
                className="mb-5 rounded-xl bg-[#e1f5ef] px-4 py-3 text-sm leading-6"
              >
                {notice}
              </p>
            )}
            {importError && (
              <p
                role="alert"
                className="mb-5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-red-800 [overflow-wrap:anywhere]"
              >
                {importError}
              </p>
            )}
            <div className="grid items-start gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
              <aside
                aria-labelledby="library-title"
                className="min-w-0 rounded-3xl border border-[#c9ded7] bg-[#edf7ee] p-4 lg:sticky lg:top-6"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h2 id="library-title" className="text-xl font-black">
                    Your library
                  </h2>
                  <span className="text-sm text-[#445d70]">
                    {library.packs.length} / {MAX_PACKS}
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-1">
                  <button
                    type="button"
                    className={primaryButtonClass}
                    disabled={atLimit}
                    onClick={createPack}
                  >
                    <Icon name="plus" size={18} />
                    New pack
                  </button>
                  <button
                    type="button"
                    className={quietButtonClass}
                    disabled={atLimit || importing}
                    onClick={() => inputRef.current?.click()}
                  >
                    <Icon name="upload" size={18} />
                    {importing ? "Importing…" : "Import pack"}
                  </button>
                </div>
                <input
                  ref={inputRef}
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  aria-label="Import a Guessmoji pack or library backup"
                  onChange={(event) => {
                    void readImport(event.target.files?.[0]);
                  }}
                />
                {atLimit && (
                  <p className="mt-3 text-sm leading-6">
                    Your library is full. Export and remove a pack to make room.
                  </p>
                )}
                <p className="mt-4 text-sm leading-5 text-[#445d70]">
                  Packs stay in this browser. You can import a single pack or a
                  library backup.
                </p>
                {!needsRecovery && library.packs.length > 1 && (
                  <button
                    type="button"
                    className="inline-flex min-h-11 items-center gap-2 text-sm font-extrabold text-[#006761] hover:underline"
                    onClick={backupLibrary}
                  >
                    <Icon name="download" size={17} />
                    Back up all packs
                  </button>
                )}
                {(library.packs.length > 5 || Boolean(packSearch)) && (
                  <label className="mt-4 block text-sm font-bold">
                    Find a pack
                    <input
                      type="search"
                      className="mt-2 min-h-11 w-full min-w-0 rounded-xl border border-[#b9d4cf] bg-white px-3 font-normal focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#007570]"
                      value={packSearch}
                      onChange={(event) => setPackSearch(event.target.value)}
                      placeholder="Search your library"
                    />
                  </label>
                )}
                {library.packs.length > 0 && (
                  <ul className="mt-3 max-h-44 space-y-2 overflow-y-auto p-1 lg:max-h-[min(48vh,34rem)]">
                    {filteredPacks.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          aria-pressed={item.id === pack?.id}
                          className={`flex min-h-16 w-full items-center gap-3 rounded-2xl border p-3 text-left focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#007570] ${item.id === pack?.id ? "border-[#007570] bg-white shadow-[0_3px_0_#dbe9df]" : "border-transparent hover:border-[#8bc9c3] hover:bg-white/60"}`}
                          onClick={() => {
                            selectPack(item.id);
                            if (window.matchMedia("(width < 64rem)").matches) {
                              requestAnimationFrame(() => {
                                const details =
                                  document.getElementById("pack-title");
                                details?.focus({ preventScroll: true });
                                details?.scrollIntoView({ block: "start" });
                              });
                            }
                          }}
                        >
                          <span
                            className="max-w-12 shrink-0 overflow-hidden text-2xl"
                            aria-hidden="true"
                          >
                            <EmojiText text={item.icon.trim() || "🎨"} />
                          </span>
                          <span className="min-w-0">
                            <span className="block font-bold [overflow-wrap:anywhere]">
                              <EmojiText
                                text={item.name.trim() || "Untitled pack"}
                              />
                            </span>
                            <span className="mt-1 block text-sm text-[#445d70]">
                              {item.cards.length}{" "}
                              {item.cards.length === 1 ? "card" : "cards"}
                            </span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {packSearch && filteredPacks.length === 0 && (
                  <p className="mt-3 text-sm text-[#445d70]">
                    No packs match.{" "}
                    <button
                      type="button"
                      className="min-h-9 font-bold text-[#005c58] underline"
                      onClick={() => setPackSearch("")}
                    >
                      Clear search
                    </button>
                  </p>
                )}
              </aside>
              {pack ? (
                <PackEditor
                  key={pack.id}
                  pack={pack}
                  saved={library.saveState === "saved"}
                  needsRecovery={needsRecovery}
                  onChange={(next) => {
                    if (notice) setNotice(null);
                    library.updatePack(next);
                  }}
                  onDelete={() => {
                    library.deletePack(pack.id);
                    selectPack(null);
                    setNotice("Pack deleted.");
                  }}
                />
              ) : (
                <div
                  className={`${panelClass} grid place-items-center px-5 py-8 text-center sm:px-8 sm:py-12`}
                >
                  <h2 className="font-display text-2xl font-semibold sm:text-3xl">
                    Make your own emoji game
                  </h2>
                  <p className="mx-auto mt-3 max-w-md leading-7 text-[#445d70]">
                    Start a new pack, name your theme and add a clue for each
                    answer. You can finish it later.
                  </p>
                  <div className="mt-7 w-full max-w-sm -rotate-1 rounded-3xl border-2 border-[#b3dcd0] bg-[#effaf6] px-4 py-6 shadow-[0_5px_0_#c5e6de]">
                    <p className="text-sm font-extrabold text-[#006761]">
                      Example clue
                    </p>
                    <p className="my-4 flex justify-center gap-3 text-5xl sm:text-6xl">
                      <Emoji value="🐛" />
                      <Emoji value="🪽" />
                      <Emoji value="🌼" />
                    </p>
                    <p className="font-display text-2xl font-semibold">
                      Butterfly
                    </p>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
