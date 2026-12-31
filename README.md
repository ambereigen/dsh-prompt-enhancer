# Prompt Enhancer · 提示词增强

> One-click prompt enhancement for the DeepSeek Harness composer. · 在 DSH 输入框一键增强提示词。

**Prompt Enhancer（提示词增强）** 是一个 DeepSeek Harness（DSH）输入框插件：在输入框右侧加一个 ✨ **增强** 按钮，一键把当前草稿结合最近对话改写成结构化指令（目标、约束与边界、可验证的完成标准、上下文假设），让模型更准确地理解你的意图，并把结果回填到输入框供你确认后发送或继续修改，不会覆盖你的原始表达。

Prompt Enhancer is a DeepSeek Harness (DSH) composer plugin that adds an ✨ **Enhance** button to the input box. It rewrites your draft together with recent conversation into a structured instruction — **goal, constraints & boundaries, verifiable completion criteria, and context assumptions** — then fills the result back for review.

## Features

- **One click**: an ✨ Enhance button sits in the composer tool row, just before Send.
- **Context-aware**: folds the current draft and recent conversation into the rewrite.
- **Structured output**: goal, constraints, verifiable completion criteria, and context assumptions.
- **Non-destructive**: fills the result back for review — it never overwrites your words without showing the result first.
- **Safe fallback**: if the model call is unavailable, it still produces a structured skeleton.
- **Empty-input guard**: the button is disabled while the draft is empty.

## Installation

This is a DeepSeek Harness bundle. Install it from the repository root:

```sh
# 在 DSH 中：Plugins → Discover（把本仓库加为 market 索引源），
# 或 Plugins → Add plugin → 本目录。
# In the DSH app: Plugins → Discover (add this repository as a market index),
# or Plugins → Add plugin → this directory.
```

Requires DSH `^0.4.0-rc.1`.

## Usage

1. Type a rough prompt. （输入一句原始需求。）
2. Click ✨ **Enhance / 增强**（输入框为空时按钮置灰）。
3. Review and send, or edit further. （确认后发送或继续修改。）

## How it works

- **Host half**（`index.js`）exposes a `promptEnhance/enhance` Remote that calls the configured default model with a fixed system prompt, rewriting the draft (and recent conversation) into four sections.
- **Client half**（`client.js`）registers the button in `conversation.input.right`, reads the draft through `useInput`, and writes the result back through `inputActions.setDraft`.

## License

[MIT](LICENSE)
