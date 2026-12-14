import { expect, test } from "@playwright/test";
import { setup } from "./fixtures";
import { readFile } from "node:fs/promises";

for (const registered of [true, false]) {
  test(`conversation Markdown supports share and original download (${registered ? "output" : "workspace"})`, async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const errors = await setup(page, false, false, { assistantContent: "检查结果：[查看文档](docs/report.md)" });
    const content = "# 数据检查\n\n**正文**\n";
    await page.route("**/api/conversations/mobile-demo/code-snippet?**", (route) => route.fulfill({ json: {
      path: "docs/report.md", originalName: "report.md", content, lines: [], start: 1, end: 3, totalLines: 3, line: 1,
      ...(registered ? { outputFileId: "report" } : { markdownDigest: "a".repeat(64) }),
    } }));
    const endpoint = registered ? "**/api/files/report/share" : "**/api/conversations/mobile-demo/code-snippet/share";
    await page.route(endpoint, (route) => route.fulfill({ json: { url: "/codex-web/share/demo" } }));
    await page.getByRole("button", { name: "查看文档" }).click();
    const pane = page.locator(".code-snippet-pane");
    await expect(pane.locator("h1")).toHaveText("数据检查");
    const copy = pane.getByRole("button", { name: "复制分享链接" });
    await copy.click();
    await expect(copy).toHaveAttribute("title", /已复制/);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(new URL("/codex-web/share/demo", page.url()).href);
    const download = page.waitForEvent("download");
    await pane.getByTitle("下载", { exact: true }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe("report.md");
    expect(await readFile(await file.path(), "utf8")).toBe(content);
    expect(errors).toEqual([]);
  });
}

test("new output files resolve citations without remounting unrelated message links", async ({ page }) => {
  const response = page.waitForResponse((reply) => reply.url().endsWith("/api/conversations/mobile-demo"));
  const errors = await setup(page, false, false, { assistantContent: "检查结果：[说明](https://example.invalid/)" });
  const detail = await (await response).json();
  detail.messages.push({
    ...detail.messages[1], id: "citation", created_at: "2026-09-01T08:02:00Z",
    content: ':codex-file-citation{path="outputs/result.ts" line_number="3"}',
  });
  await page.route("**/api/conversations/mobile-demo", (route) => route.fulfill({ json: detail }));
  await page.reload();
  await expect(page.locator('[data-message-id="citation"]')).toContainText("引用：文件");
  const link = page.getByRole("link", { name: "说明", exact: true });
  await link.focus();
  detail.outputFiles = [{ id: "result", original_name: "result.ts", relative_path: "outputs/result.ts", mime_type: "text/plain", size: 12, kind: "output" }];
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.locator(".code-snippet-trigger")).toContainText("引用：result.ts，第 3 行");
  await expect(link).toBeFocused();
  expect(errors).toEqual([]);
});

test("an output file replaces an open source preview immediately", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const errors = await setup(page, false, false, {
    assistantContent: "## 检查结果\n\n检查源码 `src/example.ts:1`，并打开输出文件。",
    outputFiles: [{
      id: "output-result",
      original_name: "result.txt",
      relative_path: "outputs/result.txt",
      mime_type: "text/plain",
      size: 14,
      kind: "output",
    }],
    fileContents: { "output-result": "preview result" },
    codeSnippet: {
      path: "src/example.ts",
      originalName: "example.ts",
      line: 1,
      start: 1,
      end: 1,
      totalLines: 1,
      lines: ["export const example = true;"],
    },
  });

  await page.locator(".code-snippet-trigger").click();
  await expect(page.locator(".code-snippet-pane")).toBeVisible();
  await expect(page.locator(".code-snippet-pane")).toContainText("export const example");

  await page.locator(".chat-outputs-toggle").click();
  await page.getByRole("button", { name: /result\.txt/ }).dispatchEvent("click");

  await expect(page.locator(".code-snippet-pane")).toHaveCount(0);
  const outputPreview = page.getByRole("complementary", { name: "预览 result.txt", exact: true });
  await expect(outputPreview).toBeVisible();
  await expect(outputPreview).toContainText("preview result");
  expect(errors).toEqual([]);
});
