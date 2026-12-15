import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function audit(page: Page, screen: string) {
  await test.step(screen, async () => {
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect
      .soft(
        violations.map(({ id, nodes }) => ({
          id,
          elements: nodes.map(({ target, failureSummary }) => ({
            target,
            failureSummary,
          })),
        })),
        screen,
      )
      .toEqual([]);
  });
}

test.use({ reducedMotion: "reduce" });

test("home, help and category navigation pass automated accessibility checks", async ({
  page,
}) => {
  await page.goto("/");
  await audit(page, "Home");
  const about = page.getByRole("button", { name: "About Guessmoji" });
  await about.click();
  await expect(
    page.getByRole("button", { name: "Close about dialog" }),
  ).toBeFocused();
  await audit(page, "About");
  await page.keyboard.press("Escape");
  await expect(about).toBeFocused();
  await page.goto("/categories");
  await audit(page, "Categories");
  await page.getByRole("searchbox").fill("Unfindable");
  await expect(
    page.getByRole("button", { name: "Show all categories" }),
  ).toBeVisible();
  await audit(page, "No matches");
});

test("the board stays accessible through settings, timer, hint, answer and finish", async ({
  page,
}) => {
  await page.goto("/play/animals");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await expect(page.locator("[data-face=clue]")).toBeVisible();
  await audit(page, "Clue");
  await click("Open game settings");
  await page.getByText("Keyboard shortcuts", { exact: true }).click();
  await audit(page, "Settings");
  await page.getByRole("spinbutton").fill("60");
  await click("Apply");
  await click("Hint");
  await audit(page, "Hint and countdown");
  await click("Reveal");
  await audit(page, "Answer");
  for (let card = 1; card <= 10; card++) {
    if (card > 1) await click("Reveal");
    await click(card === 10 ? "Finish" : "Next");
  }
  await audit(page, "Finished round");
});

test("a phone host can build a pack and recover from bad data accessibly", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/studio");
  const newPack = page.getByRole("button", { name: "New pack", exact: true });
  await expect(newPack).toBeVisible();
  await audit(page, "Empty library");
  await newPack.click();
  await page.getByRole("button", { name: "Add card", exact: true }).click();
  await audit(page, "Incomplete pack");
  await page.getByPlaceholder("Name your theme").fill("A field guide");
  await page.getByPlaceholder("What should players guess?").fill("Flower");
  await page.getByPlaceholder("Paste or choose emoji").fill("🌼🐝");
  await page.getByText("Choose emoji", { exact: true }).click();
  await audit(page, "Card editor");
  await page.getByRole("button", { name: "Reveal", exact: true }).click();
  await audit(page, "Preview");
  await page.goto("/studio/play?id=unknown");
  await expect(
    page.getByRole("heading", { name: /find your pack/ }),
  ).toBeVisible();
  await audit(page, "Missing pack");
  await page.evaluate(() =>
    localStorage.setItem("guessmoji:customPacks", "corrupt"),
  );
  await page.goto("/studio");
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  await audit(page, "Storage error");
  const response = await page.goto("/missing");
  expect(response?.status()).toBe(404);
  await audit(page, "Page not found");
  await page.setViewportSize({ width: 320, height: 568 });
  const missing = await page.goto("/play/no-such-category");
  expect(missing?.status()).toBe(404);
  const choose = page.getByRole("link", { name: "Choose a category" });
  await expect(choose).toBeInViewport({ ratio: 1 });
  await choose.click();
  await expect(page.getByRole("searchbox")).toBeVisible();
});

test("switches keep a visible thumb in both positions, including forced colors", async ({
  page,
  browserName,
}) => {
  if (browserName === "chromium") {
    await page.emulateMedia({ forcedColors: "active" });
    expect(
      await page.evaluate(() => matchMedia("(forced-colors: active)").matches),
    ).toBe(true);
  }
  await page.goto("/play/animals");
  await page.getByRole("button", { name: "Open game settings" }).click();
  await page.getByText("Keyboard shortcuts", { exact: true }).click();

  for (const name of [
    "Sound effects",
    "Background music",
    "Letter shortcuts",
  ]) {
    const toggle = page.getByRole("switch", { name });
    const indicator = toggle.locator("span[aria-hidden]");
    const thumb = async () => {
      await expect(indicator).toBeVisible();
      return indicator.evaluate((track) => {
        const knob = getComputedStyle(track, "::before");
        return {
          track: getComputedStyle(track).backgroundColor,
          thumb: knob.backgroundColor,
          position: knob.transform,
        };
      });
    };
    const before = await thumb();
    expect(before.thumb).not.toBe(before.track);
    await toggle.click();
    const after = await thumb();
    expect(after.thumb).not.toBe(after.track);
    expect(after.position).not.toBe(before.position);
  }
});
