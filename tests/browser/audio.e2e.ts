import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import ts from "typescript";
import type { SoundCue } from "../../src/components/game/audio/score";

test("audio fades cleanly when another action interrupts a note", async ({
  page,
}) => {
  const code = await readFile("src/components/game/audio/score.ts", "utf8");
  const compiled = ts.transpileModule(code, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2020,
      module: ts.ModuleKind.ESNext,
    },
  });
  await page.goto("/");
  const result = await page.evaluate(async (source) => {
    const url = URL.createObjectURL(
      new Blob([source], { type: "text/javascript" }),
    );
    const score: typeof import("../../src/components/game/audio/score") =
      await import(url);
    URL.revokeObjectURL(url);
    const rate = 24000;
    const interruptions: [SoundCue | "music", number][] = [
      ["complete", 0.129],
      ["complete", 0.766],
      ["complete", 0.877],
      ["reveal", 0.084],
      ["reveal", 0.148],
      ["shuffle", 0.048],
      ["music", 0.31],
    ];
    const reports = [];
    for (const [cue, at] of interruptions) {
      const context = new OfflineAudioContext(1, rate * 2, rate);
      const track =
        cue === "music"
          ? score.scheduleMusicPhrase(context, context.destination)
          : score.scheduleCue(context, context.destination, cue);
      track.stop(at);
      const stop = Math.round(at * rate);
      const data = (await context.startRendering()).getChannelData(0);
      let peak = 0;
      let tail = 0;
      let maxStep = 0;
      for (let i = 0; i < data.length; i++) {
        peak = Math.max(peak, Math.abs(data[i]));
        if (i >= stop)
          maxStep = Math.max(maxStep, Math.abs(data[i] - data[i - 1]));
        if (i > stop + rate * 0.025) tail = Math.max(tail, Math.abs(data[i]));
      }
      reports.push({ cue, at, peak, tail, maxStep });
    }
    return reports;
  }, compiled.outputText);
  for (const report of result) {
    const label = JSON.stringify(report);
    expect(report.peak, label).toBeGreaterThan(0.004);
    expect(report.peak, label).toBeLessThan(0.16);
    expect(report.maxStep, label).toBeLessThan(0.05);
    expect(report.tail, label).toBeLessThan(0.0001);
  }
});
