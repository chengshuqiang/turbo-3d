---
skill: vueuse
title: useTemplateRefsList
category: Component 组件
names: [useTemplateRefsList, templateRef, useCurrentElement]
summary: 收集动态列表中的模板引用，或用字符串引用与当前组件根元素取 DOM
---

# `useTemplateRefsList` / `templateRef` / `useCurrentElement`

> VueUse（vueuse）· 分类：Component 组件
> 返回目录：[index.md](../index.md)

## 用途

`useTemplateRefsList` 返回一个可直接写在 `v-for` 里的 `ref` 函数，自动把每个渲染出来的元素收进数组（用于批量操作 DOM、逐项测量）。`templateRef` 通过字符串取模板引用，`useCurrentElement` 取当前组件根元素（多根节点时不可靠）。

## 何时使用 / 何时不用

- 用：`v-for` 列表每项都需要 DOM 引用（聚焦、测量、滚动到某行）。
- 用：需要在 `<script setup>` 之外的工具函数里取某个模板引用。
- 用：需要不通过模板直接拿到组件根元素做定位。
- 不用：只需要一个元素的引用，`useTemplateRef('name')`（Vue 3.5+）或 `ref` 即可。
- 不用：需要操作列表项的数据而非 DOM，直接改数组更合适。
- 不用：组件是多根节点，`useCurrentElement` 会返回不明确的节点，改用显式 `ref`。

## 签名与返回值

```ts
const items = useTemplateRefsList<HTMLElement>()
const el = templateRef('header')
const root = useCurrentElement()
```

| 参数 / 选项             | 类型         | 说明与默认值                                         |
| ----------------------- | ------------ | ---------------------------------------------------- |
| `useTemplateRefsList()` | 泛型元素类型 | 返回可直接绑定的 ref 函数，元素按渲染顺序入列        |
| `templateRef(name)`     | `string`     | 按模板中的 `ref="name"` 取元素或组件实例             |
| `useCurrentElement()`   | 无参         | 当前组件根元素，返回 `Ref<HTMLElement \| undefined>` |

`useTemplateRefsList` 返回 `Ref<T[]>` 形态的引用函数（数组随渲染增删自动维护）；`templateRef` 与 `useCurrentElement` 返回元素 ref，未挂载时为 `undefined`。

## 使用规范

1. 数组顺序取决于渲染顺序，列表重排或 `v-if` 移除后要重新索引，不能把旧下标当稳定标识。
2. 元素增删是异步的（下一帧才稳定），在 `nextTick()` 之后读取数组才准确。
3. 绑定写法是 `:ref="items"`（传引用函数本身），写成 `:ref="items[i]"` 或加括号都会失效。
4. 每次用 `useTemplateRefsList` 创建的对象不要复用给多个 `v-for`，否则数组混在一起。
5. `templateRef` 依赖字符串名称，重命名容易漏改且不报错，SFC 内优先用编译期可校验的 `useTemplateRef`。
6. `useCurrentElement` 在组件根为 `Fragment`（多根）或 `Teleport` 时返回的不是你期望的节点。
7. SSR 安全：三者都依赖已挂载的 DOM，服务端恒为 `undefined` / 空数组，不要用于首屏计算。
8. 逐个元素测量或加监听在长列表中开销大，优先在容器上做一次代理。

## 反例

```vue
<script setup lang="ts">
const rows = useTemplateRefsList<HTMLElement>()
</script>

<template>
  <!-- 错误：加括号调用，返回 undefined，数组永远为空 -->
  <div v-for="r in list" :key="r.id" :ref="rows()" />
</template>
```

```ts
// 错误：挂载前同步读取，数组还是空的
const items = useTemplateRefsList<HTMLElement>()
console.log(items.value.length) // 0
```

## 示例

```vue
<script setup lang="ts">
import { useTemplateRefsList } from '@vueuse/core'
import { nextTick } from 'vue'

interface Row {
  id: number
  label: string
}
const rows = defineModel<Row[]>({ default: [] })

// 收集每个列表项的 DOM 引用
const itemEls = useTemplateRefsList<HTMLLIElement>()

async function focusRow(index: number) {
  await nextTick() // 等渲染完成后再访问
  itemEls.value[index]?.focus()
}

async function scrollToLast() {
  await nextTick()
  const last = itemEls.value.at(-1) // 用 at(-1) 而非假设下标稳定
  last?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
}
</script>

<template>
  <ul>
    <li
      v-for="(row, index) in rows"
      :key="row.id"
      :ref="itemEls"
      tabindex="0"
      @click="focusRow(index)"
    >
      {{ row.label }}
    </li>
  </ul>
  <button @click="scrollToLast">跳到最后一顶</button>
</template>
```
