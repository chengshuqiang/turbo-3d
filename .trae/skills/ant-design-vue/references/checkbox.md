---
skill: ant-design-vue
title: Checkbox
category: 数据录入 Data Entry
names: [Checkbox]
summary: 单个布尔用 v-model:checked，多选用 Checkbox.Group 配 v-model:value 数组，半选态靠 indeterminate。
---

# `Checkbox`

> 返回目录：[index.md](../index.md)

## 用途

在一组互不冲突的选项里做多项选择，或对单个开关式的布尔项做勾选，解决多选录入与批量操作的问题。视觉上是方形勾选框加文字标签。

## 何时使用 / 何时不用

- 用：表格批量选择行。
- 用：多选筛选项、权限勾选组。
- 用：单个「我已阅读协议」类确认。
- 不用：多个选项互斥只能选一个，改用 `Radio`。
- 不用：立即生效的功能开关，改用 `Switch`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                         | 默认值或注意事项                  |
| ------------------ | ---------------------------------- | --------------------------------- |
| `checked`          | 单个勾选状态，配 `v-model:checked` | 布尔值                            |
| `v-model:value`    | `Checkbox.Group` 的选中值数组      | 与 `checked` 不能混用             |
| `options`          | 组模式下选项数组                   | 元素为字符串或 `{ label, value }` |
| `indeterminate`    | 半选态，仅控制样式                 | 常用于「全选」勾选框              |
| `value`            | 单个 Checkbox 在组内的取值         | 组模式必须唯一                    |
| `@change`          | 选中变化                           | 组模式回调参数为数组              |

## 使用规范

1. 按需引入 `import { Checkbox } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 单个用 `v-model:checked`，多个用 `Checkbox.Group` 的 `v-model:value`，两套绑定不要混写。
3. 组模式的初始值必须是数组，`undefined` 会让勾选无法回填。
4. 全选勾选框的 `checked` 由子项全选推导，`indeterminate` 由部分选中推导，二者都要手动算。
5. 放进 `a-form-item` 时 `name` 对应数组字段，`rules` 用 `type: 'array'` 描述必选数量。
6. 选项文案即标签文字，点击热区要包含文字，不要只让方框可点。
7. 批量操作前要判断已选数量，勾选框与操作按钮的禁用态需联动。

## 反例

```vue
<!-- 错误：单个布尔却用 v-model:value，导致勾选无效 -->
<a-checkbox v-model:value="agreed">我已阅读并同意</a-checkbox>
```

## 示例

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
import { Checkbox } from 'ant-design-vue'

const options = ['短信', '邮件', '站内信']
// 组模式必须绑数组
const checked = ref<string[]>([])
const allChecked = computed(() => checked.value.length === options.length)
const half = computed(() => checked.value.length > 0 && !allChecked.value)

const toggleAll = (e: any) => {
  checked.value = e.target.checked ? [...options] : []
}
</script>

<template>
  <a-space direction="vertical">
    <a-checkbox :checked="allChecked" :indeterminate="half" @change="toggleAll">全选</a-checkbox>
    <a-checkbox-group v-model:value="checked" :options="options" />
  </a-space>
</template>
```
