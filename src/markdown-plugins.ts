import type { Options } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";

let highlighter: ReturnType<typeof rehypeHighlight> | undefined;

function sharedHighlight() {
  return highlighter ??= rehypeHighlight();
}

export const markdownPlugins = {
  remarkPlugins: [remarkGfm, remarkMath],
  rehypePlugins: [[rehypeKatex, { throwOnError: false }], sharedHighlight],
} satisfies Options;
