---
skill: element-plus
title: useNamespace
category: 组合式工具（内部导出，谨慎使用）
names: [useNamespace]
summary: 内部组合式函数，按 BEM 生成类名与 CSS 变量名，保证与库内命名空间一致
---

# `useNamespace`

> Element Plus（element-plus）· 分类：组合式工具（内部导出，谨慎使用） · [返回目录](../index.md)

## 用途

根据 `ConfigProvider` 的 `namespace`（默认 `el`）生成符合 BEM 规范的类名与 CSS 变量名，让自研组件的样式与 Element Plus 共享同一套命名空间与主题变量，切换前缀时自动跟随。

## 何时使用 / 何时不用

- 用：自研组件的 DOM 需要 `el-` 前缀类名（如 `el-my-panel__title`）。
- 用：需要生成主题变量名（`--el-my-panel-bg-color`）以便主题覆盖。
- 用：微前端下多份 Element Plus 需要不同 `namespace` 隔离。
- 不用：业务页面写样式，直接用项目自己的类名体系。
- 不用：只是想改主题色，直接覆写 `--el-color-primary` 即可。

## 关键 API

| 属性 / 事件 / 插槽                           | 说明与取值         | 默认值或注意事项                    |
| -------------------------------------------- | ------------------ | ----------------------------------- |
| `useNamespace(block?)`                       | 传入组件 block 名  | 不传时返回命名空间工具本身          |
| `b()` / `b(modifier?)`                       | 生成块级类名       | 如 `el-my-panel--small`             |
| `e(element)`                                 | 生成元素类名       | 如 `el-my-panel__title`             |
| `m(modifier)`                                | 生成修饰符类名     | 常与状态叠加使用                    |
| `be(block, element)` / `em(...)` / `bm(...)` | 组合生成           | 跨块引用时使用                      |
| `cssVar(...)`                                | 生成 CSS 变量名    | 如 `--el-my-panel-color`            |
| `namespace`                                  | 当前命名空间字符串 | 默认 `el`，随 `ConfigProvider` 变化 |

## 使用规范

1. `block` 传组件语义名，不要自己带 `el-` 前缀，否则会生成 `el-el-xxx`。
2. 所有类名都通过 `b` / `e` / `m` 生成，禁止在模板里手写 `el-` 字符串，改命名空间时会失效。
3. CSS 变量统一用 `cssVar` 生成，样式文件里的变量名要与之一致，否则主题覆盖不生效。
4. 只用于组件自身的结构样式，不要用它生成业务语义类名（如 `is-important`）。
5. 属于内部导出，方法集合可能随版本增删，升级前回归自研组件。
6. 自研组件样式作用域建议用 `:deep()` 或独立前缀，避免与库内同名类冲突。

## 反例

```vue
<!-- 错误：手写 el- 前缀类名，改 namespace 后类名与样式全部失配 -->
<template>
  <div class="el-my-panel">
    <span class="el-my-panel__title">标题</span>
  </div>
</template>
```

## 示例

```vue
<script setup lang="ts">
import { useNamespace } from 'element-plus'

// block 名不带 el- 前缀
const ns = useNamespace('my-panel')

const rootClass = ns.b()
const titleClass = ns.e('title')
const sizeClass = ns.m('small')
// 生成 CSS 变量名：--el-my-panel-bg-color
const bgVar = ns.cssVar('bg-color')
</script>

<template>
  <div :class="[rootClass, sizeClass]">
    <span :class="titleClass">标题</span>
  </div>
</template>

<style scoped>
/* 变量名与 cssVar 生成结果一致 */
.el-my-panel {
  background: var(--el-my-panel-bg-color, #fff);
}
</style>
```
