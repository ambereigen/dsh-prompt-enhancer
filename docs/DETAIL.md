# Prompt Enhancer · 提示词增强

One-click prompt enhancement in the DSH composer.

在 DSH 输入框一键增强提示词。

## What it does · 功能

When you have a rough idea typed in the input box, click the ✨ **Enhance** button
and the draft is rewritten — together with the recent conversation — into a
structured instruction:

当你在输入框里只有一句模糊的想法时，点击 ✨ **增强** 按钮，草稿会连同最近对话一起被改写为结构化指令：

- **Goal · 目标** — the clarified intent.
- **Constraints & boundaries · 约束与边界** — limits you may have left implicit.
- **Verifiable completion criteria · 可验证的完成标准** — how you will know it is done.
- **Context assumptions · 上下文假设** — what the rewrite assumes about the session.

The result fills back into the input box so you can review and send it.

改写结果会回填到输入框，供你确认后发送。

## How to use · 用法

1. Type a rough prompt.
2. Click ✨ **Enhance / 增强** (the button is disabled while the box is empty).
3. Review the structured result, then send or edit.

1. 输入一句原始需求。
2. 点击 ✨ **增强**（输入框为空时按钮置灰）。
3. 确认结构化结果后发送或继续修改。

## Notes · 说明

- The rewrite uses the configured default model and the current draft plus
  recent conversation. It does not send your workspace files.
- 改写使用配置的默认模型，并结合当前草稿与最近对话；不会读取你的工作区文件。
