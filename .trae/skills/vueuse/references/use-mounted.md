---
skill: vueuse
title: useMounted
category: Component 组件
names: [useMounted, useAttrs, useId]
summary: 判断组件是否已挂载、读取非 props 属性并生成跨端一致的稳定 id
---

# `useMounted` / `useAttrs` / `useId`

> VueUse（vueuse）· 分类：Component 组件
> 返回目录：[index.md](../index.md)

## 用途

`useMounted` 返回"是否已挂载"的布尔 ref，用来把依赖浏览器环境的渲染推迟到客户端，避免 SSR 水合不一致；`useAttrs` 读取未被 props 声明接收的属性（含 `class` / 事件透传），`useId` 生成服务端与客户端一致的稳定 id，用于 `label`/`for`、`aria-*` 关联。

## 何时使用 / 何时不用

- 用：只应在客户端渲染的内容（时间、随机数、客户端存储值）。
- 用：需要把 `attrs` 二次透传给内部元素（如根节点不是目标节点）。
- 用：需要给输入框生成唯一 id 做无障碍关联。
- 不用：仅为了消除水合警告而滥用，优先改造为两端一致的渲染。
- 不用：Vue 3.5+ 已内置 `useId`，优先用官方版本，VueUse 版本用于低版本兼容。
- 不用：需要判断"是否首次渲染"，用 `onMounted` 标记变量更直白。

## 签名与返回值

```ts
const isMounted = useMounted() // Ref<boolean>
const attrs = useAttrs() // 响应式 attrs 对象
const id = useId() // Ref<string>
```

| 参数 / 选项    | 类型 | 说明与默认值                                                 |
| -------------- | ---- | ------------------------------------------------------------ |
| `useMounted()` | 无参 | 返回 `Ref<boolean>`，初始 `false`，挂载后为 `true`           |
| `useAttrs()`   | 无参 | 返回 `attrs` 的响应式代理，等价 `getCurrentInstance().attrs` |
| `useId()`      | 无参 | 返回稳定的 `Ref<string>`，SSR 与客户端一致                   |

三者均在 `setup` 内调用；`useMounted` 无手动清理需求，`useAttrs` 是只读代理（写入无效）。

## 使用规范

1. `useMounted` 首帧为 `false`，服务端与客户端首帧一致，真正渲染差异内容要等它变 `true`，不能提前。
2. 用 `v-if="isMounted"` 会导致首屏空白与布局跳动，能用 CSS 占位或骨架屏就别靠它切结构。
3. `useAttrs` 只读，修改不会透传到父级；需要立即反映到 DOM 请用 `v-bind="$attrs"`。
4. `attrs` 中 `class` / `style` 是合并语义，手动透传时注意不要覆盖组件自身样式。
5. `useId` 生成的值带前缀（如 `v-0`），不要用于依赖固定格式的 CSS 选择器。
6. 多个 `useId` 调用会生成不同 id，需在同一个 `setup` 内保持引用稳定（不要每次渲染重新调用）。
7. SSR 安全：`useMounted` 本身就是为此设计；`useAttrs` 服务端可用；`useId` 依赖框架提供的稳定序号，必须保证服务端与客户端组件树一致。
8. 在 `computed` 内调用这些 composable 是错误的，它们依赖当前实例上下文，必须在 `setup` 顶层调用。

## 反例

```ts
// 错误：在 computed 里调用，拿不到实例上下文
const id = computed(() => useId().value)

// 错误：用挂载标记决定主内容渲染，首屏空白且 SEO 抓不到内容
const isMounted = useMounted()
// <Main v-if="isMounted" />
```

## 示例

```vue
<script setup lang="ts">
import { useAttrs, useId, useMounted } from '@vueuse/core'

const props = defineProps<{ label: string }>()
const attrs = useAttrs()

// 无障碍关联：服务端与客户端 id 一致
const inputId = useId()
const errId = useId()

const isMounted = useMounted()
// 仅"相对时间"这类必然不一致的内容延后渲染
const clientTime = ref('')

onMounted(() => {
  clientTime.value = new Date().toLocaleString()
})
</script>

<template>
  <div class="field" v-bind="attrs">
    <label :for="inputId">{{ props.label }}</label>
    <input :id="inputId" :aria-describedby="errId" />
    <p :id="errId" class="error">请填写此项</p>
    <span v-if="isMounted">{{ clientTime }}</span>
  </div>
</template>
```
