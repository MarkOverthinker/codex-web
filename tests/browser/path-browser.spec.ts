import { expect, test } from "@playwright/test";
import { setup } from "./fixtures";

test("large directory listings reveal more rows without closing the new-task menu", async ({ page }) => {
  const errors = await setup(page);
  const entries = Array.from({ length: 1000 }, (_, index) => ({
    name: `dir-${index}`, path: `/workspace/dir-${index}`, type: "dir", size: null, mtime: null,
  }));
  const requests: string[] = [];
  await page.route("**/api/path-browser**", (route) => {
    const params = new URL(route.request().url()).searchParams;
    expect(params.get("mode")).toBe("dir");
    const path = params.get("path") ?? "/workspace";
    requests.push(path);
    const rows = path === "/workspace" ? entries : [{ ...entries[0], name: "nested", path: `${path}/nested` }];
    return route.fulfill({ json: { listing: { path, parent: "/", entries: rows, truncated: false } } });
  });
  await page.locator(".new-task-toggle").click();
  const input = page.getByPlaceholder("或手动输入绝对路径");
  await input.fill("/workspace");
  expect(requests).toEqual([]);
  await page.getByRole("button", { name: "浏览目录", exact: true }).click();
  const rows = page.locator(".path-browser-row");
  await expect(rows).toHaveCount(32);
  await page.locator(".path-browser-list").evaluate((list) => { list.scrollTop = list.scrollHeight; });
  await expect(rows).toHaveCount(64);
  await rows.nth(40).dblclick();
  await expect(rows).toHaveCount(1);
  await rows.first().click();
  await page.getByRole("button", { name: "使用该目录" }).click();
  await expect(input).toHaveValue("/workspace/dir-40/nested");
  expect(requests).toEqual(["/workspace", "/workspace/dir-40"]);
  expect(errors).toEqual([]);
});

test("closing a pending browser cancels its request and reopening starts fresh", async ({ page }) => {
  const errors = await setup(page);
  const first = Promise.withResolvers<void>();
  let calls = 0;
  await page.route("**/api/path-browser**", async (route) => {
    const name = ++calls === 1 ? "old" : "fresh";
    if (name === "old") await first.promise;
    await route.fulfill({ json: { listing: { path: `/${name}`, parent: "/", entries: [], truncated: false } } });
  });
  await page.locator(".new-task-toggle").click();
  const browse = page.getByRole("button", { name: "浏览目录", exact: true });
  const aborted = page.waitForEvent("requestfailed", (request) => request.url().includes("/api/path-browser"));
  await browse.click();
  await expect.poll(() => calls).toBe(1);
  await page.locator(".path-browser").getByRole("button", { name: "取消" }).click();
  first.resolve();
  await aborted;
  await browse.click();
  await expect(page.locator(".path-browser-current")).toHaveText("/fresh");
  expect(errors).toEqual([]);
});
