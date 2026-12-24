---
skill: vueuse
title: useEventListener
category: Browser 浏览器
names: [useEventListener]
summary: 统一注册 window、document 或元素事件并在组件卸载时自动解绑
---

# `useEventListener`

> VueUse（vueuse）· 分类：Browser 浏览器
> 返回目录：[index.md](../index.md)

## 用途

替代手写 `addEventListener` + `removeEventListener`：注册后随组件卸载自动解绑，`target` 可以是 `ref`、`window`、`document` 或元素，目标变化时自动迁移监听。所有 DOM 事件监听都该走它，避免漏写解绑。

## 何时使用 / 何时不用

- 用：监听 `window` 的 `resize` / `scroll` / `keydown`。
- 用：监听某个元素（`ref`）上的 `pointerdown`、`input`、`load`。
- 用：需要在监听建立时有明确 `passive` / `capture` 配置。
- 不用：Vue 模板事件（`@click`）能覆盖的交互，模板更直观。
- 不用：需要一次性或条件性触发，改用 `onClickOutside` / `whenever` 包裹。
- 不用：监听元素是否进入视口，用 `useIntersectionObserver`（它不需要事件）。

## 签名与返回值

```ts
const stop = useEventListener(target, 'keydown', handler, options?)
const stop2 = useEventListener('keydown', handler) // 省略 target 时默认 window
```

| 参数 / 选项       | 类型                                                        | 说明与默认值                               |
| ----------------- | ----------------------------------------------------------- | ------------------------------------------ |
| `target`          | `Window \| Document \| HTMLElement \| Ref \| () => Element` | 可省略，默认为 `window`                    |
| `event`           | `string`                                                    | 事件名，如 `'keydown'`、`'pointermove'`    |
| `listener`        | `(e) => void`                                               | 处理函数，第三参也可传数组批量绑定同名事件 |
| `options.passive` | `boolean`                                                   | 滚动/触摸类推荐 `true`，提升滚动性能       |
| `options.capture` | `boolean`                                                   | 是否捕获阶段，需要在冒泡前拦截时开启       |

返回 `stop()` 用于手动解绑；在组件或 `effectScope` 内会自动解绑，无需调用。

## 使用规范

1. `target` 传 `ref` 时元素未挂载前不会绑定，元素出现后自动绑定，不要手动 `onMounted` 里再绑一次。
2. `passive` 必须显式声明：`scroll` / `touchmove` / `wheel` 里若可能调用 `preventDefault()`，不可用 `passive: true`，否则无效且报错。
3. 处理函数引用变化时（`watch` 中动态生成）需保证稳定，否则每次渲染都重新绑定。
4. 组件外（路由守卫、store）调用返回的 `stop` 必须保存并调用，否则监听常驻。
5. 高频事件（`resize` / `scroll` / `pointermove`）内部套 `useDebounceFn` 或 `useThrottleFn`，别在回调里直接改布局。
6. 监听 `keydown` 时要判断 `event.target` 是否为输入框，避免劫持用户输入。
7. SSR 安全：`setup` 顶层调用时服务端没有 `window`，需保证在 `onMounted` 后或传具体元素 `ref`。
8. 同名事件注册多次会触发多次，组合逻辑里要注意是否重复调用。

## 反例

```ts
// 错误：passive 为 true 却调用 preventDefault，控制台报错且无效
useEventListener(window, 'touchmove', (e) => e.preventDefault(), { passive: true })

// 错误：组件外调用不保存 stop，页面切换后监听仍在
function setupHotkey() {
  useEventListener(window, 'keydown', onKey) // 没有卸载时机
}
```

## 示例

```vue
<script setup lang="ts">
import { useDebounceFn, useEventListener } from '@vueuse/core'
import { ref } from 'vue'

const dropdownOpen = ref(false)
const footerVisible = ref(false)

// 元素 ref 未挂载时不绑定，挂载后自动绑定
const footerEl = useTemplateRef<HTMLElement>('footer')

// 全局 Esc 关闭浮层，注意跳过输入态
useEventListener(window, 'keydown', (e: KeyboardEvent) => {
  if (e.key !== 'Escape') return
  const tag = (e.target as HTMLElement)?.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA') return
  dropdownOpen.value = false
})

// 滚动类监听用被动模式 + 防抖
useEventListener(
  window,
  'scroll',
  useDebounceFn(() => {
    footerVisible.value = window.scrollY > 600
  }, 100),
  { passive: true },
)

// 元素上的事件同样自动解绑
useEventListener(footerEl, 'mouseenter', () => console.log('进入页脚'))
</script>

<template>
  <div v-if="dropdownOpen" class="dropdown">浮层内容</div>
  <footer ref="footer">页脚</footer>
</template>
```
