import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

const storageKey = "guessmoji:customPacks";
const name = (page: Page) => page.getByPlaceholder("Name your theme");
const saved = (page: Page) => page.getByText("Saved in this browser");
const button = (page: Page, label: string) =>
  page.getByRole("button", { name: label, exact: true });

async function createPack(page: Page) {
  await page.goto("/studio");
  await button(page, "New pack").click();
  await expect(name(page)).toBeFocused();
  await name(page).fill("Sky watch");
  await expect(saved(page)).toBeVisible();
}

async function exportPack(page: Page) {
  const downloaded = page.waitForEvent("download");
  await button(page, "Export backup").click();
  const result = await downloaded;
  return JSON.parse(await readFile(await result.path(), "utf8"));
}

test("a saved pack survives refresh, export, import, play and exit", async ({
  page,
}) => {
  await createPack(page);
  await page.evaluate(() =>
    localStorage.setItem("guessmoji:lastCategorySlug", "animals"),
  );
  await button(page, "Add card").click();
  const answer = page.getByPlaceholder("What should players guess?");
  await expect(answer).toBeFocused();
  await answer.fill("Space station");
  await page.getByPlaceholder("Paste or choose emoji").fill("🛰️🌍");
  await page.getByText("Choose emoji", { exact: true }).click();
  await button(page, "Add rocket emoji").click();
  await page.getByRole("combobox").selectOption("hard");
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    const clearance = await page.getByRole("combobox").evaluate(async (el) => {
      await document.fonts.ready;
      const select = el as HTMLSelectElement;
      const box = select.getBoundingClientRect();
      const arrow = select
        .parentElement!.querySelector("svg")!
        .getBoundingClientRect();
      const text = document.createElement("canvas").getContext("2d")!;
      const style = getComputedStyle(select);
      text.font = [style.fontWeight, style.fontSize, style.fontFamily].join(
        " ",
      );
      const widest = Math.max(
        ...Array.from(
          select.options,
          (option) => text.measureText(option.text).width,
        ),
      );
      return {
        edge: box.right - arrow.right,
        gap:
          arrow.left -
          box.left -
          parseFloat(style.borderLeftWidth) -
          parseFloat(style.paddingLeft) -
          widest,
      };
    });
    expect(clearance.edge).toBeGreaterThanOrEqual(12);
    expect(clearance.gap).toBeGreaterThanOrEqual(12);
  }
  await expect(saved(page)).toBeVisible();
  await page.reload();
  await expect(name(page)).toHaveValue("Sky watch");
  await expect(answer).toHaveValue("Space station");
  const backup = await exportPack(page);
  expect(backup.pack.cards[0].emojis).toContain("🚀");
  await page.locator("input[type=file]").setInputFiles({
    name: "sky.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(backup)),
  });
  await expect(page.getByText(/imported as a new copy/)).toBeVisible();
  await expect(saved(page)).toBeVisible();
  const copies = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!).packs,
    storageKey,
  );
  expect(copies).toHaveLength(2);
  expect(copies[1].id).not.toBe(copies[0].id);
  expect(copies[1].cards[0].id).not.toBe(copies[0].cards[0].id);
  await page.getByRole("link", { name: "Play pack" }).click();
  await expect(button(page, "Reveal")).toBeVisible();
  await expect(page.getByText("Space station")).toHaveCount(0);
  await button(page, "Reveal").click();
  await expect(
    page.getByRole("heading", { name: "Space station" }),
  ).toBeVisible();
  await button(page, "Finish").click();
  await page.getByRole("link", { name: "Back to My Packs" }).click();
  await expect(name(page)).toHaveValue("Sky watch");
  await expect(page).toHaveURL(new RegExp("pack=" + copies[1].id));
  expect(
    await page.evaluate(() =>
      localStorage.getItem("guessmoji:lastCategorySlug"),
    ),
  ).toBe("animals");
});

test("eight emoji stay in view while typing, as well as in the saved preview", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await createPack(page);
  await button(page, "Add card").click();
  const field = page.getByPlaceholder("Paste or choose emoji");
  for (const clue of ["👩🏽‍🚀 🇨🇦 🦄 ⭐️ 3️⃣ 🍀 🚀 🎒", "👨‍👩‍👧‍👦 🐥 👨🏼‍🦱 ✌️ 🦩 🐸 🤗 🐠"]) {
    await field.fill(clue);
    const overflow = await field.evaluate(async (el) => {
      await document.fonts.ready;
      return el.scrollWidth - el.clientWidth;
    });
    expect(overflow).toBeLessThanOrEqual(1);
    await field.blur();
    const preview = page.locator(".emoji-entry:not(.emoji-icon) > span");
    await expect(preview).toBeVisible();
    expect(
      await preview.evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThanOrEqual(1);
    await expect(field).toHaveValue(clue);
  }
});

