---
skill: ant-design-vue
title: Form.Item
category: 数据录入 Data Entry
names: [Form.Item]
summary: 表单项的 name 对应 model 字段路径，嵌套用数组，非 value 属性的控件要声明 value-prop-name。
---

# `Form.Item`

> 返回目录：[index.md](../index.md)

## 用途

包裹单个字段的标签、控件与校验信息，负责值的注入与错误展示，解决表单字段零散声明的问题。视觉上是左标签右控件的行结构。

## 何时使用 / 何时不用

- 用：表单里每个录入字段都应被它包裹。
- 用：需要字段级校验规则与错误提示。
- 不用：不参与数据收集的内容（按钮），可不加 `name`。
- 不用：只读详情展示，改用 `Descriptions`。

## 关键 API

| 属性 / 事件 / 插槽   | 说明与取值             | 默认值或注意事项           |
| -------------------- | ---------------------- | -------------------------- |
| `name`               | 字段路径，字符串或数组 | 必须与 `model` 结构一致    |
| `label`              | 标签文案               | 也可用 `#label` 插槽       |
| `rules`              | 校验规则数组           | 就近声明便于维护           |
| `hasFeedback`        | 布尔，显示校验图标     | 模板写 `has-feedback`      |
| `valuePropName`      | 子控件的值属性名       | `Switch` 写 `checked`      |
| `noStyle` / `#extra` | 不渲染外层 / 说明文案  | `noStyle` 的错误需父级承接 |

## 使用规范

1. 按需引入 `import { Form } from 'ant-design-vue'` 后使用 `Form.Item`，或全量注册，二选一。
2. `name` 必须等于 `model` 字段路径：嵌套写 `['user', 'name']`，数组项写 `[field.name, 'key']`。
3. 非 value 属性控件必须声明 `value-prop-name`，如 `Switch` 用 `checked`。
4. `rules` 的 `message` 要与语言包一致，不要依赖默认英文提示。
5. 不加 `name` 的项不参与取值与校验，按钮类内容可直接放入。
6. `no-style` 用于嵌套联动布局，其错误需由父级 `Form.Item` 承接，否则不显示。

## 反例

```vue
<!-- 错误：name 用点号字符串，值不会写回 model.user.name -->
<a-form-item label="姓名" name="user.name">
  <a-input v-model:value="model.user.name" />
</a-form-item>
```

## 示例

```vue
<script setup lang="ts">
import { reactive } from 'vue'
import { Form } from 'ant-design-vue'

const model = reactive({ user: { name: '' }, enabled: true })
const rules = { name: [{ required: true, message: '请输入姓名', trigger: 'blur' }] }
</script>

<template>
  <a-form :model="model" :rules="rules">
    <!-- 嵌套字段用数组路径 -->
    <a-form-item label="姓名" name="['user', 'name']" has-feedback>
      <a-input v-model:value="model.user.name" />
    </a-form-item>
    <!-- Switch 的值属性是 checked -->
    <a-form-item label="启用" name="enabled" :value-prop-name="'checked'">
      <a-switch v-model:checked="model.enabled" />
    </a-form-item>
  </a-form>
</template>
```
