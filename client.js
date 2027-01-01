/**
 * Browser half of the prompt enhancer.
 *
 * Registers one compact control in `conversation.input.right` (the composer
 * tool row, just before Send). Clicking it reads the current draft, asks the
 * Host `promptEnhance/enhance` Remote for a structured rewrite, and writes the
 * result back through `inputActions.setDraft`.
 *
 * The slot injects `useInput` (an `InputState` snapshot selector hook, whose
 * `draft` field is the editor text) and `inputActions` (whose `setDraft(text)`
 * replaces the whole draft). Both are standard props of this slot, so the
 * component receives them without extra wiring.
 */
window.__ModuleLoader__.load({
  id: '@ambereigen/dsh-prompt-enhancer',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const PACKAGE = '@ambereigen/dsh-prompt-enhancer'

    /** Locale namespace under which the enhance control registers its labels. */
    const NS = 'dsh-prompt-enhancer'

    /**
     * Button-label dictionaries for the two baseline locales only (zh / en);
     * other languages are intentionally left unmapped.
     */
    const DICT = {
      zh: {
        enhance: '增强',
        enhancing: '增强中…',
      },
      en: {
        enhance: 'Enhance',
        enhancing: 'Enhancing…',
      },
    }

    /** Pass-through codec: the enhanced prompt is a plain string. */
    function stringCodec() {
      return { mode: 'strict', typeSymbol: 'string', create: () => ({ parse: value => value }) }
    }

    /**
     * The Remote contribution describing the Host's `promptEnhance/enhance`.
     *
     * The parameter descriptor must be a valid `InvocationParameterDescriptor`
     * (`name`, `wire`, `source`, `codec`); `$mount` rejects any parameter whose
     * `codec.mode` is not `"strict"`. The `wire` must equal the Host method's
     * source parameter name — the Host's SRC fallback derives `wire` from the
     * method signature (`enhance(raw)` → `raw`) and maps `args[wire]` back to
     * that positional argument.
     */
    const REMOTE = {
      package: PACKAGE,
      descriptors: [{
        id: `${PACKAGE}#promptEnhance/enhance`,
        service: 'promptEnhance',
        namespace: 'promptEnhance',
        method: 'enhance',
        invocation: { kind: 'direct' },
        parameters: [{
          name: 'raw',
          wire: 'raw',
          source: 'json',
          codec: stringCodec(),
        }],
        result: stringCodec(),
      }],
    }

    const CSS = [
      '.dpe-button{display:inline-flex;align-items:center;gap:4px;border:1px solid var(--dsw-alias-border-l1);' +
        'background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);border-radius:8px;' +
        'padding:4px 8px;font-size:12px;line-height:1;cursor:pointer}',
      '.dpe-button:hover:not(:disabled){border-color:var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary)}',
      '.dpe-button:disabled{opacity:.5;cursor:default}',
      '.dpe-notice{margin-left:6px;font-size:11px;color:var(--dsw-alias-label-secondary)}',
      '.dpe-notice-error{color:var(--dsw-alias-state-error-primary)}',
    ].join('\n')

    /** Sparkle glyph for the enhance action. */
    function SparkIcon() {
      return h('svg', {
        width: 14, height: 14, viewBox: '0 0 16 16', 'aria-hidden': true,
        style: { display: 'block' },
      },
        h('path', {
          d: 'M8 1.5l1.4 3.6L13 6.5l-3.6 1.4L8 11.5 6.6 7.9 3 6.5l3.6-1.4z',
          fill: 'currentColor',
        }),
      )
    }

    /**
     * A tiny fallback used only when the Host Remote is unavailable, so the
     * control still demonstrates a real draft rewrite instead of doing nothing.
     */
    function localWrap(draft) {
      const trimmed = draft.trim()
      return [
        '目标：' + trimmed,
        '',
        '约束与边界：（补充：本次改动不得影响既有行为；未明确的部分先按最小实现处理）',
        '',
        '可验证的完成标准：（补充：改动后能复现验证，且反例能失败）',
        '',
        '上下文假设：（补充：沿用当前会话已确认的前提）',
      ].join('\n')
    }

    function EnhanceControl(props) {
      // `useInput` is a SnapshotSelectorHook: pass a selector, it returns the
      // selected value. `s => s` yields the whole InputState; `.draft` is the
      // editor text.
      const input = props.useInput((s) => s)
      const draft = (input && input.draft) || ''
      const [busy, setBusy] = React.useState(false)
      const [notice, setNotice] = React.useState(null)

      const empty = draft.trim().length === 0
      // `enhance` is supplied through the slot's `inject`; see registerUi.
      const run = props.enhance
      // `t` is the namespace-bound translate function; it reads the active
      // locale at call time and the slot re-renders on locale change.
      const t = props.t

      const onClick = React.useCallback(async () => {
        if (empty || busy) return
        setBusy(true)
        setNotice(null)
        try {
          const text = await run(draft)
          props.inputActions.setDraft(text)
          setNotice({ kind: 'ok', text: '已增强，可继续编辑' })
        } catch (error) {
          // Never leave the user with nothing: fall back to a local skeleton.
          setNotice({ kind: 'error', text: '增强不可用：' + String((error && error.message) || error) })
          props.inputActions.setDraft(localWrap(draft))
        } finally {
          setBusy(false)
        }
      }, [busy, draft, empty, run, props.inputActions])

      // Keep the notice short-lived so the toolbar does not accumulate text.
      React.useEffect(() => {
        if (!notice) return undefined
        const timer = setTimeout(() => setNotice(null), 6000)
        return () => clearTimeout(timer)
      }, [notice])

      return h(React.Fragment, null,
        h('style', null, CSS),
        h('button', {
          type: 'button',
          className: 'dpe-button',
          title: empty ? '先输入内容再增强' : '增强提示词（结合对话上下文）',
          'aria-label': 'Enhance prompt',
          disabled: empty || busy,
          onClick,
        },
          h(SparkIcon),
          h('span', null, busy ? t('enhancing') : t('enhance')),
        ),
        notice
          ? h('span', {
            className: 'dpe-notice' + (notice.kind === 'error' ? ' dpe-notice-error' : ''),
          }, notice.text)
          : null,
      )
    }

    /**
     * Register the control and build the Remote call.
     * @param gatedCtx - context that holds `remote:promptEnhance`, `slots` and `effect`.
     */
    function registerUi(gatedCtx, t) {
      const namespace = gatedCtx.get('remote:promptEnhance')

      /** Call the Host and unwrap its `{ ok, value }` envelope. */
      const enhance = async (draft) => {
        const payload = JSON.stringify({ draft })
        const result = await Promise.resolve(namespace.enhance(payload))
        if (!result || result.ok !== true) {
          throw new Error((result && result.error && result.error.message) || 'Remote call failed')
        }
        if (typeof result.value !== 'string' || !result.value.trim()) {
          throw new Error('Remote returned an empty rewrite')
        }
        return result.value
      }

      gatedCtx.slots.inject('conversation.input.right', () => gatedCtx.slots.register({
        name: 'conversation.input.right',
        id: 'prompt-enhancer',
        order: 10,
        locale: NS,
        inject: () => ({ enhance, t }),
      }, EnhanceControl))
    }

    return {
      inject: ['remote', 'slots', 'locale'],
      async apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, DICT), 'dsh-prompt-enhancer: dictionaries')
        const t = ctx.locale.bind(NS)
        const unmountRemote = await ctx.remote.$mount(REMOTE)
        const ui = ctx.inject(['remote:promptEnhance', 'slots'], (gatedCtx) => registerUi(gatedCtx, t))
        try {
          await ui
        } catch (error) {
          await ui.dispose()
          await unmountRemote()
          throw error
        }
        return async () => {
          await ui.dispose()
          await unmountRemote()
        }
      },
    }
  },
})
