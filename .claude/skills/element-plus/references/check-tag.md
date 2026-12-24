---
skill: element-plus
title: CheckTag
category: 表单（Form）
names: [CheckTag]
summary: 可点击切换选中态的小标签，用于标签筛选、快捷条件开关，选中态由 v-model:checked 受控
---

# `CheckTag`

> Element Plus（element-plus）· 分类：表单（Form） · [返回目录](../index.md)

## 用途

把一组筛选条件渲染成可点击切换的标签，点击即切换选中态。它同时具备 `Tag` 的视觉与 `Checkbox` 的语义，适合「状态筛选」「标签多选」「快捷开关」这类空间紧张、需要一眼看清已选项的场景。

## 何时使用 / 何时不用

- 用：筛选区的多选标签（如订单状态：待付款 / 已发货 / 已完成）。
- 用：少量（不超过 10 个）互不依赖的开关型条件。
- 用：表格里可点击切换的业务标记（如「加急」）。
- 不用：需要表单校验、需要 label 与错误提示，用 `Checkbox` / `CheckboxGroup`。
- 不用：只展示不可点击的状态，用 `Tag`。
- 不用：选项超过 10 个或需要搜索，用 `Select multiple`。

## 关键 API

| 属性 / 事件 / 插槽             | 说明与取值                                            | 默认值或注意事项                                 |
| ------------------------------ | ----------------------------------------------------- | ------------------------------------------------ |
| `v-model:checked`（`checked`） | 布尔，是否选中                                        | 必须受控；不要用 `:checked` 单向绑定后手动改数组 |
| `type`                         | `primary` / `success` / `info` / `warning` / `danger` | 选中态配色按语义选，未选中为默认灰               |
| `disabled`                     | 布尔，禁用点击                                        | 禁用项不要参与筛选条件计算                       |
| `@change`                      | `(checked: boolean) => void`                          | 切换后触发，参数是切换后的新值                   |
| 默认插槽                       | 标签文案                                              | 文案要短，超过 6 个字改用 `Checkbox`             |

## 使用规范

1. 状态来源唯一：`checked` 绑定到数组的 `includes` 计算值，`@change` 里只做增删，不要在 `@change` 里再 `checked = !checked`，会来回抖动。
2. 多项组合筛选时，把选中值收敛成一个字符串数组（如 `statusList`），请求参数直接用它组装，不要在模板里逐个判断。
3. `@change` 拿到的就是切换后的布尔值，别在回调里再取反，这是最常见的「点一次选中又取消」的原因。
4. 选项文案与业务枚举值分离：显示文案走 `constant.ts` 里的字典，`value` 用后端枚举，避免中英文混用取值。
5. 标签承载的是布尔开关语义，不要用它表达三态（未开始 / 进行中 / 已完成），三态用 `RadioGroup` + `RadioButton`。
6. 选中态变化若会立即发请求，需对 `@change` 做防抖或等待用户点「查询」，避免连点触发多次请求。
7. 与 `Tag` 混用时注意 `closable` 只属于 `Tag`：`CheckTag` 没有删除按钮，需要「可删除的标签」用 `Tag closable`。

## 反例

```vue
<template>
  <!-- 错误：@change 里再取反，点击后状态来回抖动 -->
  <el-check-tag :checked="checked" @change="(v) => (checked = !v)">加急</el-check-tag>

  <!-- 错误：用单向 :checked 绑数组判断，但没有可写来源，点击后视图不更新 -->
  <el-check-tag :checked="statusList.includes('paid')">已付款</el-check-tag>
</template>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

// 选中值只存业务枚举，显示文案走字典
const statusOptions = [
  { label: '待付款', value: 'unpaid' },
  { label: '已付款', value: 'paid' },
  { label: '已发货', value: 'shipped' },
]
const selected = ref<string[]>([])

function toggle(value: string, checked: boolean) {
  // checked 已是切换后的新值，只做增删，不再取反
  selected.value = checked
    ? [...selected.value, value]
    : selected.value.filter((item) => item !== value)
}
</script>

<template>
  <el-space wrap>
    <el-check-tag
      v-for="item in statusOptions"
      :key="item.value"
      :checked="selected.includes(item.value)"
      type="primary"
      @change="(checked) => toggle(item.value, checked)"
    >
      {{ item.label }}
    </el-check-tag>
  </el-space>
</template>
```
