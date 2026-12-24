---
skill: vue3
title: TransitionGroup
category: 内置组件
names: [TransitionGroup]
summary: 为列表增删与排序提供进出场和位移动画，子项必须有唯一 key
---

# `TransitionGroup`

> 返回目录：[index.md](../index.md)

## 用途

给一组元素应用进入、离开与位置移动的过渡效果，专门处理列表的增删排序动画。
属于内置组件，与 `Transition` 的区别是渲染真实容器并支持 move 动画。

## 何时使用 / 何时不用

- 用：消息列表、购物车、待办事项的增删动画。
- 用：拖拽排序后需要平滑位移过渡的列表。
- 用：筛选结果变化时淡入淡出并保持布局稳定。
- 不用：只切换单个元素的显隐，用 `Transition`。
- 不用：上百条数据的列表，逐项动画开销大，改用虚拟滚动。

## 签名与返回值

```vue
<TransitionGroup tag="ul" name="list" :move-class="'list-move'">
  <li v-for="item in items" :key="item.id">{{ item.name }}</li>
</TransitionGroup>
```

无返回值；默认渲染一个 `span` 容器，可用 `tag` 指定为 `ul`、`div` 等。

| 参数 / 选项  | 类型      | 说明与默认值                                     |
| ------------ | --------- | ------------------------------------------------ |
| `tag`        | `string`  | 容器标签，默认 `span`                            |
| `name`       | `string`  | 过渡类名前缀，如 `list` 生成 `list-enter-active` |
| `move-class` | `string`  | 位移过渡类名，默认取 `name + '-move'`            |
| `appear`     | `boolean` | 首次渲染是否执行进入过渡，默认 `false`           |

## 使用规范

1. 每个子项必须有唯一且稳定的 `key`，用数组下标会导致删除后动画错位。
2. 位移过渡基于 FLIP 计算，子项必须是可测量元素，`display: inline` 会导致位移不准。
3. `move` 类中只写 `transition: transform`，写 `transition: all` 会与进出场冲突。
4. 组件的根节点不能是 Fragment，多根会让动画定位失效。
5. 列表项含图片等异步内容时高度变化会打断动画，先固定占位尺寸。
6. 动画时长与 `*-active` 类的 `transition` 时长保持一致。

## 反例

```vue
<!-- 错误：用下标作 key，删除中间项时剩余项动画错乱 -->
<TransitionGroup tag="ul" name="list">
  <li v-for="(item, i) in items" :key="i">{{ item.name }}</li>
</TransitionGroup>
<!-- 错误：多根节点，无法定位容器 -->
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

interface Todo {
  id: string
  name: string
}
const items = ref<Todo[]>([
  { id: 'a', name: '写文档' },
  { id: 'b', name: '跑测试' },
])
const seq = ref(0)

const add = () => items.value.push({ id: `n${seq.value++}`, name: `新任务${seq.value}` })
const remove = (id: string) => (items.value = items.value.filter((t) => t.id !== id))
</script>

<template>
  <button type="button" @click="add">新增</button>
  <!-- 每项以业务 id 作 key，保证增删与位移动画正确 -->
  <TransitionGroup tag="ul" name="list" class="todo">
    <li v-for="item in items" :key="item.id" @click="remove(item.id)">{{ item.name }}</li>
  </TransitionGroup>
</template>
```
