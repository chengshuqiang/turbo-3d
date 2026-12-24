---
skill: element-plus
title: useZIndex
category: 组合式工具（内部导出，谨慎使用）
names: [useZIndex]
summary: 内部组合式函数，为自研浮层取递增 z-index，与库内弹层共享层级分配
---

# `useZIndex`

> Element Plus（element-plus）· 分类：组合式工具（内部导出，谨慎使用） · [返回目录](../index.md)

## 用途

为自研浮层（自定义下拉、提示气泡、预览层）分配一个与 Element Plus 弹层共享的递增层级，保证后打开的元素盖住先打开的，并跟随 `ConfigProvider` 的 `z-index` 基数。避免手写 `9999` 与库内 `Dialog` / `Select` 浮层互相压制。

## 何时使用 / 何时不用

- 用：自研浮层需要与 `Dialog`、`Select`、`Tooltip` 正确叠放。
- 用：需要在打开时动态取层级，关闭时无需归还。
- 用：应用整体调高了 `ConfigProvider` 的 `z-index` 基数，自研层要跟着变。
- 不用：静态布局层级（页头、侧栏），用普通 CSS `z-index`。
- 不用：只是想盖住某个元素，直接调整 DOM 顺序更简单。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值         | 默认值或注意事项                     |
| ------------------ | ------------------ | ------------------------------------ |
| `useZIndex()`      | 返回层级相关能力   | 必须在 `setup` 中调用                |
| `nextZIndex()`     | 取下一个层级值     | 每次调用都会递增，只在打开浮层时调用 |
| `initialZIndex`    | 初始基数           | 跟随 `ConfigProvider` 的 `z-index`   |
| `currentZIndex`    | 当前已分配到的层级 | 只读参考，用于调试                   |
| 返回值结构         | 以安装版本为准     | 属于内部导出，签名可能调整           |

## 使用规范

1. 只在打开浮层的那一刻调用 `nextZIndex()`，不要在 `computed` 或渲染函数里反复调用，层级会一路飙升。
2. 关闭浮层时不需要「归还」层级，下次打开重新取即可。
3. 禁止写死 `z-index: 9999`，会与库内弹层（Dialog / Drawer / MessageBox）打架。
4. 多个自研浮层嵌套时按「后打开=更高」的顺序取层级，保证父层在下。
5. 全局基数由 `ConfigProvider` 的 `z-index` 统一规划，自研层必须使用同一套基数。
6. 属于内部导出，升级前要回归自研浮层的叠放顺序。

## 反例

```vue
<!-- 错误：在 computed 中调用 nextZIndex，每次重渲染都递增，层级迅速失控 -->
<script setup lang="ts">
const { nextZIndex } = useZIndex()
const style = computed(() => ({ zIndex: nextZIndex() }))
</script>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { useZIndex } from 'element-plus'

const { nextZIndex } = useZIndex()
const visible = ref(false)
const zIndex = ref(0)

// 只在打开时取一次层级
function open() {
  zIndex.value = nextZIndex()
  visible.value = true
}

function close() {
  visible.value = false
}
</script>

<template>
  <el-button @click="open">打开自研浮层</el-button>
  <div v-if="visible" class="my-popper" :style="{ zIndex }" role="dialog" @keydown.esc="close">
    <p>浮层内容</p>
    <el-button size="small" @click="close">关闭</el-button>
  </div>
</template>
```
