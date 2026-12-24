---
skill: vue3
title: useAttrs
category: 组合式：组件实例
names: [useAttrs]
summary: 读取未声明为 props 的透传属性，配合 inheritAttrs 手动绑定
---

# `useAttrs`

> 返回目录：[index.md](../index.md)

## 用途

返回组件接收到的、未被声明为 props 的全部属性，包括 `class`、`style`、事件监听。
属于组合式 API 中的组件实例工具，配合 `inheritAttrs: false` 决定透传属性最终落在哪个元素上。

## 何时使用 / 何时不用

- 用：包装组件需要把属性透传到内部的表单元素而不是根节点。
- 用：需要在透传前过滤或改写部分属性。
- 用：根节点是 `<Teleport>` 或 Fragment，自动继承会失效。
- 不用：属性已声明为 props，直接用 `props` 读取。
- 不用：想监听属性变化做副作用，`attrs` 不是响应式的，应改为监听具体 props。

## 签名与返回值

```ts
useAttrs(): Record<string, unknown>
```

返回属性对象，内容随每次渲染更新，但对象本身不是响应式的，不能用于 `watch` 依赖。

| 参数 / 选项 | 类型                      | 说明与默认值                        |
| ----------- | ------------------------- | ----------------------------------- |
| 入参        | 无                        | 无参数                              |
| 返回值      | `Record<string, unknown>` | 含 `class`、`style`、`onXxx` 等     |
| 前提        | —                         | 通常配合 `inheritAttrs: false` 使用 |

## 使用规范

1. 使用前必须设置 `inheritAttrs: false`，否则属性会同时落到根节点与内部元素。
2. `attrs` 不是响应式对象，`watch(attrs, ...)` 不会触发，需要监听具体 props。
3. `class` 与 `style` 在 `attrs` 中也是合并后的值，直接 `v-bind` 即可。
4. 事件监听以 `onXxx` 形式出现，透传后会自动绑定，不要手动再调用。
5. 只在 `setup` 中调用，返回值不要在模块作用域缓存，跨组件会串值。
6. TypeScript 中它是 `Record<string, unknown>`，需要具体结构时自行断言或收窄。

## 反例

```ts
// 错误：期望监听 attrs 变化，它不是响应式的
watch(attrs, () => sync()) // 永远不会触发

// 错误：没有设置 inheritAttrs: false，属性同时落在两个元素上
```

## 示例

```vue
<script setup lang="ts">
// 关闭自动继承，手动决定落点
defineOptions({ inheritAttrs: false })

const attrs = useAttrs()
</script>

<template>
  <label class="field">
    <span class="field__label"><slot name="label" /></span>
    <!-- 把透传属性交给内部 input，class/style 也会合并到这里 -->
    <input v-bind="attrs" class="field__input" />
  </label>
</template>
```
