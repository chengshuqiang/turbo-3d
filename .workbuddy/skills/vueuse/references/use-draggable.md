---
skill: vueuse
title: useDraggable
category: Elements 元素
names: [useDraggable, useDropZone]
summary: 让元素支持指针拖拽并输出坐标，或把区域变为文件拖放接收区
---

# `useDraggable` / `useDropZone`

> VueUse（vueuse）· 分类：Elements 元素
> 返回目录：[index.md](../index.md)

## 用途

`useDraggable` 让指定元素可被指针拖动，输出 `x` / `y` / `style` 与拖拽状态，用于可拖动面板、悬浮按钮。`useDropZone` 把区域变成文件拖放目标，输出 `isOverDropZone` 与拖入的文件列表，用于上传区。

## 何时使用 / 何时不用

- 用：需要自由拖动的悬浮窗、画布元素、调试面板。
- 用：需要限制拖动边界（`containerElement`）。
- 用：需要整块区域响应文件拖入并高亮。
- 不用：只需要拖动排序列表，改用 `useSortable`（`@vueuse/integrations`）或拖拽库。
- 不用：需要跨列表搬运数据的复杂 DnD，用 `vue-draggable-plus` 等专用库。
- 不用：只是拖拽上传文件，`<input type="file">` 已经足够。

## 签名与返回值

```ts
const { x, y, style, isDragging, pressed } = useDraggable(target, options?)
const { isOverDropZone, files } = useDropZone(target, onDrop?)
```

| 参数 / 选项                                            | 类型                       | 说明与默认值                               |
| ------------------------------------------------------ | -------------------------- | ------------------------------------------ |
| `target`                                               | `MaybeElementRef`          | 被拖动的元素（`useDropZone` 为接收区元素） |
| `options.initialValue`                                 | `{ x: number; y: number }` | 初始位置，默认 `{ x: 0, y: 0 }`            |
| `options.containerElement`                             | `MaybeElementRef`          | 限制拖动范围在容器内                       |
| `options.handle`                                       | `MaybeElementRef`          | 仅该子元素可发起拖动（如标题栏）           |
| `options.onMove` / `options.onStart` / `options.onEnd` | 回调                       | 拖动过程/开始/结束钩子                     |

`useDraggable` 返回 `x` / `y`（`Ref<number>`）、`style`（可直接绑定的字符串）、`isDragging` / `pressed`；`useDropZone` 返回 `isOverDropZone` 与 `files`。指针监听随组件卸载自动移除。

## 使用规范

1. `style` 已包含 `transform` 与 `position` 关键样式，直接 `:style="style"` 绑定，不要自己再拼一遍造成位置翻倍。
2. 不传 `containerElement` 时元素可被拖出屏幕且无法找回，浮动面板务必设边界。
3. 移动端触摸拖动需要 `touch-action: none`，否则会连带页面滚动，拖动卡顿。
4. 拖动对象的定位基准是初始布局位置，父元素 `position` 变化后会出现偏移，需重置 `x` / `y`。
5. `handle` 只作用于指针事件判定，被拖动元素仍应是 `target` 本身，否则 `style` 会应用到错误节点。
6. 拖拽状态（`isDragging`）用于加 `user-select: none`，避免拖动时选中文本。
7. `useDropZone` 必须 `preventDefault` 阻止默认行为，否则浏览器会直接打开拖入的文件。
8. SSR 安全：两者都依赖 `document` 事件，只在客户端使用；拖动位置持久化时注意首帧无坐标。

## 反例

```vue
<template>
  <!-- 错误：自己再叠加一次 translate，拖动速度翻倍 -->
  <div ref="panel" :style="{ ...style, transform: `translate(${x}px, ${y}px)` }" />

  <!-- 错误：没有 boundary，能被拖出可视区 -->
  <div ref="float" :style="style">浮动按钮</div>
</template>
```

## 示例

```vue
<script setup lang="ts">
import { useDraggable, useDropZone } from '@vueuse/core'
import { useTemplateRef } from 'vue'

const panelEl = useTemplateRef<HTMLDivElement>('panel')
const handleEl = useTemplateRef<HTMLDivElement>('handle')
const wrapEl = useTemplateRef<HTMLDivElement>('wrap')

// 只在标题栏拖动，且限制在容器内
const { x, y, style, isDragging } = useDraggable(panelEl, {
  handle: handleEl,
  containerElement: wrapEl,
  initialValue: { x: 40, y: 40 },
})

const dropEl = useTemplateRef<HTMLDivElement>('drop')
const { isOverDropZone, files } = useDropZone(dropEl, (fs) => {
  console.log(
    '拖入文件',
    fs?.map((f) => f.name),
  )
})
</script>

<template>
  <div ref="wrap" class="workspace">
    <div ref="panel" class="panel" :class="{ 'is-dragging': isDragging }" :style="style">
      <div ref="handle" class="panel__handle">拖动我</div>
      <p>({{ Math.round(x) }}, {{ Math.round(y) }})</p>
    </div>

    <div ref="drop" class="drop-zone" :class="{ 'is-over': isOverDropZone }">
      {{ isOverDropZone ? '松开以导入' : '把文件拖到这里' }}（{{ files?.length ?? 0 }}）
    </div>
  </div>
</template>

<style scoped>
.panel {
  position: fixed;
  touch-action: none;
}
.panel.is-dragging {
  user-select: none;
}
</style>
```
