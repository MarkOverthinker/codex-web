import { expect, test, type Page } from "@playwright/test";
import { setup } from "./fixtures";

async function openHistory(page: Page, hasMore = false) {
  const response = page.waitForResponse((reply) => reply.url().endsWith("/api/conversations/mobile-demo"));
  const errors = await setup(page);
  const detail = await (await response).json();
  const message = (index: number) => ({
    ...detail.messages[index % 2], id: `row-${index}`,
    content: index % 2 ? "## 检查结果\n\n" + "详细说明。\n\n".repeat(8) : `第 ${index} 条问题`,
    created_at: new Date(Date.UTC(2026, 0, 1, 0, index)).toISOString(),
  });
  const messages = Array.from({ length: 30 }, (_, index) => message(index + 30));
  const messagePage = { hasMore, nextCursor: hasMore ? "older" : null };
  await page.route("**/api/conversations/mobile-demo", (route) => route.fulfill({ json: { ...detail, messages, messagePage } }));
  await page.reload();
  await expect(page.locator("[data-message-id]")).toHaveCount(30);
  const list = page.locator(".messages");
  await expect.poll(() => list.evaluate((element) => element.scrollHeight - element.scrollTop - element.clientHeight)).toBeLessThan(2);
  return { list, message, errors };
}

for (const width of [1366, 390]) {
  test(`scrolling through mixed message heights keeps a stable range at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 768 });
    const { list, errors } = await openHistory(page);
    const drift = await list.evaluate(async (element) => {
      await document.fonts.ready;
      const height = element.scrollHeight;
      const bottom = height - element.clientHeight;
      let maxDrift = 0;
      for (let index = 1; index <= 40; index++) {
        const target = Math.round(bottom * Math.abs(20 - index) / 20);
        element.scrollTop = target;
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);
        maxDrift = Math.max(maxDrift, Math.abs(height - element.scrollHeight), Math.abs(element.scrollTop - target));
      }
      return maxDrift;
    });
    expect(drift).toBeLessThanOrEqual(1);
    expect(errors).toEqual([]);
  });
}

test("resizing follows the bottom only until the reader scrolls up", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 820 });
  const { list, errors } = await openHistory(page);
  const gap = () => list.evaluate((element) => element.scrollHeight - element.scrollTop - element.clientHeight);
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect.poll(gap).toBeLessThan(2);
  await list.hover();
  await page.mouse.wheel(0, -600);
  await expect.poll(gap).toBeGreaterThan(500);
  await page.setViewportSize({ width: 1280, height: 800 });
  await list.evaluate(() => new Promise(requestAnimationFrame));
  await expect.poll(gap).toBeGreaterThan(400);
  expect(errors).toEqual([]);
});

test("wheel scrolling and prepending older messages preserve the reading position", async ({ page }) => {
  const { list, message, errors } = await openHistory(page, true);
  const older = Promise.withResolvers<void>();
  await page.route("**/api/conversations/mobile-demo/messages?before=older", async (route) => {
    await older.promise;
    await route.fulfill({ json: {
      messages: Array.from({ length: 30 }, (_, index) => message(index)),
      messagePage: { hasMore: false, nextCursor: null },
    } });
  });
  const position = () => list.evaluate((element) => element.scrollTop);
  const bottom = await position();
  await list.hover();
  await page.mouse.wheel(0, -600);
  await expect.poll(position).toBeLessThan(bottom - 500);
  await page.mouse.wheel(0, 600);
  await expect.poll(position).toBeGreaterThanOrEqual(bottom - 1);
  await list.evaluate((element) => { element.scrollTop = 40; });
  await expect(list.locator(".history-loader")).toContainText("正在加载");
  const anchor = list.locator('[data-message-id="row-30"]');
  const anchorTop = () => anchor.evaluate((element) => element.getBoundingClientRect().top);
  const initial = await anchorTop();
  older.resolve();
  await expect(list.locator("[data-message-id]")).toHaveCount(60);
  expect(Math.abs(await anchorTop() - initial)).toBeLessThanOrEqual(1);
  expect(errors).toEqual([]);
});
