import { exportLibraryBackup, exportPack } from "@/lib/custom-packs";
import type { CustomPack } from "@/types/custom-pack";

function downloadJson(json: string, name: string) {
  const url = URL.createObjectURL(
    new Blob([json], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = name + ".json";
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export function downloadPack(pack: CustomPack) {
  const name = pack.name
    .trim()
    .replace(/[^a-z0-9_-]/gi, "-")
    .slice(0, 80);
  downloadJson(exportPack(pack), name || "guessmoji-pack");
}

export function downloadLibrary(packs: CustomPack[]) {
  downloadJson(exportLibraryBackup(packs), "guessmoji-library");
}
