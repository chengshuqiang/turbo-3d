---
skill: vueuse
title: useVirtualList
category: Component 组件
names: [useVirtualList]
summary: 只渲染可视区域内的列表项，用固定或函数式行高支撑万级长列表滚动
---

# `useVirtualList`

> VueUse（vueuse）· 分类：Component 组件
> 返回目录：[index.md](../index.md)

## 用途

把长列表的渲染数量限制在可视区附近，只渲染可见项加少量缓冲，其余用上下空白占位撑起滚动高度。返回 `list`（当前应渲染的项）、`containerProps` 与 `wrapperProps`，直接展开到模板的两层容器上即可。用于日志、消息流、数据表格等上千条以上数据。

## 何时使用 / 何时不用

- 用：列表项数量过千，直接渲染会卡顿或崩溃。
- 用：行高固定或可估算（表格、列表）。
- 用：需要保持滚动位置（如聊天记录回滚）。
- 不用：列表只有几十上百条，虚拟化带来的复杂度不值得。
- 不用：需要瀑布流/不等高且高度无法提前测量，改用专门的虚拟滚动库。
- 不用：需要无限加载但每次数据量很小，`useInfiniteScroll` 更简单。

## 签名与返回值

```ts
const { list, containerProps, wrapperProps, scrollTo } = useVirtualList(source, options?)
```

| 参数 / 选项          | 类型                                  | 说明与默认值                      |
| -------------------- | ------------------------------------- | --------------------------------- |
| `source`             | `MaybeRef<T[]>`                       | 原始数据数组                      |
| `options.itemHeight` | `number \| (index: number) => number` | 行高，默认 `30`（像素）           |
| `options.overscan`   | `number`                              | 可视区外额外渲染的项数，默认 `10` |
| `options.container`  | `MaybeElementRef`                     | 自定义滚动容器，不传则用内部容器  |

返回 `list`（`Ref<{ index, data }[]>`，当前应渲染的数据）、`containerProps` / `wrapperProps`（需分别 `v-bind` 到外层与内层元素）、`scrollTo(index)`。

## 使用规范

1. 两层容器必须都 `v-bind` 上对应的 props：外层负责 `overflow: auto`，内层负责撑高与位移，少一层就会出现滚动错乱。
2. 行高必须准确，写小了会重叠、写大了会留白；行高可变的场景要用函数式 `itemHeight` 并保证同一 index 的返回稳定。
3. 渲染项使用 `item.index` 做 `key`，不要用数组下标位置，否则滚动时组件状态错位。
4. 渲染的是原始数据的引用，列表数据变化要用新数组赋值（`list.value = [...]`），原地 `push` 可能导致高度计算不更新。
5. `overscan` 越大滚动越平滑但渲染越多，移动端建议保持默认或更小。
6. 需要在滚动后定位某条（未读数跳转）用 `scrollTo(index)`，不要直接操作 `scrollTop`。
7. 列表项内部有异步内容（图片）会改变实际高度，必须预留固定高度，否则滚动跳跃。
8. SSR 安全：虚拟化依赖容器高度，服务端无法计算，首屏建议渲染骨架或直接输出前 N 条。

## 反例

```vue
<template>
  <!-- 错误：只绑了外层，内层没有 wrapperProps，滚动位置错乱 -->
  <div v-bind="containerProps">
    <div v-for="item in list" :key="item.index">{{ item.data }}</div>
  </div>

  <!-- 错误：用位置下标做 key，滚动后行内输入框状态串位 -->
  <div v-for="(item, i) in list" :key="i">{{ item.data }}</div>
</template>
```

## 示例

```vue
<script setup lang="ts">
import { useVirtualList } from '@vueuse/core'
import { ref } from 'vue'

interface Log {
  id: number
  time: string
  text: string
}

// 万级日志数据
const logs = ref<Log[]>(
  Array.from({ length: 20000 }, (_, i) => ({ id: i, time: `12:00:${i % 60}`, text: `日志 ${i}` })),
)

const { list, containerProps, wrapperProps, scrollTo } = useVirtualList(logs, {
  itemHeight: 32, // 行高固定，保证滚动精准
  overscan: 8,
})

// 跳转到最新一条
function toLatest() {
  scrollTo(logs.value.length - 1)
}
</script>

<template>
  <button @click="toLatest">跳到最新</button>

  <div v-bind="containerProps" class="viewport">
    <div v-bind="wrapperProps">
      <!-- key 用真实 index，保证滚动过程中组件实例正确复用 -->
      <div v-for="item in list" :key="item.index" class="row">
        <span>{{ item.data.time }}</span>
        <span>{{ item.data.text }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.viewport {
  height: 400px;
  overflow: auto;
}
.row {
  height: 32px;
  display: flex;
  gap: 8px;
  align-items: center;
}
</style>
```
