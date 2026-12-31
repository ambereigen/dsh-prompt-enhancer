/**
 * Host half of the prompt enhancer.
 *
 * Exposes one package-private Remote method, `promptEnhance/enhance`, that takes
 * the current draft plus a slice of recent conversation and returns a
 * structured rewrite. The LLM call uses `ctx.llm.prepareCall` + `stream`.
 *
 * IMPORTANT: this module must NOT import `@deepseek-ai/dsh-llm` (or any other
 * DSH-internal package). Bundles installed outside the app archive resolve
 * bare imports against the profile's `node_modules`, which does not contain the
 * app.asar-internal packages; the shipped `@deepseek-ai/dsh-timeline` can
 * import them only because it lives inside the app archive. So the stream
 * chunks are assembled by hand: concatenating `text-delta` chunks yields the
 * complete text (the `block-end` carries the same full block).
 *
 * @module @ambereigen/dsh-prompt-enhancer
 */

/** Key under which the Typert protocol stores Remote method markers on a prototype. */
const REMOTE_METHOD_DESCRIPTOR = '@deepseek-ai/dsh-typert-protocol/remote-methods'

/**
 * The system prompt that turns a raw draft into a structured rewrite.
 * Kept in the host so it survives client reloads; tune the wording without
 * changing the mechanism.
 */
const ENHANCE_SYSTEM_PROMPT = [
  '你是提示词改写助手。把用户的一句（或一段）原始需求，改写成更清晰、更结构化、更容易被模型准确执行的指令。',
  '',
  '必须遵守：',
  '1. 保持用户原意，不编造用户没提的要求；',
  '2. 结合「对话上下文」补全用户可能遗漏但必要的维度；',
  '3. 输出结构固定为四个小节：目标、约束与边界、可验证的完成标准、上下文假设；',
  '4. 直接输出改写后的指令正文，不要任何解释、前缀、或"以下是改写"之类的客套；',
  '5. 用与用户输入相同的语言回答。',
].join('\n')

/** Build the user-side content handed to the model. */
function buildQuestion(draft, history) {
  const parts = []
  if (history && history.trim()) {
    parts.push('对话上下文（最近几轮，仅用于理解背景，不要复述）：')
    parts.push(history.trim())
    parts.push('')
  }
  parts.push('待增强的原始提示词：')
  parts.push(draft.trim())
  return parts.join('\n')
}

/**
 * The enhance service, registered under `promptEnhance` and carrying a
 * `typertRemote` binding plus a direct Remote marker for `enhance`.
 */
class PromptEnhanceService {
  constructor(ctx) {
    this.ctx = ctx
    this.typertRemote = Object.freeze({
      service: this,
      serviceKey: 'promptEnhance',
      namespace: 'promptEnhance',
    })
  }

  /**
   * Rewrite a draft into a structured prompt.
   * @param {string} raw - JSON-encoded `{ provider?, model?, draft, history? }`.
   * @returns {Promise<string>} the rewritten prompt text.
   */
  async enhance(raw) {
    const request = typeof raw === 'string' ? JSON.parse(raw) : raw
    const draft = String(request?.draft ?? '').trim()
    if (!draft) throw new Error('draft is empty')

    const selection = this.ctx.get('agentDefaultModel')?.currentSelection?.()
    const provider = request?.provider || selection?.provider
    const model = request?.model || selection?.model
    if (!provider || !model) {
      throw new Error('prompt enhancer needs a model; neither the client nor the default selection supplied one')
    }

    const signal = new AbortController().signal
    const question = buildQuestion(draft, request?.history ?? '')

    // Follow the timeline call shape: prepareCall resolves adapter defaults,
    // then stream with the resolved config and assemble the text blocks.
    const llm = this.ctx.get('llm')
    if (!llm) throw new Error('prompt enhancer: llm service unavailable')
    const prepared = await llm.prepareCall(
      { provider, model },
      signal,
      (_controls, info) => ({ maxTokens: info.defaultMaxTokens ?? 2048 }),
    )
    const resolved = {
      system: ENHANCE_SYSTEM_PROMPT,
      messages: [{ role: 'user', content: [{ type: 'text', text: question }] }],
      ...prepared.config,
    }

    // Assemble the response by hand: text-delta chunks concatenate to the full
    // text (block-end repeats it), and finish closes the stream.
    let text = ''
    let finished = false
    for await (const chunk of prepared.stream({ ...resolved, signal })) {
      if (finished) throw new Error('enhancer emitted data after its terminal finish')
      if (chunk.type === 'text-delta') {
        text += chunk.text
      } else if (chunk.type === 'reasoning-delta') {
        // Ignore reasoning; the model's final answer is the text-delta stream.
      } else if (chunk.type === 'tool-call-delta' || (chunk.type === 'block-start' && chunk.blockType === 'tool-call')) {
        throw new Error('enhancer cannot call tools')
      } else if (chunk.type === 'finish') {
        finished = true
      }
    }
    if (!finished) throw new Error('enhancer did not finish normally')
    text = text.trim()
    if (!text) throw new Error('enhancer returned empty text')
    return text
  }
}

Object.defineProperty(PromptEnhanceService.prototype, REMOTE_METHOD_DESCRIPTOR, {
  configurable: true,
  value: Object.freeze({
    version: 1,
    methods: Object.freeze([
      Object.freeze({ method: 'enhance', invocation: Object.freeze({ kind: 'direct' }) }),
    ]),
  }),
})

/**
 * Register the enhance service for the Host composition.
 *
 * Deliberately declares no `inject` dependencies. A bundle whose host half
 * fails to activate gets no fiber, and `ClientModuleRegistry.processOne` then
 * skips its `dsh.client` declaration entirely — which is why a hard `inject`
 * dependency can make the whole client half disappear. Services are looked up
 * lazily through `ctx.get(...)` at call time instead, so the host half always
 * activates.
 */
export function apply(ctx) {
  ctx.provide('promptEnhance', new PromptEnhanceService(ctx))
}