test("simultaneous first edits leave one saved writer and both drafts intact", async ({
  page,
  context,
}) => {
  await createPack(page);
  await page.goto("/");
  const editors = await Promise.all([context.newPage(), context.newPage()]);
  const titles = ["Orion", "Vega"];
  await Promise.all(
    editors.map(async (editor) => {
      await editor.goto("/studio");
      await expect(name(editor)).toHaveValue("Sky watch");
    }),
  );
  await Promise.all(editors.map((editor, i) => name(editor).fill(titles[i])));
  const states = () =>
    Promise.all(
      editors.map(async (editor) => {
        if (await editor.getByRole("main").getByRole("alert").isVisible())
          return "draft";
        return (await saved(editor).isVisible()) ? "saved" : "pending";
      }),
    );
  await expect
    .poll(async () => (await states()).sort())
    .toEqual(["draft", "saved"]);
  const writer = (await states()).indexOf("saved");
  await expect
    .poll(() =>
      page.evaluate(
        (key) => JSON.parse(localStorage.getItem(key)!).packs[0].name,
        storageKey,
      ),
    )
    .toBe(titles[writer]);
  for (const [i, editor] of editors.entries())
    await expect(name(editor)).toHaveValue(titles[i]);
});

test("a competing editor can export a draft while the first editor saves", async ({
  page,
  context,
}) => {
  await createPack(page);
  const other = await context.newPage();
  await other.goto(page.url());
  await expect(name(other)).toHaveValue("Sky watch");
  await name(other).fill("Vega");
  const alert = other.getByRole("main").getByRole("alert");
  await expect(alert).toContainText("Another tab is editing your library");
  await name(page).fill("Orion");
  await expect(saved(page)).toBeVisible();
  await expect(alert).toContainText("Another tab changed your library");
  await expect(name(other)).toHaveValue("Vega");
  await page.close();
  await name(other).fill("Vega draft");
  expect((await exportPack(other)).pack.name).toBe("Vega draft");
  const reader = await context.newPage();
  await reader.goto("/studio");
  await expect(name(reader)).toHaveValue("Orion");
});

test("a second editor can keep their draft as a separate pack after a handoff", async ({
  page,
  context,
}) => {
  await createPack(page);
  const other = await context.newPage();
  await other.goto(page.url());
  await expect(name(other)).toHaveValue("Sky watch");
  await name(other).fill("Next sky");
  await expect(other.getByRole("main").getByRole("alert")).toContainText(
    "Another tab is editing your library",
  );
  await expect(button(other, "Retry saving")).toHaveCount(0);
  await page.getByRole("link", { name: "Categories", exact: true }).click();
  await expect(page.getByRole("searchbox")).toBeVisible();

  await name(other).fill("Next sky draft");
  const backup = await exportPack(other);
  expect(backup.pack.name).toBe("Next sky draft");
  await expect(button(other, "Retry saving")).toHaveCount(0);
  other.once("dialog", (dialog) => dialog.accept());
  await button(other, "Reload saved library").click();
  await expect(name(other)).toHaveValue("Sky watch");
  await other.locator("input[type=file]").setInputFiles({
    name: "draft.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(backup)),
  });
  await expect(other.getByText(/imported as a new copy/)).toBeVisible();
  await expect(saved(other)).toBeVisible();
  await other.reload();
  await expect(name(other)).toHaveValue("Next sky draft");
  const copies = await other.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!).packs,
    storageKey,
  );
  expect(copies.map((p: { name: string }) => p.name)).toEqual([
    "Sky watch",
    "Next sky draft",
  ]);
  expect(copies[1].id).not.toBe(copies[0].id);
});

