---
skill: element-plus
title: RadioButton
category: 表单（Form）
names: [RadioButton]
summary: 按钮样式的单选项，必须放进 RadioGroup，2~4 个互斥选项时替代原生单选
---

# `RadioButton`

> Element Plus（element-plus）· 分类：表单（Form） · [返回目录](../index.md)

## 用途

把互斥选项渲染成一排按钮（选中项填充主题色），比圆形单选框更紧凑、点击热区更大。适合在有限空间里表达「视图切换」「时间粒度切换」这类二元或三元选择。

## 何时使用 / 何时不用

- 用：列表视图切换（列表 / 卡片 / 表格）。
- 用：时间粒度（日 / 周 / 月）、统计口径等 2~4 个互斥值。
- 用：需要与相邻按钮视觉一致的操作区。
- 不用：选项超过 5 个，横向会被撑爆，改用 `Select`。
- 不用：只是切换视图且不需要表单值，用 `Segmented` 或 `Tabs` 语义更准。

## 关键 API

| 属性 / 事件 / 插槽      | 说明与取值         | 默认值或注意事项                                  |
| ----------------------- | ------------------ | ------------------------------------------------- |
| `value`                 | 该按钮对应的值     | 2.6+ 为 `value`，旧版本为 `label`，以安装版本为准 |
| `disabled`              | 单独禁用           | 组上可整体禁用                                    |
| `#default`              | 按钮文案           | 保持 2~4 个汉字，过长会换行                       |
| `RadioGroup` `v-model`  | 当前选中值         | 必须与某个子项 `value` 完全一致                   |
| `RadioGroup` `size`     | 统一尺寸           | 在组上设置，不要在子项单独设置                    |
| `RadioGroup` `@change`  | 选中变化 `(value)` | 需要切换后重新请求时使用                          |
| `RadioGroup` `disabled` | 整组禁用           | 无权限时整组禁用并提供说明                        |

## 使用规范

1. 必须包在 `RadioGroup` 内，脱离组时选中状态无法互斥，会出现多个按钮同时高亮。
2. 组内只放 `RadioButton`，不要混入普通 `Button`，圆角拼接与高亮态会断裂。
3. 选项数控制在 2~4 个；超过 4 个改用 `Select`，空间不够时优先考虑 `Segmented`。
4. 默认值必须落在选项集合内，否则初次渲染无任何高亮，用户会以为组件坏了。
5. 切换会触发数据请求时，在 `@change` 里复位分页到第 1 页，避免停留在越界页。
6. 尺寸、类型由组统一控制，需要「危险」语义的选项不要在组内单独改色。

## 反例

```vue
<!-- 错误：没有 RadioGroup，两个按钮互相独立，可以同时高亮 -->
<el-radio-button v-model="view" value="list">列表</el-radio-button>
<el-radio-button v-model="view" value="card">卡片</el-radio-button>
```

## 示例

```vue
<script setup lang="ts">
import { ref, watch } from 'vue'

type ViewMode = 'list' | 'card'
const view = ref<ViewMode>('list')
const page = ref(1)

// 切换视图后回到第一页，避免页码越界
watch(view, () => {
  page.value = 1
  // 真实项目：fetchList()
})
</script>

<template>
  <el-radio-group v-model="view" size="default">
    <el-radio-button value="list">列表</el-radio-button>
    <el-radio-button value="card">卡片</el-radio-button>
  </el-radio-group>
</template>
```
