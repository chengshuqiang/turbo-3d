---
skill: ant-design-vue
title: Descriptions
category: 数据展示 Data Display
names: [Descriptions]
summary: 详情字段的键值展示，用 column 控制列数，长文本用 span 跨列，移动端配合响应式降为单列。
---

# `Descriptions`

> 返回目录：[index.md](../index.md)

## 用途

以「标签 + 值」的网格形式整齐展示对象属性，解决详情页字段排布混乱的问题。视觉上是带分隔线的表格状区块，标签弱化、值强调。

## 何时使用 / 何时不用

- 用：详情页展示只读对象属性。
- 用：确认弹窗里回显提交内容。
- 用：字段数量多且长短不一，需要跨列排版。
- 不用：可编辑字段，改用 `Form` 的 `readonly` 或 `Descriptions` + 编辑按钮。
- 不用：多条同类记录列表，改用 `Table` 或 `List`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                                 | 默认值或注意事项             |
| ------------------ | ------------------------------------------ | ---------------------------- |
| `title`            | 区块标题                                   | 也可用 `#title` 插槽         |
| `column`           | 每行列数，可传响应式对象                   | 默认以安装版本为准，常用 2~3 |
| `bordered`         | 布尔，显示边框表格样式                     | 与 `layout` 组合影响观感     |
| `layout`           | `horizontal` / `vertical`                  | 窄屏或长文本用 `vertical`    |
| `size`             | `default` / `middle` / `small`             | 弹窗内用 `small`             |
| `items`            | 字段数组，含 `label` / `children` / `span` | 也支持 `Descriptions.Item`   |
| `extra`            | 右上操作区                                 | 放编辑按钮                   |

## 使用规范

1. 按需引入 `import { Descriptions } from 'ant-design-vue'`，或入口全量注册，二选一。
2. `span` 是列数跨度，不是像素，且不要超过 `column`，否则该行会错位。
3. `column` 用响应式对象（如 `{ xs: 1, md: 2, xl: 3 }`）适配窄屏，不要写死。
4. 值为空时统一填 `-`，避免出现空白格造成「字段遗漏」的误解。
5. 字段数据由配置数组生成，标签文案走语言包，不要在模板里散写中文。
6. 长文本（备注、地址）单独占满一行并对齐到顶部，防止行高被拉得不一致。
7. 内部不要嵌套 `Table` 等大块组件，改用 `Tabs` 或子卡片分区。

## 反例

```vue
<!-- 错误：span 超过 column，且空值直接留白 -->
<a-descriptions :column="2">
  <a-descriptions-item label="备注" :span="3">{{ remark }}</a-descriptions-item>
</a-descriptions>
```

## 示例

```vue
<script setup lang="ts">
import { Descriptions } from 'ant-design-vue'

const detail = { id: 'A1001', owner: '张三', remark: '' }
// 空值统一显示占位符，避免误认为字段缺失
const show = (v?: string) => v || '-'
</script>

<template>
  <a-descriptions title="订单信息" bordered :column="{ xs: 1, md: 2, xl: 3 }">
    <a-descriptions-item label="订单号">{{ show(detail.id) }}</a-descriptions-item>
    <a-descriptions-item label="负责人">{{ show(detail.owner) }}</a-descriptions-item>
    <a-descriptions-item label="备注" :span="3">{{ show(detail.remark) }}</a-descriptions-item>
  </a-descriptions>
</template>
```