test("a damaged library stays byte-for-byte intact while a draft is recovered", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(
    (key) => localStorage.setItem(key, "{corrupted"),
    storageKey,
  );
  await page.goto("/studio");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Browser saving is unavailable",
  );
  await button(page, "New pack").click();
  await name(page).fill("Rescued draft");
  await button(page, "Add card").click();
  await page.getByPlaceholder("What should players guess?").fill("Forest");
  await page.getByPlaceholder("Paste or choose emoji").fill("🌲🌲");
  await page.getByRole("link", { name: "Review unsaved changes" }).click();
  await expect(page.locator("#save-recovery")).toBeInViewport();
  await expect(page.locator("a[href^='/studio/play']")).toHaveCount(0);
  await expect(button(page, "Play pack")).toBeDisabled();
  expect((await exportPack(page)).pack.name).toBe("Rescued draft");
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe("{corrupted");
});

test("one backup restores all drafts in a new browser without changing existing packs", async ({
  page,
  browser,
}) => {
  await createPack(page);
  await button(page, "Add card").click();
  await page
    .getByPlaceholder("What should players guess?")
    .fill("Northern lights");
  await button(page, "New pack").click();
  await name(page).fill("Desert wildlife");
  await expect(saved(page)).toBeVisible();
  const downloads: string[] = [];
  page.on("download", (item) => downloads.push(item.suggestedFilename()));
  const done = page.waitForEvent("download");
  await button(page, "Back up all packs").click();
  const file = await done;
  expect(file.suggestedFilename()).toBe("guessmoji-library.json");
  const bytes = await readFile(await file.path());
  const original = JSON.parse(bytes.toString()).packs;
  expect(original.map((item: { name: string }) => item.name)).toEqual([
    "Sky watch",
    "Desert wildlife",
  ]);
  const destination = await browser.newPage({
    baseURL: new URL(page.url()).origin,
  });
  try {
    await createPack(destination);
    await name(destination).fill("My existing library");
    await expect(saved(destination)).toBeVisible();
    await destination.locator("input[type=file]").setInputFiles({
      name: file.suggestedFilename(),
      mimeType: "application/json",
      buffer: bytes,
    });
    await expect(
      destination.getByText(/2 packs imported as new copies/),
    ).toBeVisible();
    await expect(saved(destination)).toBeVisible();
    await destination.reload();
    await expect(name(destination)).toHaveValue("Sky watch");
    await expect(
      destination.getByPlaceholder("What should players guess?"),
    ).toHaveValue("Northern lights");
    await expect(button(destination, "Play pack")).toBeDisabled();
    const restored = await destination.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!).packs,
      storageKey,
    );
    expect(restored.map((p: { name: string }) => p.name)).toEqual([
      "My existing library",
      "Sky watch",
      "Desert wildlife",
    ]);
    expect(restored[1].id).not.toEqual(original[0].id);
    expect(restored[1].cards[0].id).not.toEqual(original[0].cards[0].id);
    expect(downloads).toEqual(["guessmoji-library.json"]);
  } finally {
    await destination.close();
  }
});

test("a delayed file read cannot edit the library after leaving Studio", async ({
  page,
}) => {
  await createPack(page);
  const backup = await exportPack(page);
  await page.evaluate(() => {
    const original = File.prototype.text;
    File.prototype.text = async function () {
      const contents = await original.call(this);
      await new Promise((resolve) =>
        window.addEventListener("resume-test-import", resolve, { once: true }),
      );
      return contents;
    };
  });
  await page.locator("input[type=file]").setInputFiles({
    name: "draft.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(backup)),
  });
  await expect(button(page, "Importing…")).toBeDisabled();
  await page.getByRole("link", { name: "Categories", exact: true }).click();
  await expect(page.getByRole("searchbox")).toBeVisible();
  await page.evaluate(() =>
    window.dispatchEvent(new Event("resume-test-import")),
  );
  await page.getByRole("link", { name: "My Packs", exact: true }).click();
  await expect(name(page)).toHaveValue("Sky watch");
  await expect(page.getByText("1 / 30", { exact: true })).toBeVisible();
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!).packs.length,
      storageKey,
    ),
  ).toBe(1);
});

test("an incoming save between selection and typing preserves both names", async ({
  page,
  context,
}) => {
  await createPack(page);
  const other = await context.newPage();
  await other.goto(page.url());
  await expect(name(other)).toHaveValue("Sky watch");
  await name(other).focus();
  await name(other).selectText();
  await expect(name(other)).toBeFocused();
  await other.evaluate(() => {
    window.addEventListener(
      "storage",
      () => {
        document.body.dataset.received = "yes";
      },
      { once: true },
    );
  });
  await name(page).fill("Orion");
  await expect(saved(page)).toBeVisible();
  await expect(other.locator("body")).toHaveAttribute("data-received", "yes");
  await expect(name(other)).toHaveValue("Sky watch");
  await other.keyboard.insertText("Vega");
  await expect(name(other)).toHaveValue("Vega");
  await expect(other.getByRole("main").getByRole("alert")).toContainText(
    "Another tab changed your library",
  );
  expect((await exportPack(other)).pack.name).toBe("Vega");
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!).packs[0].name,
      storageKey,
    ),
  ).toBe("Orion");
});

