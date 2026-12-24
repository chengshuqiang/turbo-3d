---
skill: element-plus
title: Alert
category: 反馈
names: [Alert]
summary: 页面内常驻提示条，用 type 表达语义，closable 关闭后需自行记住隐藏状态
---

# `Alert`

> Element Plus（element-plus）· 分类：反馈 · [返回目录](../index.md)

## 用途

在页面内容流中插入一条常驻提示，用于告知规则、风险、未完成事项，例如「当前为演示环境，数据每日重置」。视觉上是带底色与图标的横条，支持标题、描述两行文案与关闭按钮。

## 何时使用 / 何时不用

- 用：页面级规则说明、试用/演示环境提示、表单前置注意事项。
- 用：需要用户知晓但不需要立即处理的风险，`type="warning"` 表达预警。
- 用：可关闭的公告条，`closable` + `@close` 把「已读」状态存本地，刷新后不再打扰。
- 不用：一次性操作结果（保存成功、删除失败），改用 `ElMessage`。
- 不用：需要用户确认才能继续，改用 `ElMessageBox` 或 `Popconfirm`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                               | 默认值或注意事项                      |
| ------------------ | ---------------------------------------- | ------------------------------------- |
| `type`             | `success` / `warning` / `info` / `error` | 默认 `info`，必须与真实语义一致       |
| `title`            | 提示标题                                 | 与 `description` 至少填一个           |
| `description`      | 辅助描述文本                             | 文案超过两行时考虑折叠或改文档链接    |
| `closable`         | 是否显示关闭按钮                         | 默认 `true`                           |
| `show-icon`        | 显示语义图标                             | 默认 `false`，建议开启以强化语义      |
| `effect`           | `light` / `dark`                         | 默认 `light`，`dark` 适合深色背景容器 |
| `@close`           | 关闭时触发                               | 必须在此持久化「已读」，否则刷新重现  |
| `#default`         | 自定义描述内容                           | 可放链接或按钮，注意不要放主操作      |

## 使用规范

1. `type` 必须与文案语义一致，禁止用 `error` 表达普通提示，会稀释危险信号的权重。
2. `closable` 的提示必须在 `@close` 里记录状态（localStorage 或后端），否则每次进入都重新弹出。
3. 同一页面最多一条 `Alert`，多条并列会互相削弱，规则类文案应合并。
4. 文案必须可行动：说清「为什么出现、用户该做什么」，禁止只写「注意」这类空话。
5. 禁止用 `v-html` 渲染用户可控内容作为描述，需要富文本时走 `dangerouslyUseHTMLString` 之外的组件方案。
6. 提示条不承担确认职责，需要用户点「同意/拒绝」时应改用 `ElMessageBox`。

## 反例

```vue
<!-- 错误：操作结果用 Alert 表达，且关闭后不记录状态，刷新反复出现 -->
<el-alert type="success" title="保存成功" />
<el-alert v-if="showTip" type="warning" title="请完善资料" closable />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

const TIP_KEY = 'order-rule-tip-closed'
// 用本地记录决定是否还需要提示
const visible = ref(localStorage.getItem(TIP_KEY) !== '1')

function onClose() {
  visible.value = false
  localStorage.setItem(TIP_KEY, '1')
}
</script>

<template>
  <el-alert
    v-if="visible"
    type="warning"
    title="本月发票申请将在 25 日截止"
    description="逾期提交的申请将顺延至下月开具，请提前核对开票信息。"
    show-icon
    closable
    @close="onClose"
  />
</template>
```
