---
skill: ant-design-vue
title: Transfer
category: 数据录入 Data Entry
names: [Transfer]
summary: 穿梭框在左右列表间移动数据，v-model:targetKeys 绑定右侧 key 数组，dataSource 每项必须有唯一 key。
---

# `Transfer`

> 返回目录：[index.md](../index.md)

## 用途

把候选数据在「待选」与「已选」两栏之间移动，解决大批量多选的可视化操作问题。视觉上是左右两个带搜索框的列表加中间移动按钮。

## 何时使用 / 何时不用

- 用：权限分配、成员选择等需要看清已选内容的场景。
- 用：候选项较多且需要搜索过滤。
- 用：需要限制已选数量（如最多 5 人）。
- 不用：候选项少于 5 个，改用 `Checkbox.Group` 更省空间。
- 不用：有层级结构的数据，改用 `Tree` 的 `checkable`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                                   | 默认值或注意事项           |
| ------------------ | -------------------------------------------- | -------------------------- |
| `dataSource`       | 全部数据，每项必须有唯一 `key`               | 缺 key 会导致移动错乱      |
| `targetKeys`       | 右侧已选的 key 数组，配 `v-model:targetKeys` | 受控，需与数据源同步       |
| `titles`           | 左右栏标题                                   | 传数组                     |
| `showSearch`       | 布尔，开启搜索                               | 模板写 `show-search`       |
| `render`           | 自定义条目渲染                               | 参数为 item                |
| `@change`          | 移动后回调                                   | 参数含新 targetKeys 与方向 |
| `listStyle`        | 列表样式                                     | 控制两栏高度               |

## 使用规范

1. 按需引入 `import { Transfer } from 'ant-design-vue'`，或入口全量注册，二选一。
2. `dataSource` 每一项必须有稳定的唯一 `key`，用索引会在刷新后错位。
3. `targetKeys` 里的 key 必须存在于 `dataSource` 中，脏 key 会渲染出空行。
4. 已选项的展示文案依赖 `dataSource`，只保存 key 时需在回填前补齐数据源。
5. 限制选人数量时在 `@change` 中判断并回滚，不要只靠按钮禁用。
6. 数据量大时为两栏设置固定高度与滚动，否则页面被撑长。
7. 表单内 `name` 绑数组字段，提交前把 key 转成业务 id 或确认两者一致。

## 反例

```vue
<!-- 错误：dataSource 用索引当 key，回填 targetKeys 后条目错位 -->
<a-transfer :data-source="list.map((v, i) => ({ ...v, key: i }))" v-model:targetKeys="keys" />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Transfer } from 'ant-design-vue'

// 每项必须有唯一 key，且与业务 id 对应
const dataSource = [
  { key: 'u1', title: '张三' },
  { key: 'u2', title: '李四' },
]
const targetKeys = ref<string[]>(['u1'])
</script>

<template>
  <a-transfer
    v-model:targetKeys="targetKeys"
    :data-source="dataSource"
    :titles="['待选成员', '已选成员']"
    show-search
    :list-style="{ width: '260px', height: '320px' }"
  />
</template>
```
