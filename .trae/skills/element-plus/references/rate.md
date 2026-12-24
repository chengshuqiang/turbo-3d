---
skill: element-plus
title: Rate
category: 表单（Form）
names: [Rate]
summary: 星级评分控件，max 与 allow-half 一起配置，展示态用 disabled 免误操作
---

# `Rate`

> Element Plus（element-plus）· 分类：表单（Form） · [返回目录](../index.md)

## 用途

用一排星形图标表达 1~5 分的体验评价，点击或用键盘方向键改变分值，支持半星、辅助文字与分数展示。既可作为可交互的评分输入，也可作为只读的评分结果展示。

## 何时使用 / 何时不用

- 用：满意度评价、服务质量打分等粗粒度评分。
- 用：商品详情页展示平均星级（`disabled` + `allow-half`）。
- 用：需要「文字说明当前分数含义」时用 `:texts` + `show-text`。
- 不用：需要精确到两位小数的评分（4.37），精度不够，改用 `Slider` 加 `InputNumber`。
- 不用：需要在多个维度上打分且带权重，改用表格或滑块组合。

## 关键 API

| 属性 / 事件 / 插槽    | 说明与取值         | 默认值或注意事项                      |
| --------------------- | ------------------ | ------------------------------------- |
| `v-model`             | 分值数字           | 默认 `0`，清空后可能为 `0` 或 `null`  |
| `max`                 | 星星总数           | 默认 `5`；`allow-half` 时每颗星分两档 |
| `allow-half`          | 允许半星           | 默认 `false`，与 `max` 一起决定精度   |
| `show-score`          | 右侧显示分数       | 默认 `false`，展示态常用              |
| `show-text` + `texts` | 显示辅助文字       | `texts` 数组长度应与 `max` 对应       |
| `disabled`            | 只读展示           | 展示态必须开启，防止误点改分          |
| `clearable`           | 允许点击清零       | 默认 `false`，评分通常不允许清空      |
| `@change`             | 分值变化 `(value)` | 提交评分通常在此触发                  |

## 使用规范

1. 可交互评分必须显式设 `:max`，与 `allow-half` 一起决定最小刻度，否则前后端精度认知不一致。
2. 只读展示必须设 `disabled`，并同时 `show-score` 展示精确数值，只靠星星看不出 4.5 与 4.6。
3. `:texts` 数组长度需与 `max` 匹配，长度不足时高分不会显示文案。
4. 评分提交通常是即时保存，`@change` 里必须防抖，避免用户连点产生多次请求。
5. `clearable` 慎用：多数业务要求「至少一星」，开启后会出现 0 分这种非法值。
6. 表单校验要限制范围（1~max），`required` 对 `0` 不生效，需自定义 `validator`。

## 反例

```vue
<!-- 错误：展示态没有 disabled，用户可以随手改掉评分；且只显示星星不显示具体分值 -->
<el-rate :model-value="product.score" allow-half />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'

const score = ref(0)
const submitting = ref(false)

async function onChange(value: number) {
  if (submitting.value) return
  submitting.value = true
  try {
    // 真实项目：await api.rate(value)
    ElMessage.success(`已评分 ${value} 星`)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <!-- 可交互评分：显式 max + 半星 + 文案 -->
  <el-rate
    v-model="score"
    :max="5"
    allow-half
    show-text
    :texts="['很差', '较差', '一般', '满意', '非常满意']"
    @change="onChange"
  />

  <!-- 展示态：禁用 + 显示精确分数 -->
  <el-rate :model-value="4.5" disabled allow-half show-score score-template="{value} 分" />
</template>
```
