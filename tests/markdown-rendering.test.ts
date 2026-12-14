import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import { markdownPlugins } from "../src/markdown-plugins";
import { normalizeMathDelimiters } from "../src/markdown-math";

function renderMarkdown(markdown: string): string {
  return renderToStaticMarkup(React.createElement(
    ReactMarkdown,
    markdownPlugins,
    normalizeMathDelimiters(markdown),
  ));
}

test("repeated Markdown renders share the highlighter without sharing document contents", () => {
  const attach = markdownPlugins.rehypePlugins.at(-1);
  assert.ok(typeof attach === "function");
  assert.equal(attach(), attach());
  const first = renderMarkdown("```js\n/* unfinished\n```");
  assert.match(first, /hljs-comment/);
  const next = renderMarkdown("```js\nconst number = 42;\n```");
  assert.match(next, /hljs-keyword/);
  assert.doesNotMatch(next, /unfinished|hljs-comment/);
});

test("LaTeX math renders with KaTeX and malformed formulas stay readable", () => {
  const inline = renderMarkdown("勾股定理 $a^2+b^2=c^2$。");
  assert.match(inline, /class="katex/);
  assert.match(inline, /a\^2/);

  const display = renderMarkdown("$$\nx^2\n$$");
  assert.match(display, /katex-display/);

  const malformed = renderMarkdown("损坏公式 $\\frac{}$");
  assert.ok(malformed.includes("katex-error") || malformed.includes("$"));
});

test("plain text and GFM content keep rendering without KaTeX interference", () => {
  const html = renderMarkdown("价格 $5 和 **加粗**\n\n| a | b |\n| - | - |\n| 1 | 2 |");
  assert.match(html, /<strong>加粗<\/strong>/);
  assert.match(html, /<table>/);
  assert.match(html, /价格 \$5 和/);
});

test("LaTeX bracket math delimiters render as KaTeX", () => {
  const escapedDisplay = renderMarkdown("公式如下：\n\n\\[\nq_t=\\frac{v_t}{A_d}.\n\\]\n\n结束。");
  assert.match(escapedDisplay, /katex-display/);
  assert.match(escapedDisplay, /mfrac/);

  const escapedInline = renderMarkdown("由公式 \\(\\lambda=\\frac{k_2}{k_1}\\) 可得");
  assert.match(escapedInline, /class="katex"/);
  assert.match(escapedInline, /mfrac/);

  const bareBrackets = renderMarkdown("流量公式：\n\n[\nq_t=\\frac{v_t}{A_d}.\n]\n\n结束。");
  assert.match(bareBrackets, /katex-display/);
  assert.match(bareBrackets, /mfrac/);
});

test("display math inside ordered lists keeps the list indentation", () => {
  const md = [
    "1. 定义变量",
    "2. 写出方程",
    "3. 化简",
    "4. 推导公式：",
    "   \\[",
    "   L_d = \\frac{d}{2}",
    "   \\]",
    "   后面还有说明 $L $d 这里应该正常",
    "5. 结束",
  ].join("\n");
  const html = renderMarkdown(md);
  assert.match(html, /katex-display/);
  assert.match(html, /mfrac/);
  assert.ok(!html.includes("katex-error"));
  assert.match(html, /后面还有说明/);
});

test("single-line display math inside a list keeps the continuation indent", () => {
  const html = renderMarkdown("4. 公式：\n   \\[L_d\\]\n   后面 $L $d");
  assert.match(html, /katex-display/);
  assert.ok(!html.includes("katex-error"));
  assert.match(html, /L_d/);
});

test("math normalization leaves code blocks and inline code untouched", () => {
  const fenced = renderMarkdown("```tex\n\\[\nx^2\n\\]\n```");
  assert.ok(!fenced.includes("katex-display"));
  assert.match(fenced, /x\^2/);

  const inlineCode = renderMarkdown("行内代码 `\\(x^2\\)` 不渲染公式");
  assert.ok(!inlineCode.includes('class="katex"'));
  assert.match(inlineCode, /<code>/);
});

test("code blocks get syntax highlighting while unknown languages stay readable", () => {
  const highlighted = renderMarkdown("```js\nconst total = items.length;\n```");
  assert.match(highlighted, /class="hljs language-js"/);
  assert.match(highlighted, /hljs-keyword/);
  assert.match(highlighted, /hljs-property/);

  const unknown = renderMarkdown("```no-such-language\nplain text\n```");
  assert.match(unknown, /<code/);
  assert.match(unknown, /plain text/);

  const bare = renderMarkdown("```\nno language\n```");
  assert.match(bare, /no language/);
});
