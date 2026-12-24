---
skill: element-plus
title: Result
category: 反馈
names: [Result]
summary: 整页结果反馈区块，用 status 表达结果，底部放返回与重试等后续操作
---

# `Result`

> Element Plus（element-plus）· 分类：反馈 · [返回目录](../index.md)

## 用途

用一张居中的大图 + 标题 + 描述 + 操作区，完整表达一个流程的最终结果：提交成功、支付失败、无权限、404。它占据页面主体区域，替代「空白页 + 一行提示」的粗糙体验。

## 何时使用 / 何时不用

- 用：提交表单、支付、审批等流程结束后的结果页。
- 用：403 / 404 / 500 等异常路由页面。
- 用：需要引导用户去做下一步（返回列表、重新提交、联系客服）。
- 不用：只是操作失败的小提示，用 `ElMessage.error`；表单字段错误用 `Form` 校验。
- 不用：放在弹窗里，视觉过重，弹窗内用 `Alert` 或简单文案。

## 关键 API

| 属性 / 事件 / 插槽      | 说明与取值                               | 默认值或注意事项               |
| ----------------------- | ---------------------------------------- | ------------------------------ |
| `status`                | `success` / `warning` / `info` / `error` | 决定默认图标与配色             |
| `title`                 | 主标题                                   | 一句话说明结果，如「提交成功」 |
| `sub-title`             | 副标题 / 描述                            | 放单号、失败原因等补充信息     |
| `icon`                  | 自定义图标组件                           | 与 `status` 二选一             |
| `#extra`                | 操作区插槽                               | 放主次按钮，主按钮在左         |
| `#icon`                 | 自定义图标节点                           | 可用于插品牌插画               |
| `#title` / `#sub-title` | 自定义标题 / 描述                        | 需要富文本或链接时使用         |

## 使用规范

1. `status` 必须与真实结果一致，禁止失败用 `success` 或统一用 `info`，用户会误判。
2. `#extra` 至少提供一个明确的下一步入口（返回列表 / 重试），禁止只显示结果不给出口。
3. `sub-title` 要写可行动的失败原因（「余额不足，请更换支付方式」），不要只写「操作失败」。
4. 结果页应放在内容区而非整页，保留页头与导航，用户可以切走而不是被困住。
5. 只有 `success` 结果才自动跳转；失败结果禁止定时跳转，用户需要时间阅读原因。
6. 金额、单号等关键信息用 `Descriptions` 或正文列出，不要都塞进 `sub-title` 一行长文本。

## 反例

```vue
<!-- 错误：失败结果用了 success 状态，且没有任何后续操作，用户只能手动改地址栏 -->
<el-result status="success" title="支付失败" />
```

## 示例

```vue
<script setup lang="ts">
import { useRouter } from 'vue-router'

const props = defineProps<{ orderNo: string; success: boolean }>()
const router = useRouter()
</script>

<template>
  <el-result
    :status="success ? 'success' : 'error'"
    :title="success ? '支付成功' : '支付失败'"
    :sub-title="success ? `订单 ${orderNo} 已进入待发货` : '银行卡余额不足，请更换支付方式后重试'"
  >
    <template #extra>
      <el-button v-if="!success" type="primary" @click="router.push(`/orders/${orderNo}/pay`)"
        >重新支付</el-button
      >
      <el-button v-else type="primary" @click="router.push('/orders')">查看订单</el-button>
      <el-button @click="router.push('/')">返回首页</el-button>
    </template>
  </el-result>
</template>
```
