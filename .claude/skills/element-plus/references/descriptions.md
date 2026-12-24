---
skill: element-plus
title: Descriptions
category: 数据展示
names: [Descriptions, DescriptionsItem]
summary: 详情字段键值展示，column 控制每行列数，长文本用 span 跨列避免断裂
---

# `Descriptions` / `DescriptionsItem`

> Element Plus（element-plus）· 分类：数据展示 · [返回目录](../index.md)

## 用途

把一组「字段名 — 字段值」以等宽网格排布，用于详情页、订单信息、用户档案等只读信息展示。相比表格它没有表头概念，更适合字段数量固定、语义各不相同的对象详情。

## 何时使用 / 何时不用

- 用：详情页展示对象属性（订单号、下单时间、金额）。
- 用：需要在页面上紧凑展示 6~20 个字段。
- 用：字段值需要内嵌 `Tag`、`Link`、`Progress` 等组件。
- 不用：多条同类记录需要对比，用 `Table`。
- 不用：字段可编辑，用 `Form`（`Descriptions` 是只读展示，不承载校验）。

## 关键 API

| 属性 / 事件 / 插槽         | 说明与取值                | 默认值或注意事项                   |
| -------------------------- | ------------------------- | ---------------------------------- |
| `column`                   | 每行显示几组字段          | 默认 `3`，窄屏需响应式调小         |
| `border`                   | 带边框表格样式            | 默认 `false`，密集信息建议开启     |
| `direction`                | `horizontal` / `vertical` | 默认 `horizontal`（标签在左）      |
| `size`                     | 尺寸                      | 与其他组件保持一致                 |
| `title` / `extra`          | 标题与右上角操作区        | 也可用 `#title` / `#extra` 插槽    |
| `DescriptionsItem` `label` | 字段名                    | 必填，保持全页术语统一             |
| `DescriptionsItem` `span`  | 跨列数                    | 长文本用 `:span="column"` 独占一行 |
| `DescriptionsItem` `width` | 该列宽度                  | 内容长短差异大时用固定宽度对齐     |

## 使用规范

1. `column` 要与容器宽度匹配，窄屏应改为 1~2 列，否则标签与值会挤成多行断字。
2. 长文本（备注、地址）必须用 `:span` 跨满整行，否则会被压成一列窄条导致阅读困难。
3. 值缺失时统一显示 `-`，禁止留空白或显示 `null` / `undefined`。
4. `DescriptionsItem` 内只放只读组件（`Tag`、`Link`、`Image`），需要输入控件说明你该用 `Form`。
5. 大量字段时用 `v-for` 遍历字段配置，禁止手写几十个 `item`，术语与顺序难以维护。
6. 敏感字段（手机号、身份证）展示前脱敏，不要在详情页原样输出。

## 反例

```vue
<!-- 错误：长地址没有跨列，被压进 1/3 宽度里疯狂换行；空值直接渲染 null -->
<el-descriptions :column="3">
  <el-descriptions-item label="收货地址">{{ order.address }}</el-descriptions-item>
  <el-descriptions-item label="备注">{{ order.remark }}</el-descriptions-item>
</el-descriptions>
```

## 示例

```vue
<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  order: { no: string; amount: number; address: string; remark?: string; status: string }
}>()

// 统一空值占位
const dash = (value?: string) => value || '-'
const amount = computed(() => `¥${props.order.amount.toFixed(2)}`)
</script>

<template>
  <el-descriptions :column="3" border title="订单信息">
    <el-descriptions-item label="订单号">{{ dash(order.no) }}</el-descriptions-item>
    <el-descriptions-item label="金额">{{ amount }}</el-descriptions-item>
    <el-descriptions-item label="状态">
      <el-tag type="success">{{ dash(order.status) }}</el-tag>
    </el-descriptions-item>
    <!-- 长文本跨整行 -->
    <el-descriptions-item label="收货地址" :span="3">{{
      dash(order.address)
    }}</el-descriptions-item>
    <el-descriptions-item label="备注" :span="3">{{ dash(order.remark) }}</el-descriptions-item>
  </el-descriptions>
</template>
```
