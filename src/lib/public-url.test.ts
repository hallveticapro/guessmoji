import { afterEach, describe, expect, it, vi } from "vitest";
import { getPublicAppUrl, getPublicAppUrlString } from "@/lib/public-url";

describe("public URL helper", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("uses the public deployment URL when configured", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://games.example.org");
    expect(getPublicAppUrlString()).toBe("https://games.example.org/");
  });

  it("falls back to local URL when missing", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", undefined);
    expect(getPublicAppUrl(undefined).toString()).toBe("http://localhost:3000/");
  });

  it("falls back to local URL when blank", () => {
    expect(getPublicAppUrl("   ").toString()).toBe("http://localhost:3000/");
  });

  it("falls back to local URL when missing an HTTP scheme", () => {
    expect(getPublicAppUrl("guessmoji.example.com").toString()).toBe(
      "http://localhost:3000/",
    );
  });

  it("falls back to local URL for non-http protocols", () => {
    expect(getPublicAppUrl("ftp://guessmoji.example.com").toString()).toBe(
      "http://localhost:3000/",
    );
  });

  it("accepts absolute HTTPS URLs", () => {
    expect(getPublicAppUrlString(" https://guessmoji.example.com ")).toBe(
      "https://guessmoji.example.com/",
    );
  });
});
