---
skill: vue3
title: Transition
category: 内置组件
names: [Transition]
summary: 为单个元素或组件提供进入离开过渡，支持 CSS 类与 JS 钩子
---

# `Transition`

> 返回目录：[index.md](../index.md)

## 用途

在元素或组件插入、更新、移除时自动应用过渡类名或 JS 钩子，实现进场与离场动画。
属于内置组件，与 `v-if`、`v-show`、动态组件配合，一次只能包裹一个直接子节点。

## 何时使用 / 何时不用

- 用：弹窗、抽屉、提示条的显隐动画。
- 用：路由切换时页面级淡入淡出。
- 用：手风琴、折叠面板的高度过渡。
- 不用：多个元素或列表项需要动画，用 `TransitionGroup`。
- 不用：只是改变样式状态（如 hover），直接写 CSS `transition`。

## 签名与返回值

```vue
<Transition name="fade" :duration="200" mode="out-in" appear>
  <div v-if="open" key="content">内容</div>
</Transition>
```

无返回值；子节点切换时会依次获得 `enter-from`、`enter-active`、`enter-to` 等类名。

| 参数 / 选项 | 类型                                                | 说明与默认值                                             |
| ----------- | --------------------------------------------------- | -------------------------------------------------------- |
| `name`      | `string`                                            | 过渡类名前缀，默认 `v`，建议显式指定                     |
| `mode`      | `'in-out' \| 'out-in'`                              | 控制同时进出还是先后执行，默认同时                       |
| `appear`    | `boolean`                                           | 初始渲染是否执行过渡，默认 `false`                       |
| `duration`  | `number \| { enter: number; leave: number }`        | 显式指定时长（毫秒），用于 JS 钩子场景                   |
| `css`       | `boolean`                                           | 是否应用 CSS 过渡类，默认 `true`，纯 JS 动画时置 `false` |
| 事件        | `@before-enter`、`@enter`、`@after-enter`、`@leave` | JS 钩子，需调用 `done` 或设置 `duration`                 |

## 使用规范

1. 只包裹单个直接子节点，多个并列元素需要分支并给不同 `key`。
2. 必须显式设置 `name`，依赖默认 `v-` 前缀会让样式难以搜索与复用。
3. `mode="out-in"` 用于同一位置的内容切换，避免进出元素重叠跳动。
4. 使用 JS 钩子时必须调用 `done()` 或声明 `:duration`，否则离开动画挂起、元素不销毁。
5. `v-show` 只触发 CSS 过渡，不会触发 JS 钩子中的挂载逻辑。
6. 与 `Teleport` 组合时把 `Transition` 放在 `Teleport` 内部。`Transition` 与 `TransitionGroup` 的过渡类必须覆盖实际变化属性，避免 `transition: all`。

## 反例

```vue
<!-- 错误：同时包裹两个并列元素，Transition 只接受单个子节点 -->
<Transition name="fade">
  <div v-if="a">A</div>
  <div v-else>B</div>
</Transition>
<!-- 错误：JS 钩子没有调用 done，离开动画卡住，元素无法移除 -->
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

const open = ref(false)
const show = ref(true)
</script>

<template>
  <!-- 单个子节点 + v-if，mode 避免进出重叠 -->
  <Transition name="fade" mode="out-in" appear>
    <p v-if="open" key="tip" class="tip">已保存</p>
    <p v-else key="empty" class="tip">暂无内容</p>
  </Transition>

  <!-- JS 钩子：显式调用 done 或给 duration -->
  <Transition
    name="slide"
    :css="false"
    :duration="240"
    @enter="(el, done) => slideIn(el, done)"
    @leave="(el, done) => slideOut(el, done)"
  >
    <div v-if="show" class="panel">面板</div>
  </Transition>
</template>
```
