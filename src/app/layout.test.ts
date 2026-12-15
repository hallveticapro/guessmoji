import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { metadata, viewport } from "./layout";

function asset(path: string) {
  return readFileSync(join(process.cwd(), "public", path));
}

function dimensions(path: string) {
  const png = asset(path);
  expect(png.toString("ascii", 1, 4)).toBe("PNG");
  return [png.readUInt32BE(16), png.readUInt32BE(20)];
}

describe("Guessmoji public identity", () => {
  it("advertises the existing favicon and Apple icons at the right sizes", () => {
    expect(metadata.icons).toMatchObject({
      icon: [
        { url: "/favicon.ico" },
        { url: "/favicon-96x96.png", sizes: "96x96" },
        { url: "/favicon.svg", type: "image/svg+xml", sizes: "any" },
      ],
      shortcut: "/favicon.ico",
      apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
    });
    expect(asset("/favicon.ico").readUInt16LE(2)).toBe(1);
    expect(dimensions("/favicon-96x96.png")).toEqual([96, 96]);
    expect(dimensions("/apple-touch-icon.png")).toEqual([180, 180]);
    const mark = asset("/favicon.svg").toString();
    expect(mark).toContain("<svg");
    expect(mark).not.toMatch(/data:image|<script|<image/i);
  });

  it("keeps installable icon metadata in sync with the actual files", () => {
    expect(metadata.manifest).toBe("/site.webmanifest");
    const manifest = JSON.parse(
      asset(String(metadata.manifest)).toString("utf8"),
    );
    expect(manifest).toMatchObject({
      name: "Guessmoji",
      scope: "/",
      start_url: "/",
      display: "standalone",
      theme_color: viewport.themeColor,
      background_color: viewport.themeColor,
    });
    expect(manifest.icons.map((icon: { sizes: string }) => icon.sizes)).toEqual(
      ["192x192", "512x512"],
    );
    for (const icon of manifest.icons) {
      expect(dimensions(icon.src).join("x")).toBe(icon.sizes);
    }
  });

  it("uses the same public, correctly sized image for both social cards", () => {
    const url = "/assets/guessmoji-embed.png";
    const [width, height] = dimensions(url);
    expect(metadata.openGraph).toMatchObject({
      title: "Guessmoji",
      url: metadata.metadataBase?.toString(),
      images: [{ url, width, height }],
    });
    expect(metadata.twitter).toMatchObject({
      card: "summary_large_image",
      images: [url],
    });
  });
});
