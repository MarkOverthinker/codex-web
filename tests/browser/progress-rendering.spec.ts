import { expect, test, type Page } from "@playwright/test";
import type { JobEvent } from "../../src/api";
import { setup } from "./fixtures";

async function showProgress(page: Page, jobEvents: JobEvent[], startedAt?: string) {
  const response = page.waitForResponse((reply) => reply.url().endsWith("/api/conversations/mobile-demo"));
  const errors = await setup(page);
  const detail = await (await response).json();
  detail.jobEvents = jobEvents;
  if (startedAt) {
    detail.latestJob = detail.activeJob = { id: "test-job", conversation_id: detail.conversation.id, status: "running", startedAt };
    await page.addInitScript(() => {
      class TestSource {
        onmessage?: (event: MessageEvent) => void;
        emit = (event: Event) => this.onmessage?.(event as MessageEvent);
        constructor() { window.addEventListener("test-progress", this.emit); }
        close() { window.removeEventListener("test-progress", this.emit); }
      }
      Object.defineProperty(window, "EventSource", { value: TestSource });
    });
  }
  await page.route("**/api/conversations/mobile-demo", (route) => route.fulfill({ json: detail }));
  await page.reload();
  return errors;
}

test("collapsed steps release Markdown while retaining expanded step selection", async ({ page }) => {
  const steps = Array.from({ length: 40 }, (_, index) => ({
    id: `step-${index}`, title: `检查 ${index}`, detail: `公式 $x^2$\n\n\`\`\`js\nconst result = ${index};\n\`\`\``,
  }));
  const errors = await showProgress(page, [{ seq: 1, kind: "reasoning", steps }]);
  const panel = page.locator(".reasoning-panel");
  const toggle = panel.locator(":scope > summary");
  const bodies = panel.locator(".reasoning-step-detail");
  await expect(toggle).toContainText("40 个步骤");
  await expect(bodies).toHaveCount(0);
  await toggle.click();
  await expect(panel.locator(".reasoning-step")).toHaveCount(40);
  await expect(bodies).toHaveCount(0);
  const first = panel.locator(".reasoning-step summary").first();
  await first.press("Enter");
  await expect(bodies).toHaveCount(1);
  await expect(bodies.locator(".hljs-keyword")).toHaveText("const");
  await expect(bodies.locator(".katex")).toHaveCount(1);
  await toggle.click();
  await expect(bodies).toHaveCount(0);
  await toggle.click();
  await expect(bodies).toHaveCount(1);
  await first.click();
  await expect(bodies).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("live notes grow in place and approval details render only on demand", async ({ page }) => {
  const errors = await showProgress(page, [
    { seq: 1, kind: "reasoning", steps: [{ id: "step", detail: "第一项" }] },
    { seq: 2, kind: "approval", label: "等待审核", detail: "审核 **正文**", reviewStatus: "inProgress" },
  ], new Date().toISOString());
  const note = page.locator(".process-journal-note");
  const approval = page.locator(".approval-detail");
  await expect(note).toContainText("第一项");
  await expect(approval).toHaveCount(1);
  await expect(approval.locator(".process-note-content")).toHaveCount(0);
  await approval.locator("summary").click();
  await expect(approval.locator("strong")).toHaveText("正文");
  await page.evaluate(() => window.dispatchEvent(new MessageEvent("test-progress", {
    data: JSON.stringify({ seq: 3, type: "progress", kind: "reasoning", steps: [{ id: "step", detail: "第一项 **已完成**" }] }),
  })));
  await expect(note.locator(".process-note-content strong")).toHaveText("已完成");
  await expect(note).toHaveCount(1);
  await expect(approval.locator("strong")).toBeVisible();
  await approval.locator("summary").click();
  await expect(approval.locator(".process-note-content")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("elapsed clock pauses while hidden and resumes from the job start", async ({ page }) => {
  const start = new Date("2026-01-01T00:00:00Z");
  await page.clock.install({ time: start });
  await page.clock.pauseAt(new Date(start.getTime() + 5000));
  const errors = await showProgress(page, [], start.toISOString());
  const timer = page.locator(".process-timer-row");
  await expect(timer).toContainText("5 秒");
  await page.clock.fastForward(1000);
  await expect(timer).toContainText("6 秒");
  const setHidden = (hidden: boolean) => page.evaluate((value) => {
    Object.defineProperty(document, "hidden", { configurable: true, value });
    Object.defineProperty(document, "visibilityState", { configurable: true, value: value ? "hidden" : "visible" });
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden);
  await setHidden(true);
  await page.clock.fastForward(4000);
  await expect(timer).toContainText("6 秒");
  await setHidden(false);
  await expect(timer).toContainText("10 秒");
  expect(errors).toEqual([]);
});
