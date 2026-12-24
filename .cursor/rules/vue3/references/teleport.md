---
skill: vue3
title: Teleport
category: 内置组件
names: [Teleport]
summary: 把子树渲染到其他 DOM 位置，用于弹层规避层级与裁剪问题
---

# `Teleport`

> 返回目录：[index.md](../index.md)

## 用途

把组件的某段模板渲染到指定 DOM 容器中，逻辑上仍属于当前组件树。
属于内置组件，解决弹窗被父级 `overflow: hidden`、`z-index` 层叠上下文裁剪的问题。

## 何时使用 / 何时不用

- 用：Modal、Drawer、Popover、Toast 需要脱离父级层叠上下文。
- 用：下拉菜单、日期选择器需要显示在滚动容器之外。
- 用：需要把内容渲染到 `body` 或指定浮层容器统一管理。
- 不用：只是想让层级更高，调 `z-index` 与定位更简单。
- 不用：SSR 首屏必须直出的内容，传送会增加 hydration 处理成本。

## 签名与返回值

```vue
<Teleport to="body" :disabled="isInline" defer>
  <div class="modal">...</div>
</Teleport>
```

无返回值；`to` 指定的容器必须在挂载时已存在于文档中，否则会报错。

| 参数 / 选项 | 类型                    | 说明与默认值                                         |
| ----------- | ----------------------- | ---------------------------------------------------- |
| `to`        | `string \| HTMLElement` | 目标选择器或元素，如 `body`、`#overlay`              |
| `disabled`  | `boolean`               | 为 `true` 时就地渲染，可用于响应式切换，默认 `false` |
| `defer`     | `boolean`               | Vue 3.5+ 延迟到挂载后再解析目标，默认 `false`        |

## 使用规范

1. 目标容器必须在挂载前存在，动态创建容器时改用 `defer` 或先创建后渲染。
2. 传送不改变组件层级，事件、`provide/inject`、`ref` 仍按原组件树工作。
3. 祖先存在 `transform`、`filter` 时 `fixed` 定位参照会变，需把弹层直接挂到 `body`。
4. 弹层关闭时用 `v-if` 卸载，避免残留 DOM 与监听，可配合 `Transition` 做动画。
5. SSR 会单独收集传送内容，两端 `to` 目标必须一致，否则触发 hydration 警告。
6. 弹层内需要焦点管理，打开时聚焦首个可交互元素，关闭时把焦点还给触发元素。

## 反例

```vue
<!-- 错误：目标容器由同级组件稍后创建，挂载时还不存在 -->
<Teleport to="#modal-root"><Modal /></Teleport>
<div id="modal-root"></div>

<!-- 错误：在祖先有 transform 的容器里用 fixed 定位弹层 -->
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

const open = ref(false)
</script>

<template>
  <button type="button" @click="open = true">打开弹窗</button>

  <!-- 传送到 body，脱离父级 overflow 与层叠上下文 -->
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="open" class="modal-mask" @click.self="open = false">
        <div class="modal" role="dialog" aria-modal="true">
          <slot />
          <button type="button" @click="open = false">关闭</button>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
```
