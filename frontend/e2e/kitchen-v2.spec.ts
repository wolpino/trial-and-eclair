import { expect, test, type Page } from "@playwright/test";

import { authFile } from "./auth";

// Wave 1 kitchen test page (#180). Behaviour: docs/design/REFERENCE.md.

test.use({
  viewport: { width: 1280, height: 800 },
  timezoneId: "UTC",
  storageState: authFile("dev"),
});

async function openKitchen(page: Page, time = "2026-12-10T12:00:00Z") {
  await page.clock.setFixedTime(new Date(time));
  await page.goto("/kitchen-v2");
  await expect(page.getByRole("main", { name: "Kitchen" })).toBeVisible();
  await expect(page.locator('[data-obj="box"]')).toBeVisible();
}

const obj = (page: Page, name: string) => page.locator(`[data-obj="${name}"]`);
const layer = (page: Page, name: string) => page.locator(`[data-layer="${name}"]`);

test("renders the drawing", async ({ page }) => {
  await openKitchen(page);
  await expect(page.locator(".kw1-art svg")).toHaveCount(1);
});

test("one link or button per clickable object, each named", async ({ page }) => {
  await openKitchen(page);
  const kitchen = page.getByRole("main", { name: "Kitchen" });
  for (const name of ["Recipe box", "Lab notebook", "Trial journal", "Cork board", "Library"]) {
    await expect(kitchen.getByRole("link", { name, exact: true })).toHaveCount(1);
  }
  for (const name of ["Whiteboard (not built yet)", "Kitchen log (not built yet)"]) {
    await expect(kitchen.getByRole("button", { name, exact: true })).toHaveCount(1);
  }
  await expect(kitchen.getByRole("button", { name: /^Eclair rack/ })).toHaveCount(1);
  await expect(kitchen.getByRole("link")).toHaveCount(5);
  await expect(kitchen.getByRole("button")).toHaveCount(3);
});

test("eclair clicks: 3, 2, 1, bite, bite, empty; reload restores", async ({ page }) => {
  await openKitchen(page);
  const rack = page.getByRole("button", { name: /^Eclair rack/ });
  // [eclair 1, eclair 2, eclair 3 whole, bite 1, bite 2] visible after each click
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
  await expect(obj(page, "eclair 3")).toBeVisible();
  await expect(layer(page, "eclair 3 bite 1")).toBeHidden();
});

test("evening shows at 8 pm, not at noon", async ({ page }) => {
  await openKitchen(page, "2026-12-10T12:00:00Z");
  await expect(layer(page, "evening light")).toBeHidden();
  await expect(page.locator('[data-part="night"]').first()).toBeHidden();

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

test("the mixer wins over the whiteboard's box", async ({ page }) => {
  await openKitchen(page);
  const mixer = await obj(page, "mixer").boundingBox();
  // A point on the mixer's head, inside the whiteboard's box too.
  await page.mouse.move(mixer!.x + mixer!.width * 0.2, mixer!.y + mixer!.height * 0.15);
  await expect(obj(page, "whiteboard")).toHaveCSS("filter", "none");
});

test("clicking the recipe box opens /recipe-box", async ({ page }) => {
  await openKitchen(page);
  await page.getByRole("link", { name: "Recipe box" }).click();
  await expect(page).toHaveURL(/\/recipe-box$/);
});

for (const width of [960, 1200, 1440, 1680]) {
  test(`fits and keeps its shape at ${width} px`, async ({ page }) => {
    const height = Math.round(width * 0.62);
    await page.setViewportSize({ width, height });
    await openKitchen(page);
    const art = (await page.locator(".kw1-art svg").boundingBox())!;
    expect(art.width).toBeLessThanOrEqual(width + 0.5);
    expect(art.height).toBeLessThanOrEqual(height + 0.5);
    expect(art.width / art.height).toBeCloseTo(868 / 485, 2);
    // The box's link sits over the drawn box.
    const link = (await page.getByRole("link", { name: "Recipe box" }).boundingBox())!;
    const drawn = (await obj(page, "box").boundingBox())!;
    expect(Math.abs(link.x - drawn.x)).toBeLessThan(width / 100);
    expect(Math.abs(link.y - drawn.y)).toBeLessThan(width / 100);
  });
}

test("objects drawn in front win where boxes overlap", async ({ page }) => {
  await openKitchen(page);
  // The notebook's top edge lies inside the cork board's box; the notebook is in front.
  await page.getByRole("link", { name: "Lab notebook" }).hover({ position: { x: 12, y: 4 } });
  await expect(obj(page, "notebook")).not.toHaveCSS("filter", "none");
  await expect(obj(page, "ideas")).toHaveCSS("filter", "none");
});
