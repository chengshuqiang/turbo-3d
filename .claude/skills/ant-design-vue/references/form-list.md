---
skill: ant-design-vue
title: Form.List
category: 数据录入 Data Entry
names: [Form.List]
summary: 动态增删字段，插槽内用 fields 渲染、add 与 remove 操作，子字段 name 必须写数组路径。
---

# `Form.List`

> 返回目录：[index.md](../index.md)

## 用途

管理一组结构相同、数量可变的表单字段（联系人、多规格、子项），解决手动维护数组下标与校验的问题。视觉上是一组可增删的表单项。

## 何时使用 / 何时不用

- 用：可增删的联系人、地址、发票明细。
- 用：数组级最少条数校验。
- 不用：只展示多条只读数据，改用 `Table` 或 `List`。
- 不用：嵌套超过两层，建议拆成子表单组件。

## 关键 API

| 属性 / 事件 / 插槽    | 说明与取值                                  | 默认值或注意事项        |
| --------------------- | ------------------------------------------- | ----------------------- |
| `name`                | 数组字段名                                  | 对应 `model` 中的数组键 |
| `rules`               | 数组级校验规则                              | 可校验最小条数          |
| `#default`            | 参数含 `fields` / `add` / `remove` / `move` | 用它们渲染与操作        |
| `field.key`           | 唯一标识，用于 `:key`                       | 不要用 index            |
| `field.name`          | 当前项索引                                  | 用于拼字段路径          |
| `add()` / `remove(i)` | 追加 / 删除一项                             | 表单值即时更新          |

## 使用规范

1. 按需引入 `import { Form } from 'ant-design-vue'` 后使用 `Form.List`，或全量注册，二选一。
2. `v-for` 的 `:key` 必须用 `field.key`，用 index 会导致删除后错位与输入串行。
3. 子字段 `name` 必须写成 `[field.name, 'xxx']`，用字符串写不进数组。
4. 删除前做二次确认或校验剩余条数，防止误删。

## 反例

```vue
<!-- 错误：用 index 作 key，子字段 name 写成字符串 -->
<a-form-list name="users" v-slot="{ fields }">
  <div v-for="(f, i) in fields" :key="i">
    <a-form-item name="name"><a-input /></a-form-item>
  </div>
</a-form-list>
```

## 示例

```vue
<script setup lang="ts">
import { reactive } from 'vue'
import { Form } from 'ant-design-vue'

const model = reactive({ users: [{ name: '' }] })
</script>

<template>
  <a-form :model="model">
    <a-form-list name="users" :rules="[{ required: true, message: '至少一条' }]">
      <template #default="{ fields, add, remove }">
        <div v-for="field in fields" :key="field.key" style="display: flex; gap: 8px">
          <!-- 子字段路径必须带 field.name -->
          <a-form-item
            :name="[field.name, 'name']"
            :rules="[{ required: true, message: '请输入' }]"
          >
            <a-input v-model:value="model.users[field.name].name" />
          </a-form-item>
          <a-button danger @click="remove(field.name)">删除</a-button>
        </div>
        <a-button type="dashed" block @click="add()">新增一项</a-button>
      </template>
    </a-form-list>
  </a-form>
</template>
```
