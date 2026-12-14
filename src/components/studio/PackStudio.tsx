"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_IMPORT_BYTES, MAX_PACKS } from "@/lib/custom-packs";
import { useCustomPacks } from "./useCustomPacks";
import { PackEditor, downloadPack } from "./PackEditor";
import { primaryButtonClass, quietButtonClass, panelClass } from "./styles";
import { Icon } from "@/components/ui/Icon";
import { Emoji } from "@/components/ui/Emoji";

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

  function createPack() {
    const created = library.createPack();
    if (created) {
      setSelectedId(created.id);
      setPackSearch("");
      setNotice("New pack created. Start by giving it a name.");
      setImportError(null);
    }
  }

  async function readImport(file: File | undefined) {
    if (!file) return;
    setImportError(null);
    setNotice(null);
    setImporting(true);
    try {
      if (file.size > MAX_IMPORT_BYTES)
        throw new Error("Choose a pack file smaller than 1 MB.");
      const imported = library.importPack(await file.text());
      setSelectedId(imported.id);
      setPackSearch("");
      setNotice(
        "Pack imported as a new copy. Your existing packs are unchanged.",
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
    <section className="flex-1 bg-[#fffaf0] px-4 py-8 text-[#132f49] sm:px-6 sm:py-10 lg:px-8">
      <div className="mx-auto max-w-[1440px]">
        <div className="mb-7 max-w-3xl">
          <p className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[#007570]">
            <Icon name="sparkles" size={18} />
            Made by you. Played together.
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Custom Pack Studio
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-[#445d70] sm:text-lg">
            Turn your lesson, family theme, or inside joke into a game. Build
            your clues, try a reveal, and bring everyone together.
          </p>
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
            <div
              className={`mb-5 rounded-2xl border px-4 py-3 ${library.saveState === "saved" ? "border-[#d6e6da] bg-[#f0f9ef]" : "border-[#e2c77f] bg-[#fff6dc]"}`}
            >
              <p
                role="status"
                className="flex items-center gap-2 text-sm font-bold"
              >
                <Icon
                  name={library.saveState === "saved" ? "check" : "warning"}
                  size={17}
                />
                {library.saveState === "saved"
                  ? "Saved in this browser"
                  : library.saveState === "conflict"
                    ? "Another tab changed your library"
                    : library.saveState === "unavailable"
                      ? "Browser saving is unavailable"
                      : "Changes are not saved yet"}
              </p>
              {library.saveState !== "saved" && (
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
                      onClick={() => {
                        try {
                          library.packs.forEach(downloadPack);
                          setNotice(
                            "Backup downloads started for all packs. Allow multiple downloads if your browser asks.",
                          );
                        } catch {
                          setImportError(
                            "Backups could not be downloaded. Please try again.",
                          );
                        }
                      }}
                    >
                      Back up all packs
                    </button>
                    {library.saveState !== "conflict" && (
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
              )}
            </div>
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
                  aria-label="Import a Guessmoji pack backup"
                  onChange={(event) => {
                    void readImport(event.target.files?.[0]);
                  }}
                />
                {atLimit && (
                  <p className="mt-3 text-sm leading-6">
                    Your library is full. Export and remove a pack to make room.
                  </p>
                )}
                <p className="mt-4 text-sm leading-6 text-[#445d70]">
                  Private to this browser. Export a backup to keep or share your
                  packs.
                </p>
                {library.packs.length > 5 && (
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
                  <ul className="mt-5 max-h-64 space-y-2 overflow-y-auto p-1 lg:max-h-[50vh]">
                    {filteredPacks.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          aria-pressed={item.id === pack?.id}
                          className={`flex min-h-16 w-full items-center gap-3 rounded-2xl border p-3 text-left focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#007570] ${item.id === pack?.id ? "border-[#007570] bg-white shadow-[0_3px_0_#dbe9df]" : "border-transparent hover:border-[#8bc9c3] hover:bg-white/60"}`}
                          onClick={() => setSelectedId(item.id)}
                        >
                          <span
                            className="max-w-12 shrink-0 overflow-hidden text-2xl"
                            aria-hidden="true"
                          >
                            <Emoji value={item.icon.trim() || "🎨"} />
                          </span>
                          <span className="min-w-0">
                            <span className="block font-bold [overflow-wrap:anywhere]">
                              {item.name.trim() || "Untitled pack"}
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
                  onChange={library.updatePack}
                  onDelete={() => {
                    library.deletePack(pack.id);
                    setSelectedId(null);
                    setNotice("Pack deleted.");
                  }}
                />
              ) : (
                <div
                  className={`${panelClass} px-5 py-12 text-center sm:px-10`}
                >
                  <span
                    className="mx-auto grid size-24 place-items-center rounded-3xl border border-[#e8c85c] bg-[#fff3c4] text-5xl shadow-[0_5px_0_#f4e4a9]"
                    aria-hidden="true"
                  >
                    <Emoji value="🎨" />
                  </span>
                  <h2 className="mt-5 text-2xl font-black">
                    Make a game that’s yours
                  </h2>
                  <p className="mx-auto mt-3 max-w-lg leading-7 text-[#445d70]">
                    Choose a theme your group knows. Add emoji clues and
                    answers, then test them with the live preview. You can save
                    unfinished packs and come back later.
                  </p>
                  <button
                    type="button"
                    className={`${primaryButtonClass} mt-6`}
                    onClick={createPack}
                  >
                    <Icon name="plus" size={18} />
                    Create your first pack
                  </button>
                  <p className="mt-5 text-sm text-[#445d70]">
                    Have a pack file? Use Import pack to add it to your library.
                  </p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
