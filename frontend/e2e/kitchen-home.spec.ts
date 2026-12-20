import { expect, test, type Locator, type Page } from "@playwright/test";

import { authFile, signedOut } from "./auth";

// Kitchen home at /kitchen (#200): the Wave 1 drawing, open views at the
// addresses in decision 005, redirects, and where login lands (decision 006).
// Drawing behaviour: docs/design/REFERENCE.md.

test.use({
  viewport: { width: 1280, height: 800 },
  timezoneId: "UTC",
  storageState: authFile("dev"),
});

const kitchen = (page: Page) => page.getByRole("main", { name: "Kitchen" });
const obj = (page: Page, name: string) => page.locator(`[data-obj="${name}"]`);
const layer = (page: Page, name: string) => page.locator(`[data-layer="${name}"]`);
const view = (page: Page, name?: string) =>
  name ? page.getByRole("region", { name, exact: true }) : page.locator(".open-view__page");

async function openKitchen(page: Page, time = "2026-12-10T12:00:00Z") {
  await page.clock.setFixedTime(new Date(time));
  await page.goto("/kitchen");
  await expect(kitchen(page)).toBeVisible();
  await expect(obj(page, "box")).toBeVisible();
}

async function csrf(page: Page): Promise<Record<string, string>> {
  const cookies = await page.context().cookies();
  return { "X-CSRFToken": cookies.find((c) => c.name === "csrftoken")?.value ?? "" };
}

async function post<T>(page: Page, url: string, data: unknown): Promise<T> {
  const response = await page.request.post(url, { data, headers: await csrf(page) });
  expect(response.ok(), `${url}: ${await response.text()}`).toBeTruthy();
  return (await response.json()) as T;
}

type Named = { id: string; name: string };

// ---- The drawing (from the #180 test page) ----

test("renders the drawing with one link or button per object", async ({ page }) => {
  await openKitchen(page);
  await expect(page.locator(".kw1-art svg")).toHaveCount(1);
  const k = kitchen(page);
  for (const name of [
    "Recipe box",
    "Trials notebook",
    "Trial journal",
    "Idea board",
    "Whiteboard",
    "Library",
    "Kitchen log",
  ]) {
    await expect(k.getByRole("link", { name, exact: true })).toHaveCount(1);
  }
  await expect(k.getByRole("button", { name: /^Eclair rack/ })).toHaveCount(1);
});

test("each object opens its address (Trial journal opens the notebook)", async ({ page }) => {
  const table: [string, RegExp][] = [
    ["Recipe box", /\/box$/],
    ["Trials notebook", /\/notebook$/],
    ["Trial journal", /\/notebook$/],
    ["Idea board", /\/ideas$/],
    ["Whiteboard", /\/whiteboard$/],
    ["Library", /\/library$/],
    ["Kitchen log", /\/log$/],
  ];
  await openKitchen(page);
  for (const [name, url] of table) {
    // The mixer sits over the whiteboard's middle, so click its free top-left corner.
    await kitchen(page)
      .getByRole("link", { name, exact: true })
      .click({ position: { x: 8, y: 8 } });
    await expect(page).toHaveURL(url);
    await expect(view(page)).toBeVisible();
    // The kitchen stays drawn behind, out of reach.
    await expect(page.locator(".kw1-art svg")).toHaveCount(1);
    await page.getByRole("button", { name: "Close" }).click();
    await expect(page).toHaveURL(/\/kitchen$/);
    await expect(view(page)).toHaveCount(0);
  }
});

test("eclair clicks: 3, 2, 1, bite, bite, empty; reload restores", async ({ page }) => {
  await openKitchen(page);
  const rack = page.getByRole("button", { name: /^Eclair rack/ });
  const steps = [
    [true, true, true, false, false],
    [false, true, true, false, false],
    [false, false, true, false, false],
    [false, false, false, true, false],
    [false, false, false, false, true],
    [false, false, false, false, false],
  ];
  const pieces = [
    obj(page, "eclair 1"),
    obj(page, "eclair 2"),
    obj(page, "eclair 3"),
    layer(page, "eclair 3 bite 1"),
    layer(page, "eclair 3 bite 2"),
  ];
  for (const [i, shown] of steps.entries()) {
    if (i > 0) await rack.click();
    for (const [j, visible] of shown.entries()) {
      await expect(pieces[j]).toBeVisible({ visible });
    }
  }
  await expect(rack).toHaveAccessibleName("Eclair rack (empty)");
  await page.reload();
  await expect(obj(page, "eclair 1")).toBeVisible();
  await expect(layer(page, "eclair 3 bite 1")).toBeHidden();
});

