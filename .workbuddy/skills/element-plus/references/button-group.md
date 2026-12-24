---
skill: element-plus
title: ButtonGroup
category: 基础 / 布局 / 配置
names: [ButtonGroup]
summary: 把 2~3 个强关联操作拼成一组，组内 size 与 type 必须保持一致
---

# `ButtonGroup`

> Element Plus（element-plus）· 分类：基础 / 布局 / 配置 · [返回目录](../index.md)

## 用途

把相邻的几个按钮拼成一个整体控件，去掉中间的圆角与间距，视觉上表达「这些操作属于同一组」。常用于上一页 / 下一页、批量动作、视图切换这类强关联操作。

## 何时使用 / 何时不用

- 用：2~3 个强关联的紧凑操作（批量通过 / 批量驳回）。
- 用：分页式的前后翻页按钮组。
- 用：一组分段动作需要被识别为一个整体。
- 不用：包裹无关联的按钮，用户会误读为一个组合控件。
- 不用：互斥选项，用 `RadioButton` 或 `Segmented`（有明确的选中态语义）。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值 | 默认值或注意事项                     |
| ------------------ | ---------- | ------------------------------------ |
| `size`             | 统一尺寸   | 在组上设置，组内按钮保持一致         |
| `type`             | 统一类型   | 在组上设置会作用于全部子按钮         |
| `#default`         | 组内按钮   | 只放 `el-button`，其他节点会破坏拼接 |
| 子按钮 `disabled`  | 单个禁用   | 组内可以单独禁用，用于「当前不可用」 |
| 子按钮 `@click`    | 各自的事件 | 组本身没有点击事件                   |

## 使用规范

1. 组内数量控制在 2~3 个，超过 3 个用户难以分辨，改用 `Dropdown` 收纳。
2. `size` 与 `type` 在组上统一设置，禁止在子项上单独改，否则拼接处圆角与高度断裂。
3. 组内只放 `Button`，插入 `div`、文字或图标节点会导致间距与圆角错位。
4. 按钮文案长度要接近，长短差异过大会让整组看起来歪斜。
5. 需要「当前选中」语义时不要用 `ButtonGroup`，改用 `RadioButton` / `Segmented`，否则用户看不出哪项是激活态。
6. 移动端按钮组容易溢出，容器要允许换行或改成 `Space` 的纵向排列。

## 反例

```vue
<!-- 错误：把无关联的「保存」和「退出登录」拼成一组，且组内混入链接节点 -->
<el-button-group>
  <el-button type="primary">保存</el-button>
  <a href="/logout">退出登录</a>
</el-button-group>
```

## 示例

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'

const rows = ref([{ id: '1' }, { id: '2' }])
const selected = ref<string[]>([])

const canBatch = computed(() => selected.value.length > 0)

function batchApprove() {
  // 真实项目：await api.approve(selected.value)
}

function batchReject() {
  // 真实项目：await api.reject(selected.value)
}
</script>

<template>
  <!-- 强关联的批量动作，尺寸在组上统一 -->
  <el-button-group size="default">
    <el-button type="primary" :disabled="!canBatch" @click="batchApprove">批量通过</el-button>
    <el-button type="danger" plain :disabled="!canBatch" @click="batchReject">批量驳回</el-button>
  </el-button-group>
</template>
```
