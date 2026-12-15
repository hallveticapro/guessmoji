import { expect, test, type Page } from "@playwright/test";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

async function checkViewport(page: Page) {
  const { width, content } = await page.evaluate(() => ({
    width: innerWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(content).toBe(width);
}

test("topic filters stay inside the phone while the results update", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/categories");
  const search = page.getByRole("searchbox", { name: "Search categories" });
  const decks = page.locator("#category-results a");
  await expect(decks).toHaveCount(60);
  await checkViewport(page);
  await button(page, "Everyday & celebrations").click();
  await expect(button(page, "Everyday & celebrations")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await checkViewport(page);
  await search.fill("Impossible topic");
  await button(page, "Show all categories").click();
  await expect(search).toBeFocused();
  await expect(decks).toHaveCount(60);
  await search.fill("animals");
  await page.locator('a[href="/play/animals"]').click();
  await expect(button(page, "Reveal")).toBeVisible();
  await checkViewport(page);
});

test("keyboard hosting leaves settings, ordinary controls and browser shortcuts alone", async ({
  page,
}) => {
  await page.goto("/play/animals");
  const play = page.locator("[data-face]");
  const opener = button(page, "Open game settings");
  await expect(play).toHaveAttribute("data-face", "clue");
  await expect(page.getByRole("heading", { level: 2 })).toHaveCount(0);
  await page.keyboard.press("h");
  await expect(play).toHaveAttribute("data-face", "hint");
  await page.keyboard.press("Space");
  await expect(play).toHaveAttribute("data-face", "answer");
  await page.keyboard.press("Escape");
  await expect(play).toHaveAttribute("data-face", "clue");
  await opener.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(button(page, "Close settings")).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(dialog.locator(":focus")).toHaveCount(1);
  await page.keyboard.press("Tab");
  await expect(button(page, "Close settings")).toBeFocused();
  await dialog.getByRole("spinbutton").fill("12");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");
  await expect(opener).toBeFocused();
  await expect(dialog).toHaveCount(0);
  await page.keyboard.press("Control+ArrowRight");
  await expect(page.getByText("1 / 10", { exact: false })).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByText("2 / 10", { exact: false })).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Space");
  await expect(dialog).toBeVisible();
  await expect(play).toHaveAttribute("data-face", "clue");
});

async function checkResponsiveArt(page: Page, prefix: string) {
  const result = await page
    .locator("main picture img")
    .evaluate(async (img: HTMLImageElement, prefix) => {
      await img.decode();
      const assets = (
        performance.getEntriesByType("resource") as PerformanceResourceTiming[]
      ).filter((asset) => new URL(asset.name).pathname.startsWith(prefix));
      return {
        selected: img.currentSrc,
        files: [...new Set(assets.map((asset) => asset.name))],
        transfers: assets.filter((asset) => asset.transferSize > 0).length,
      };
    }, prefix);
  expect(result.files).toEqual([result.selected]);
  expect(result.transfers).toBeLessThanOrEqual(1);
}

test("host controls stay reachable through a complete landscape round and replay", async ({
  page,
}) => {
  await page.setViewportSize({ width: 667, height: 375 });
  await page.goto("/play/random-mix");
  const answers = new Set();
  for (let card = 1; card <= 10; card++) {
    const field = page.locator("[data-face]");
    await expect(field).toHaveAttribute("data-face", "clue");
    await expect(field.locator("h2, dl")).toHaveCount(0);
    await expect(button(page, "Reveal")).toBeInViewport({ ratio: 1 });
    await button(page, "Reveal").click();
    await expect(field.locator("dl")).toBeAttached();
    answers.add(await field.locator("h2").textContent());
    const next = button(page, card === 10 ? "Finish" : "Next");
    await expect(next).toBeInViewport({ ratio: 1 });
    await next.click();
  }
  expect(answers.size).toBe(10);
  await expect(
    page.getByRole("heading", { name: /You finished/ }),
  ).toBeFocused();
  await expect(
    page.getByRole("link", { name: "Return to Categories" }),
  ).toBeInViewport({ ratio: 1 });
  await checkResponsiveArt(page, "/assets/guessmoji-celebration");
  await button(page, "Play Again").click();
  await expect(page.getByText("1 / 10", { exact: false })).toBeVisible();
  await expect(button(page, "Reveal")).toBeVisible();
  await checkViewport(page);
});

test("countdown pauses, stops on reveal and resets on the next clue", async ({
  page,
}) => {
  await page.goto("/play/animals");
  await button(page, "Open game settings").click();
  await page.getByRole("spinbutton").fill("30");
  await button(page, "Apply").click();
  await page.getByRole("button", { name: /^Pause timer, \d+s$/ }).click();
  await expect(
    page.getByRole("button", { name: /^Resume timer, \d+s$/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: /^Resume timer, \d+s$/ }).click();
  await button(page, "Reveal").click();
  await expect(
    page.getByRole("button", { name: /^Timer stopped, \d+s$/ }),
  ).toBeDisabled();
  await button(page, "Next").click();
  await expect(
    page.getByRole("button", { name: /^Pause timer, \d+s$/ }),
  ).toBeEnabled();
  await page.reload();
  await expect(
    page.getByRole("button", { name: /^Pause timer, \d+s$/ }),
  ).toBeVisible();
  await button(page, "Open game settings").click();
  await button(page, "Off").click();
  await expect(page.getByRole("timer")).toHaveCount(0);
});

test("mute remembers the chosen level and channels through a reload", async ({
  page,
}) => {
  await page.goto("/play/animals");
  await button(page, "Turn sound on").click();
  const settings = button(page, "Open game settings");
  const music = page.getByRole("switch", { name: "Background music" });
  const effects = page.getByRole("switch", { name: "Sound effects" });
  const volume = page.getByRole("slider", { name: "Volume" });
  await settings.click();
  await expect(effects).toHaveAttribute("aria-checked", "true");
  await expect(music).toHaveAttribute("aria-checked", "false");
  await music.click();
  await effects.click();
  await volume.fill("32");
  await expect(volume).toHaveAttribute("aria-valuetext", "32%");
  await volume.press("Home");
  await expect(volume).toHaveValue("0");
  await button(page, "Close settings").click();
  await button(page, "Turn sound on").click();
  await settings.click();
  await expect(volume).toHaveValue("32");
  await expect(effects).toHaveAttribute("aria-checked", "false");
  await expect(music).toHaveAttribute("aria-checked", "true");
  await button(page, "Close settings").click();
  await button(page, "Mute sound").click();
  await page.reload();
  await button(page, "Turn sound on").click();
  await settings.click();
  await expect(volume).toHaveValue("32");
  await expect(music).toHaveAttribute("aria-checked", "true");
  await expect(effects).toHaveAttribute("aria-checked", "false");
});

test("reduced motion reveals the answer at its final size on the first frame", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/play/books");
  await button(page, "Hint").click();
  const result = await button(page, "Reveal").evaluate(
    (button: HTMLButtonElement) => {
      const card = document.querySelector<HTMLElement>("[data-face]")!;
      return new Promise((resolve) => {
        const observer = new MutationObserver(() => {
          observer.disconnect();
          resolve({
            face: card.dataset.face,
            animations: card.getAnimations({ subtree: true }).length,
            overflow: Math.max(0, card.scrollHeight - card.clientHeight),
          });
        });
        observer.observe(card, { attributeFilter: ["data-face"] });
        button.click();
      });
    },
  );
  expect(result).toEqual({ face: "answer", animations: 0, overflow: 0 });
});

test("a scrolled custom hint reveals the start of the answer and supports the keyboard", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(() => {
    const card = {
      answer: "W".repeat(120),
      emojis: "👨🏽‍🚀🪐💫🚀",
      hint: "W".repeat(300),
      explanation: "W".repeat(1000),
      difficulty: "medium",
      id: "clue",
    };
    const pack = {
      id: "long",
      name: "A very long answer",
      icon: "🚀",
      description: "",
      createdAt: 1,
      updatedAt: 1,
      cards: [card],
    };
    localStorage.setItem(
      "guessmoji:customPacks",
      JSON.stringify({ version: 1, packs: [pack] }),
    );
  });
  await page.goto("/studio/play?id=long");
  await button(page, "Hint").click();
  const scrollable = page.locator("[data-face]");
  await scrollable.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  expect(await scrollable.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  await button(page, "Reveal").click();
  await expect(scrollable).toHaveAttribute("data-face", "answer");
  const info = await scrollable.evaluate((el) => {
    const heading = el.querySelector("h2")!;
    const r = heading.getBoundingClientRect();
    const card = el.getBoundingClientRect();
    return {
      scrollTop: el.scrollTop,
      answerStartsInside: r.top >= card.top && r.top < card.bottom,
      horizontal: el.scrollWidth - el.clientWidth,
    };
  });
  expect(info).toEqual({
    scrollTop: 0,
    answerStartsInside: true,
    horizontal: 0,
  });
  const region = page.getByRole("region", { name: "Card answer" });
  await region.focus();
  await expect(region).toBeFocused();
  await page.keyboard.press("PageDown");
  await expect
    .poll(() => region.evaluate((el) => el.scrollTop))
    .toBeGreaterThan(0);
  await page.setViewportSize({ width: 568, height: 320 });
  const clue = region.locator(".emoji-clue");
  for (const end of [false, true]) {
    await region.evaluate((el, bottom) => {
      el.scrollTop = bottom ? el.scrollHeight : 0;
    }, end);
    await expect(clue).toBeInViewport({ ratio: 0.98 });
  }
  await page.keyboard.press("Escape");
  await expect(scrollable).toHaveAttribute("data-face", "clue");
  await expect(button(page, "Reveal")).toBeVisible();
});

test("hosts return to their filtered choices without saving the search", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/categories");
  const search = page.getByRole("searchbox");
  const topic = button(page, "Nature");
  const deck = page.locator('#category-results a[href="/play/animals"]');
  await topic.click();
  await search.fill("aniMalS");
  const count = await page.locator("#category-results a").count();
  expect(count).toBeGreaterThan(0);
  for (const back of ["link", "history"]) {
    await deck.click();
    await expect(button(page, "Reveal")).toBeVisible();
    if (back === "link")
      await page.getByRole("link", { name: "Back to Categories" }).click();
    else await page.goBack();
    await expect(search).toHaveValue("aniMalS");
    await expect(topic).toHaveAttribute("aria-pressed", "true");
    await expect(topic).toBeInViewport({ ratio: 0.98 });
    await expect(page.locator("#category-results a")).toHaveCount(count);
    await expect(page.getByText("Last played")).toBeVisible();
    expect(page.url()).not.toContain("aniMalS");
    expect(
      await page.evaluate(() => JSON.stringify([sessionStorage, localStorage])),
    ).not.toContain("aniMalS");
  }
  await button(page, "Reset filters").click();
  await expect(search).toHaveValue("");
  await expect(search).toBeFocused();
  await expect(button(page, "All categories")).toBeInViewport({ ratio: 0.98 });
  await expect(page.locator("#category-results a")).toHaveCount(60);
});

test("letter commands can be disabled without losing buttons, Space or arrows", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/play/animals");
  const play = page.locator("[data-face]");
  const dialog = page.getByRole("dialog");
  const toggle = dialog.getByRole("switch", { name: "Letter shortcuts" });
  const open = async () => {
    await button(page, "Open game settings").click();
    await dialog.getByText("Keyboard shortcuts", { exact: true }).click();
  };
  await open();
  await expect(toggle).toBeChecked();
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await expect(dialog.getByText("Show or hide hint")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(button(page, "Hint")).not.toHaveAttribute(
    "aria-keyshortcuts",
    "H",
  );
  await page.reload();
  await expect(play).toHaveAttribute("data-face", "clue");
  await page.keyboard.press("ArrowRight");
  for (const key of ["h", "s", "Shift+R", "f"]) await page.keyboard.press(key);
  await expect(play).toHaveAttribute("data-face", "clue");
  await expect(page.getByText("2 / 10", { exact: false })).toBeVisible();
  await page.keyboard.press("Space");
  await expect(play).toHaveAttribute("data-face", "answer");
  await page.keyboard.press("Escape");
  await button(page, "Hint").click();
  await expect(play).toHaveAttribute("data-face", "hint");
  await open();
  await expect(toggle).not.toBeChecked();
  await toggle.click();
  await page.keyboard.press("Escape");
  await page.keyboard.press("h");
  await expect(play).toHaveAttribute("data-face", "clue");
});

test("a slow emoji response leaves a readable clue without disclosing the answer", async ({
  page,
}) => {
  let release!: () => void;
  const waiting = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/emoji/*.svg", async (route) => {
    await waiting;
    await route.continue();
  });
  try {
    await page.goto("/play/animals", { waitUntil: "domcontentloaded" });
    const clue = page.locator(".emoji-clue");
    const image = clue.locator("img").first();
    await expect(button(page, "Reveal")).toBeVisible();
    const symbols = await clue.textContent();
    expect(symbols).toBeTruthy();
    await expect(page.getByRole("heading", { level: 2 })).toHaveCount(0);
    const placeholders = clue.locator(".emoji-placeholder");
    const count = await clue.locator("img").count();
    expect(count).toBeGreaterThan(0);
    await expect(placeholders).toHaveCount(count);
    for (const symbol of await placeholders.all()) {
      await expect(symbol).toBeVisible();
      expect((await symbol.boundingBox())?.width).toBeGreaterThan(20);
    }
    release();
    await expect(image).toBeVisible();
    await expect(placeholders).toHaveCount(0);
    await expect(clue).toHaveText(symbols!);
    await button(page, "Reveal").click();
    await expect(page.getByRole("heading", { level: 2 })).toBeVisible();
  } finally {
    release();
  }
});

test("both ways to start a game fit on a short landscape screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.goto("/categories");
  await page.getByRole("link", { name: "Guessmoji home" }).click();
  await checkResponsiveArt(page, "/assets/guessmoji-mascot");
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [
    [568, 320],
    [667, 375],
    [914, 412],
  ]) {
    await page.setViewportSize({ width, height });
    await checkViewport(page);
    const main = page.getByRole("main");
    for (const name of ["Choose a category", "Random Mix"]) {
      const link = main.getByRole("link", { name, exact: true });
      await expect(link).toBeInViewport({ ratio: 1 });
      expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    }
    const art = page.locator("main picture img").first();
    await expect(art).toBeInViewport({ ratio: 0.95 });
  }
  await page.getByRole("link", { name: "Random Mix", exact: true }).click();
  await expect(button(page, "Reveal")).toBeVisible();
});

test("presentation mode stays with the board and can be exited after the last clue", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/play/animals");
  const fullscreen = () =>
    page.evaluate(() => Boolean(document.fullscreenElement));
  const enter = button(page, "Fullscreen");
  const exit = button(page, "Exit Fullscreen");
  await button(page, "Open game settings").click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Fullscreen", exact: true })
    .click();
  await expect.poll(fullscreen).toBe(true);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await button(page, "Open game settings").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await button(page, "Close settings").click();
  for (let i = 1; i <= 10; i++) {
    await expect(page.getByText(i + " / 10", { exact: false })).toBeVisible();
    await page.keyboard.press("ArrowRight");
  }
  await expect(button(page, "Play Again")).toBeVisible();
  await expect.poll(fullscreen).toBe(true);
  await expect(exit).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("f");
  await expect.poll(fullscreen).toBe(false);
  await button(page, "Play Again").click();
  await enter.click();
  await expect.poll(fullscreen).toBe(true);
  await page.getByRole("link", { name: "Back to Categories" }).click();
  await expect(page.getByRole("searchbox")).toBeVisible();
  await expect.poll(fullscreen).toBe(false);
  await page.locator('#category-results a[href="/play/animals"]').click();
  await enter.click();
  await expect.poll(fullscreen).toBe(true);
  await page.goBack();
  await expect(page.getByRole("searchbox")).toBeVisible();
  await expect.poll(fullscreen).toBe(false);
});

test("native glyphs fit each clue slot when joined emoji artwork is unavailable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const family = "👨🏼‍👩🏿‍👦🏻‍👧🏾";
  const clue = family + "🐈‍🐈".repeat(3);
  await page.evaluate((emojis) => {
    const card = {
      id: "card",
      emojis,
      answer: "Hidden",
      difficulty: "hard",
      hint: "Try again",
      explanation: "",
    };
    const pack = {
      id: "joined",
      name: "Joined emoji",
      icon: "🌟",
      description: "",
      createdAt: 1,
      updatedAt: 1,
      cards: [card],
    };
    localStorage.setItem(
      "guessmoji:customPacks",
      JSON.stringify({ version: 1, packs: [pack] }),
    );
  }, clue);
  await page.route("**/emoji/*.svg", (route) => route.abort());
  await page.goto("/studio/play?id=joined");
  await expect(button(page, "Reveal")).toBeVisible();
  const symbols = page.locator(".clue-symbols");
  await expect(symbols.locator("[data-emoji-fallback]")).toHaveCount(4);
  await expect(symbols).toHaveText(clue);
  for (const [width, height] of [
    [320, 568],
    [1280, 800],
    [667, 375],
  ]) {
    await page.setViewportSize({ width, height });
    for (const state of ["clue", "hint", "answer"]) {
      if (state !== "clue")
        await button(page, state === "hint" ? "Hint" : "Reveal").click();
      await expect(page.locator("[data-face]")).toHaveAttribute(
        "data-face",
        state,
      );
      await expect
        .poll(() =>
          symbols.evaluate((row) => {
            const frame = row.closest("[data-face]")!;
            if (frame.scrollWidth > frame.clientWidth + 1) return false;
            const range = document.createRange();
            return Array.from(row.children).every((slot) => {
              const { left, right } = slot.getBoundingClientRect();
              range.selectNodeContents(
                slot.querySelector("[data-emoji-fallback]") ?? slot,
              );
              const ink = range.getBoundingClientRect();
              return (
                ink.width > 0 && ink.left >= left - 1 && ink.right <= right + 1
              );
            });
          }),
        )
        .toBe(true);
    }
    await page.keyboard.press("Escape");
  }
});
