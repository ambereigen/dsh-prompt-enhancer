# Prompt Enhancer · 提示词增强

> One-click prompt enhancement for the DeepSeek Harness composer.
> 在 DSH 输入框一键增强提示词。

Rewrites your current draft together with recent conversation into a structured instruction — **goal, constraints & boundaries, verifiable completion criteria, and context assumptions** — so the model understands your intent more accurately.

## Features

- **One click**: an ✨ **Enhance** button sits in the composer tool row, just before Send.
- **Context-aware**: folds the current draft and recent conversation into the rewrite.
- **Structured output**: goal, constraints, verifiable completion criteria, and context assumptions.
- **Non-destructive**: fills the result back into the input box for you to review and edit — it never overwrites your original words without showing the result first.
- **Safe fallback**: if the model call is unavailable, it still produces a structured skeleton instead of doing nothing.
- **Empty-input guard**: the button is disabled while the draft is empty.

## Installation

This is a [DeepSeek Harness (DSH)](https://github.com/deepseek-ai/deepseek-harness) bundle. Install it from the repository root:

```sh
# In the DSH app: Plugins → Discover (add this repository as a market index),
# or Plugins → Add plugin → this directory.
```

Requires DSH `^0.4.0-rc.1`.

## Usage

1. Type a rough prompt in the input box.
2. Click **✨ 增强 (Enhance)**.
3. The draft is rewritten into a structured instruction and filled back into the box.
4. Review and send, or edit further.

## How it works

- **Host half** (`index.js`) exposes a `promptEnhance/enhance` Remote that calls the configured default model with a fixed system prompt, rewriting the draft (and recent conversation) into four sections.
- **Client half** (`client.js`) registers the button in `conversation.input.right`, reads the draft through `useInput`, and writes the result back through `inputActions.setDraft`.

## License

[MIT](LICENSE)