test("evening shows at 8 pm, not at noon", async ({ page }) => {
  await openKitchen(page, "2026-12-10T12:00:00Z");
  await expect(layer(page, "evening light")).toBeHidden();
  await openKitchen(page, "2026-12-10T20:00:00Z");
  await expect(layer(page, "evening light")).toBeVisible();
  await expect(page.locator('[data-part="night"]').first()).toBeVisible();
  await expect(layer(page, "glass").locator('[fill="#F6F9EF"]').first()).toHaveCSS(
    "fill",
    "rgb(38, 50, 79)",
  );
});

test("pointing or keyboard focus glows the object; nothing moves", async ({ page }) => {
  await openKitchen(page);
  const box = page.getByRole("link", { name: "Recipe box" });
  await expect(obj(page, "box")).toHaveCSS("filter", "none");
  await box.hover();
  await expect(obj(page, "box")).not.toHaveCSS("filter", "none");
  await expect(obj(page, "box")).toHaveCSS("transform", "none");
  await page.mouse.move(0, 0);
  await expect(obj(page, "box")).toHaveCSS("filter", "none");
  await box.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(obj(page, "box")).not.toHaveCSS("filter", "none");
});

test("the mixer wins over the whiteboard; the notebook wins over the cork board", async ({
  page,
}) => {
  await openKitchen(page);
  const mixer = (await obj(page, "mixer").boundingBox())!;
  await page.mouse.move(mixer.x + mixer.width * 0.2, mixer.y + mixer.height * 0.15);
  await expect(obj(page, "whiteboard")).toHaveCSS("filter", "none");
  await page.getByRole("link", { name: "Trials notebook" }).hover({ position: { x: 12, y: 4 } });
  await expect(obj(page, "notebook")).not.toHaveCSS("filter", "none");
  await expect(obj(page, "ideas")).toHaveCSS("filter", "none");
});

for (const width of [960, 1440, 1680]) {
  test(`fits and keeps its shape at ${width} px`, async ({ page }) => {
    const height = Math.round(width * 0.62);
    await page.setViewportSize({ width, height });
    await openKitchen(page);
    const art = (await page.locator(".kw1-art svg").boundingBox())!;
    expect(art.width).toBeLessThanOrEqual(width + 0.5);
    expect(art.height).toBeLessThanOrEqual(height + 0.5);
    expect(art.width / art.height).toBeCloseTo(868 / 485, 2);
    const link = (await page.getByRole("link", { name: "Recipe box" }).boundingBox())!;
    const drawn = (await obj(page, "box").boundingBox())!;
    expect(Math.abs(link.x - drawn.x)).toBeLessThan(width / 100);
    expect(Math.abs(link.y - drawn.y)).toBeLessThan(width / 100);
  });
}

test("the account menu is top-right on the kitchen and logs out", async ({ browser }) => {
  // A context of its own: logging out ends the server session.
  const context = await browser.newContext({ storageState: signedOut });
  const page = await context.newPage();
  await page.goto("/sign-in");
  await page.getByLabel("Username").fill("dev");
  await page.getByLabel("Password").fill("devpass123");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/kitchen$/);
  const account = page.getByText("Account", { exact: true });
  const box = (await account.boundingBox())!;
  expect(box.x + box.width).toBeGreaterThan(1280 - 140);
  expect(box.y).toBeLessThan(80);
  await account.click();
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page.getByLabel("Username")).toBeVisible();
  await context.close();
});

// ---- Open views: Back, Close, Esc, refresh ----

test("loading a view's address draws the kitchen with the view open", async ({ page }) => {
  await page.goto("/ideas");
  await expect(view(page, "Idea board")).toBeVisible();
  await expect(page.locator(".kw1-art svg")).toHaveCount(1);
  // The kitchen behind is out of reach of clicks and Tab.
  await expect(kitchen(page).getByRole("link", { name: "Recipe box" })).toHaveCount(0);
});

