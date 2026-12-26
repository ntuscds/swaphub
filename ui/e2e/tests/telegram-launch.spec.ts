import { expect, test } from "@playwright/test";

test("signals readiness through Telegram's native bridge without an external script", async ({ page }) => {
  await page.route("https://telegram.org/**", route => route.abort());
  await page.addInitScript(() => {
    Object.assign(window, {
      TelegramWebviewProxy: {
        postEvent(name: string) {
          if (name === "web_app_ready") performance.mark("telegram-ready");
        },
      },
    });
  });
  await page.goto("/onboard#tgWebAppPlatform=android&tgWebAppVersion=8.0&tgWebAppThemeParams=%7B%7D");
  await expect.poll(() => page.evaluate(() => performance.getEntriesByName("telegram-ready").length)).toBe(1);
  await expect(page.getByRole("button", { name: "Sign in with Microsoft" })).toBeVisible();
});
