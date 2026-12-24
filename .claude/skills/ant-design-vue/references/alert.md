---
skill: ant-design-vue
title: Alert
category: 反馈 Feedback
names: [Alert]
summary: 页面内静态提示条，type 表达语义、show-icon 强化识别，可关闭时在 close 里持久化状态。
---

# `Alert`

> 返回目录：[index.md](../index.md)

## 用途

在当前页面内展示需要阅读的提示、警告或错误，替代一次性弹窗。视觉上是带背景色与图标的横幅，支持标题加描述两级信息。

## 何时使用 / 何时不用

- 用：表单顶部汇总校验或提交失败原因。
- 用：整页或区块级风险提示，需要用户停留阅读。
- 不用：操作成功等一次性轻反馈，改用 `message`。
- 不用：空数据占位改用 `Empty`，整页结果态改用 `Result`。

## 关键 API

| 属性 / 事件 / 插槽    | 说明与取值                               | 默认值或注意事项             |
| --------------------- | ---------------------------------------- | ---------------------------- |
| `type`                | `success` / `info` / `warning` / `error` | 默认 `info`，语义需匹配结果  |
| `message`             | 提示标题                                 | 也可用 `#message` 插槽       |
| `description`         | 辅助说明正文                             | 长文案放这里                 |
| `closable` / `@close` | 关闭按钮与回调                           | 关闭后需自行维护状态         |
| `showIcon` / `banner` | 显示图标 / 顶栏样式                      | 模板写 `show-icon`、`banner` |

## 使用规范

1. 按需引入 `import { Alert } from 'ant-design-vue'`，或入口全量注册，二选一。
2. `type` 必须与真实语义一致，错误提示不要用 `info` 弱化严重性。
3. 关闭状态由父组件受控（`v-if` 加本地存储），不要依赖组件内部状态。
4. 长文案放 `description`，塞进 `message` 会撑坏标题样式。
5. 同一区域不超过两条提示，多条应合并为一条带列表的说明。
6. `banner` 用于顶部全宽提示，需检查与固定页头的遮挡关系。

## 反例

```vue
<!-- 错误：错误结果用 info，且长文案塞进 message -->
<a-alert type="info" message="提交失败，用户名已存在，请更换后重新提交，密码需包含大小写与数字" />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Alert } from 'ant-design-vue'

const visible = ref(true)
// 关闭后持久化，刷新不再出现
const onClose = () => {
  visible.value = false
  localStorage.setItem('notice-closed', '1')
}
</script>

<template>
  <a-alert
    v-if="visible"
    type="warning"
    show-icon
    closable
    message="试用期剩余 3 天"
    description="到期后数据将只读，请及时续费。"
    @close="onClose"
  />
</template>
```