test("Back returns to the kitchen, even after loading a view directly", async ({ page }) => {
  await page.goto("/library");
  await expect(view(page, "Library")).toBeVisible();
  // The kitchen entry is put under the view once the session is known.
  await expect.poll(() => page.evaluate(() => window.history.state?.usr?.overKitchen)).toBe(true);
  await page.goBack();
  await expect(page).toHaveURL(/\/kitchen$/);
  await expect(view(page)).toHaveCount(0);
});

test("Esc and a click on the dimmed kitchen close the view", async ({ page }) => {
  await openKitchen(page);
  await kitchen(page).getByRole("link", { name: "Idea board" }).click();
  await expect(view(page, "Idea board")).toBeVisible();
  // Opening a view moves focus to Close; by then Esc is listened for.
  await expect(page.getByRole("button", { name: "Close" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/kitchen$/);

  await kitchen(page).getByRole("link", { name: "Library" }).click();
  await expect(view(page, "Library")).toBeVisible();
  await page.mouse.click(10, 400);
  await expect(page).toHaveURL(/\/kitchen$/);
  // Close used Back: one more Back leaves /kitchen, not into the view.
  await expect(view(page)).toHaveCount(0);
});

test("moving inside a view replaces the address; one Back gets to the kitchen", async ({
  page,
}) => {
  for (const title of ["Aaa apple tart", "Aab apricot jam"]) {
    await post(page, "/api/v1/recipe-box/", { title });
  }
  await openKitchen(page);
  await kitchen(page).getByRole("link", { name: "Recipe box" }).click();
  await expect(page).toHaveURL(/\/box$/);
  const rows = view(page).locator(".recipe-box-index__row");
  await rows.nth(0).click();
  await expect(page).toHaveURL(/\/box\/[^/]+$/);
  const first = page.url();
  await rows.nth(1).click();
  await expect(page).not.toHaveURL(first);
  await page.goBack();
  await expect(page).toHaveURL(/\/kitchen$/);
});

test("a recipe opens at /notebook/<name>/trial-<n>; an old name moves to the new one", async ({
  page,
}) => {
  const title = `Croissants ${Date.now()}`;
  const recipe = await post<Named>(page, "/api/v1/recipes/", { title });
  await page.goto(`/notebook/${recipe.name}`);
  await expect(page).toHaveURL(new RegExp(`/notebook/${recipe.name}/trial-1$`));
  await expect(view(page, "Trials notebook").getByRole("textbox", { name: "Recipe title" })).toHaveValue(
    title,
  );

  const response = await page.request.patch(`/api/v1/recipes/${recipe.id}/`, {
    data: { title: `${title} renamed` },
    headers: await csrf(page),
  });
  const renamed = (await response.json()) as Named;
  await page.goto(`/notebook/${recipe.name}/trial-1`);
  await expect(page).toHaveURL(new RegExp(`/notebook/${renamed.name}/trial-1$`));

  await page.goto("/notebook/no-such-recipe/trial-1");
  await expect(page.getByRole("heading", { name: /isn.t here/ })).toBeVisible();
});

test("a cookbook opens at /library/cookbooks/<name>", async ({ page }) => {
  const title = `Weekend Bakes ${Date.now()}`;
  const cookbook = await post<Named>(page, "/api/v1/cookbooks/", { title, description: "" });
  await page.goto(`/library/cookbooks/${cookbook.name}`);
  await expect(view(page, "Cookbook").getByText(title).first()).toBeVisible();
});

// ---- Old addresses ----

test("each old address redirects", async ({ page }) => {
  const recipe = await post<Named>(page, "/api/v1/recipes/", { title: `Old ${Date.now()}` });
  const cookbook = await post<Named>(page, "/api/v1/cookbooks/", {
    title: `Old book ${Date.now()}`,
    description: "",
  });
  const samples = (await (await page.request.get("/api/v1/sample-recipes/")).json()) as Named[];
  const sample = samples[0];
  const table: [string, RegExp][] = [
    ["/developer", /\/kitchen$/],
    ["/developer/lab", /\/notebook$/],
    [`/developer/lab/${recipe.id}`, new RegExp(`/notebook/${recipe.name}/trial-1$`)],
    ["/developer/cookbooks", /\/library$/],
    [`/developer/cookbooks/${cookbook.id}`, new RegExp(`/library/cookbooks/${cookbook.name}$`)],
    ["/cookbooks", /\/library$/],
    [`/cookbooks/${cookbook.id}`, new RegExp(`/library/cookbooks/${cookbook.name}$`)],
    ["/references", /\/library$/],
    ["/recipe-box", /\/box$/],
    ["/recipe-box/abc-123", /\/box\/abc-123$/],
    ["/sample/board", /\/ideas$/],
    ["/sample/lab", /\/notebook$/],
    [`/sample/lab/${sample.id}`, new RegExp(`/notebook/${sample.name}/trial-\\d+$`)],
  ];
  for (const [from, to] of table) {
    await page.goto(from);
    await expect(page, from).toHaveURL(to);
  }
});

test.describe("signed out", () => {
  test.use({ storageState: signedOut });

  test("/login and /register redirect to /sign-in and /sign-up", async ({ page }) => {
    await page.goto("/login");
    await expect(page).toHaveURL(/\/sign-in$/);
    await page.goto("/register");
    await expect(page).toHaveURL(/\/sign-up$/);
  });

  test("a view's address asks to sign in", async ({ page }) => {
    await page.goto("/ideas");
    await expect(page).toHaveURL(/\/sign-in$/);
  });

  test("an unknown address shows the not-found page", async ({ page }) => {
    await page.goto("/no-such-place");
    await expect(page.getByRole("heading", { name: /isn.t here/ })).toBeVisible();
  });
});

// ---- Where login lands (decision 006) ----

async function signIn(page: Page, user: "dev" | "cook") {
  await page.goto("/sign-in");
  await page.getByLabel("Username").fill(user);
  await page.getByLabel("Password").fill(`${user}pass123`);
  await page.getByRole("button", { name: "Log in" }).click();
}

test.describe("login landing", () => {
  test.use({ storageState: signedOut });

  test("wide screens land on the kitchen, cooks too", async ({ page }) => {
    await signIn(page, "cook");
    await expect(page).toHaveURL(/\/kitchen$/);
  });

  test("on a phone, a developer lands on the kitchen", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await signIn(page, "dev");
    await expect(page).toHaveURL(/\/kitchen$/);
  });

  test("on a phone, a cook lands on the recipe box", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await signIn(page, "cook");
    await expect(page).toHaveURL(/\/box$/);
  });
});