test("a full clue can replace a selection and remove a whole joined emoji", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createPack(page);
  await button(page, "Add card").click();
  const clue = page.getByPlaceholder("Paste or choose emoji");
  const tail = "👩🏽‍🚀";
  await clue.fill("🌙🌜🌛🌝🌚💫🌌 " + tail);
  await page.getByText("Choose emoji", { exact: true }).click();
  const rocket = button(page, "Add rocket emoji");
  await expect(rocket).toBeDisabled();
  await clue.focus();
  await clue.press("Home");
  await clue.press("Shift+ArrowRight");
  await expect(rocket).toBeEnabled();
  await rocket.click();
  await expect(clue).toHaveValue("🚀🌜🌛🌝🌚💫🌌 " + tail);
  await expect(rocket).toBeDisabled();
  await button(page, "Remove last").click();
  await expect(clue).toHaveValue("🚀🌜🌛🌝🌚💫🌌");
  await button(page, "Add star emoji").click();
  await expect(clue).toHaveValue("🚀🌜🌛🌝🌚💫🌌⭐");
  await expect(saved(page)).toBeVisible();
  await page.reload();
  await expect(clue).toHaveValue("🚀🌜🌛🌝🌚💫🌌⭐");
});

test("filtered cards and packs keep their search visible when deletions leave five items", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  await page.evaluate((key) => {
    const packs = Array.from({ length: 6 }, (_, i) => ({
      id: String(i),
      name: (i < 2 ? "Garden" : "Forest") + i,
      icon: "🌱",
      description: "",
      createdAt: 1,
      updatedAt: 1,
      cards: Array.from({ length: 6 }, (_, n) => ({
        id: String(n),
        answer: (n < 2 ? "Seed" : "Flower") + n,
        emojis: "🌱🌱",
        hint: "",
        explanation: "",
        difficulty: "easy",
      })),
    }));
    localStorage.setItem(key, JSON.stringify({ version: 1, packs }));
  }, storageKey);
  await page.goto("/studio");
  const packs = page.getByRole("searchbox", { name: "Find a pack" });
  const cards = page.getByRole("searchbox", { name: "Find a card" });
  page.on("dialog", (d) => d.accept());
  await packs.fill("Garden");
  await page.getByRole("button", { name: /Garden1/ }).click();
  await expect(
    page.getByRole("heading", { name: "Pack details" }),
  ).toBeFocused();
  await expect(name(page)).toBeInViewport({ ratio: 1 });
  await cards.fill("Seed");
  await button(page, "Delete card").click();
  await expect(cards).toHaveValue("Seed");
  await cards.fill("");
  await expect(page.locator('[aria-label="Choose a card"] button')).toHaveCount(
    5,
  );
  await button(page, "Delete pack").click();
  await expect(packs).toHaveValue("Garden");
  await packs.fill("");
  await expect(page.locator("aside li button")).toHaveCount(5);
});

test("the end of the editor can add another card, review unfinished work and play a saved pack", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await createPack(page);
  const answer = page.getByPlaceholder("What should players guess?");
  const emojis = page.getByPlaceholder("Paste or choose emoji");
  await button(page, "Add card").click();
  await answer.fill("Sun");
  await emojis.fill("☀️");
  const another = button(page, "Add another card");
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(another).toBeInViewport({ ratio: 1 });
  await another.click();
  await expect(answer).toBeFocused();
  await expect(answer).toHaveValue("");
  await page.getByRole("link", { name: "Review pack" }).click();
  await expect(page.locator("#play-requirements")).toBeInViewport();
  await answer.fill("Moon");
  await emojis.fill("🌙");
  await expect(saved(page)).toBeVisible();
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  const play = page.getByRole("link", { name: "Play 2 cards" });
  await expect(play).toBeInViewport({ ratio: 1 });
  await play.click();
  await expect(page.getByText("1 / 2", { exact: false })).toBeVisible();
  await expect(button(page, "Reveal")).toBeVisible();
});
