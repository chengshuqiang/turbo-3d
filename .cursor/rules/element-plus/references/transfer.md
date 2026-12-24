---
skill: element-plus
title: Transfer
category: 表单（Form）
names: [Transfer]
summary: 穿梭框迁移选项，数据必须是扁平 { key, label, disabled }，v-model 为目标侧 key
---

# `Transfer`

> Element Plus（element-plus）· 分类：表单（Form） · [返回目录](../index.md)

## 用途

左右两栏列表，用户通过箭头按钮把选项在「待选」与「已选」之间来回移动，直观表达「哪些被纳入了」。适合权限分配、成员选择、字段显隐配置这类需要同时看到「已选 / 未选」的场景。

## 何时使用 / 何时不用

- 用：需要同时展示候选与已选，并反复增减（角色权限、可见字段）。
- 用：选项数量在 10~200 之间，两栏可以滚动浏览。
- 用：需要按关键字过滤左右两栏（`filterable`）。
- 不用：只需要选几个值，用 `Select` 多选更省空间。
- 不用：数据是树形层级，用 `Tree` 配复选框，穿梭框只支持扁平结构。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                           | 默认值或注意事项                               |
| ------------------ | ------------------------------------ | ---------------------------------------------- |
| `v-model`          | 目标侧（右侧）的 key 数组            | 不是全部 key，只包含已选项                     |
| `data`             | 数据源                               | 每项必须是 `{ key, label, disabled }` 扁平对象 |
| `props`            | 字段映射 `{ key, label, disabled }`  | 字段名不一致时必须映射，否则 key 取不到        |
| `titles`           | 两栏标题 `[左, 右]`                  | 明确写出业务含义（待选 / 已选）                |
| `filterable`       | 两栏可搜索                           | 默认 `false`，选项多时必须开启                 |
| `target-order`     | 右侧排序策略                         | 默认 `original`，可选 `push` / `unshift`       |
| `@change`          | 变化 `(value, direction, movedKeys)` | 可据此判断新增还是移除                         |
| `#default`         | 自定义选项渲染 `{ option }`          | 只能渲染单行，复杂结构会被压缩                 |

## 使用规范

1. `data` 必须是扁平数组，带 `children` 的树形数据不会展开，层级数据应改用 `Tree`。
2. `key` 必须在整体范围内唯一且稳定，用 `label` 当 key 会在改名后丢失选择。
3. 后端只想要「已选」时直接提交 `v-model`；需要区分新增/移除时用 `@change` 的 `movedKeys` 与 `direction`。
4. 选项超过 30 条必须开启 `filterable`，否则用户要在两栏里长距离滚动查找。
5. `disabled` 项在两栏都不可选中，用于表达「无权限」或「必选项」，需在标题旁给说明。
6. 数据异步加载时要保证 `v-model` 里的 key 都能在 `data` 中找到，否则已选栏会显示为空。

## 反例

```vue
<!-- 错误：传了树形数据，穿梭框无法展开子节点，只显示第一层且 key 重复 -->
<el-transfer v-model="checked" :data="treeData" />
<!-- treeData: [{ key: 'a', label: 'A', children: [...] }] -->
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

// 后端返回 { id, name, locked }，用 props 做映射
const fields = ref([
  { id: 'name', name: '姓名', locked: false },
  { id: 'phone', name: '手机号', locked: false },
  { id: 'idCard', name: '身份证号', locked: true },
])
const visibleFields = ref<string[]>(['name', 'phone'])

function onChange(value: string[]) {
  // 真实项目：await api.saveFields(value)
}
</script>

<template>
  <el-transfer
    v-model="visibleFields"
    :data="fields"
    :props="{ key: 'id', label: 'name', disabled: 'locked' }"
    :titles="['可选字段', '已展示字段']"
    filterable
    target-order="original"
    @change="onChange"
  />
</template>
```
