import { useEffect, useState } from "react";
import { Check, Download, LoaderCircle, Share2, TriangleAlert } from "lucide-react";
import { copyText } from "./copy-path";

export function PreviewActions({ name, download, share }: {
  name: string;
  download: { href: string } | { markdown: string };
  share?: () => Promise<{ url: string }>;
}) {
  const [state, setState] = useState<"idle" | "loading" | "copied" | "error">("idle");
  useEffect(() => {
    if (state !== "copied" && state !== "error") return;
    const timer = window.setTimeout(() => setState("idle"), 2200);
    return () => window.clearTimeout(timer);
  }, [state]);

  async function copyShare() {
    if (!share || state === "loading") return;
    setState("loading");
    try {
      const { url } = await share();
      const copied = await copyText(new URL(url, window.location.origin).href);
      setState(copied ? "copied" : "error");
    } catch { setState("error"); }
  }

  function downloadMarkdown(markdown: string) {
    const link = document.createElement("a");
    link.download = name;
    link.href = URL.createObjectURL(new Blob([markdown], { type: "text/markdown;charset=utf-8" }));
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  const title = state === "copied" ? "分享链接已复制（7 天内有效）" : state === "error" ? "复制失败，请重新打开预览后再试" : "复制分享链接（7 天内有效）";
  return <>
    {share && <button type="button" className="icon-button" aria-label="复制分享链接" title={title} disabled={state === "loading"} onClick={() => void copyShare()}>
      {state === "loading" ? <LoaderCircle className="spin" size={17} /> : state === "copied" ? <Check size={17} /> : state === "error" ? <TriangleAlert size={17} /> : <Share2 size={17} />}
    </button>}
    {"href" in download
      ? <a className="icon-button" href={download.href} download={name} aria-label="下载" title="下载"><Download size={17} /></a>
      : <button type="button" className="icon-button" aria-label="下载" title="下载" onClick={() => downloadMarkdown(download.markdown)}><Download size={17} /></button>}
  </>;
}
