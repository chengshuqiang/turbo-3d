---
skill: element-plus
title: CheckboxButton
category: 表单（Form）
names: [CheckboxButton]
summary: 按钮样式的多选项，必须放在 CheckboxGroup 内才参与组值，用于筛选条与标签组
---

# `CheckboxButton`

> Element Plus（element-plus）· 分类：表单（Form） · [返回目录](../index.md)

## 用途

把多选项渲染成一排可切换的按钮（选中后填充色），比原生复选框更紧凑、更适合频繁点选的场景。它必须依附 `CheckboxGroup` 才能读写组值，单独使用时只是一个外观像按钮的复选框。

## 何时使用 / 何时不用

- 用：列表页顶部筛选条（状态、渠道、标签）需要快速多选。
- 用：编辑器里对选中内容批量设置样式（字重、对齐）。
- 用：选项 3~8 个、文字短、需要一排展示。
- 不用：选项超过 10 个，按钮排布会溢出，改用 `Select` 的 `multiple`。
- 不用：单个「是否同意」这类布尔勾选，用 `Checkbox`；互斥单选用 `RadioButton`。

## 关键 API

| 属性 / 事件 / 插槽            | 说明与取值                | 默认值或注意事项                                  |
| ----------------------------- | ------------------------- | ------------------------------------------------- |
| `value`                       | 该按钮对应的值            | 2.6+ 用 `value`，旧版本用 `label`，以安装版本为准 |
| `disabled`                    | 单独禁用                  | 组上也可整体禁用                                  |
| `#default`                    | 按钮文案                  | 文案必须短，超过 4 个汉字会换行                   |
| `CheckboxGroup` `v-model`     | 选中值数组                | 必须是数组，类型与各子项 `value` 一致             |
| `CheckboxGroup` `min` / `max` | 最少 / 最多可选数量       | 触限后其余项自动禁用，需给用户提示                |
| `CheckboxGroup` `@change`     | 选中变化 `(value: array)` | 需要即时筛选时在此发请求                          |
| `CheckboxGroup` `size`        | 统一尺寸                  | 组内按钮必须同尺寸，不要在子项上单独设            |

## 使用规范

1. 必须包在 `CheckboxGroup` 内，且 `v-model` 绑数组；单独使用不参与组值，与表单模型脱节。
2. 子项值类型必须与组模型一致（全字符串或全数字），混用会造成选中判断失效。
3. 组内只放 `CheckboxButton`，禁止插入分隔 `div` 或文字节点，会破坏圆角拼接。
4. 尺寸、圆角由组统一控制，禁止单独给某个子项加 `size`，否则拼接处断裂。
5. 用 `min` / `max` 限制数量时必须补提示文案（如「最多选 3 个」），否则用户不知道为什么点不动。
6. 需要「全选 / 清空」时用外部按钮操作数组，不要塞一个特殊子项进组里。

## 反例

```vue
<!-- 错误：单个 CheckboxButton 脱离 Group 使用，v-model 与它无关联 -->
<el-checkbox-button v-model="only">标签一</el-checkbox-button>
```

## 示例

```vue
<script setup lang="ts">
import { ref, watch } from 'vue'

const statusList = [
  { value: 'pending', label: '待付款' },
  { value: 'paid', label: '已付款' },
  { value: 'shipped', label: '已发货' },
]
const selected = ref<string[]>(['paid'])

// 选中变化后重新请求列表
watch(selected, () => {
  // 真实项目：fetchList({ status: selected.value })
})

function reset() {
  selected.value = []
}
</script>

<template>
  <div class="filter-bar">
    <el-checkbox-group v-model="selected" size="default" :max="3">
      <el-checkbox-button v-for="item in statusList" :key="item.value" :value="item.value">
        {{ item.label }}
      </el-checkbox-button>
    </el-checkbox-group>
    <el-button link type="primary" @click="reset">重置</el-button>
  </div>
</template>
```