test.describe("home cook", () => {
  test.use({ storageState: authFile("cook") });

  test("the idea board and notebook open the read-only sample at the same address", async ({
    page,
  }) => {
    await openKitchen(page);
    await kitchen(page).getByRole("link", { name: "Idea board (sample)" }).click();
    await expect(page).toHaveURL(/\/ideas$/);
    await expect(view(page).getByText("Miso caramel sauce")).toBeVisible();
    await page.getByRole("button", { name: "Close" }).click();
    await kitchen(page).getByRole("link", { name: "Trial journal (sample)" }).click();
    await expect(page).toHaveURL(/\/notebook$/);
    await expect(view(page).getByText(/sample notebook/i)).toBeVisible();
  });
});

// ---- Loading, error and offline (Plate XI section 05) ----

test("loading shows ruled lines, an error a printed card with Try again", async ({ page }) => {
  let fail = true;
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/api/v1/cookbooks/by-name/**", async (route) => {
    await held;
    if (fail) {
      await route.fulfill({ status: 500, body: "{}" });
    } else {
      await route.continue();
    }
  });
  const cookbook = await post<Named>(page, "/api/v1/cookbooks/", {
    title: `States ${Date.now()}`,
    description: "",
  });
  await page.goto(`/library/cookbooks/${cookbook.name}`);
  const dialog: Locator = view(page, "Cookbook");
  await expect(dialog.getByRole("status", { name: "Loading" })).toBeVisible();
  release();
  await expect(dialog.getByText("That didn’t load.")).toBeVisible();
  fail = false;
  await dialog.getByRole("button", { name: "Try again" }).click();
  await expect(dialog.getByText("That didn’t load.")).toHaveCount(0);
});

test("offline shows the thin strip until the connection is back", async ({ page, context }) => {
  await page.goto("/library");
  await expect(view(page, "Library")).toBeVisible();
  await context.setOffline(true);
  await expect(page.getByText("Offline. Showing what was saved.")).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByText("Offline. Showing what was saved.")).toHaveCount(0);
});
