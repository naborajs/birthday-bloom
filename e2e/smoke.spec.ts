import { expect, test } from "playwright/test";

// URL parameters outrank .env.local, so a contributor's own settings do not change the result.
const CELEBRATION_URL = "/?name=Priya&lang=en&lock=false&sound=off";

test("splash leads to the main page, where the cake and share dialogs work", async ({ page, baseURL }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  // Keep the run offline: fonts and remote media must not decide whether it passes.
  await page.route(
    (url) => url.protocol.startsWith("http") && url.origin !== baseURL,
    (route) => route.abort(),
  );

  await page.goto(CELEBRATION_URL);

  const begin = page.getByRole("button", { name: /tap anywhere to begin/i });
  await begin.click();
  await expect(begin).toBeHidden();
  await page.getByRole("button", { name: /^skip/i }).first().click();

  const cakeHeading = page.getByRole("heading", { name: /choose your birthday cake/i });
  await expect(cakeHeading).toBeAttached();

  await page.getByRole("button", { name: /chocolate dream/i }).click();
  const cakeDialog = page.getByRole("dialog", { name: "3D Cake Cutting Experience" });
  await expect(cakeDialog).toBeVisible();
  await expect(cakeDialog.getByRole("button", { name: /blow now/i })).toBeVisible();
  await cakeDialog.getByRole("button", { name: "Close cake experience" }).click();
  await expect(cakeDialog).toBeHidden();

  await page.getByRole("button", { name: /share surprise or create yours/i }).click();
  const shareDialog = page.getByRole("dialog", { name: /share/i });
  await expect(shareDialog).toBeVisible();
  await expect(shareDialog.getByLabel("Celebration Share URL")).toHaveValue(/name=Priya/);
  await shareDialog.getByRole("button", { name: "Close modal" }).click();
  await expect(shareDialog).toBeHidden();

  expect(pageErrors).toEqual([]);
});
