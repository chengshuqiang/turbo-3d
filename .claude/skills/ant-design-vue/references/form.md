---
skill: ant-design-vue
title: Form
category: 数据录入 Data Entry
names: [Form]
summary: 表单容器统一 model 与 rules，提交走 finish 而非手写校验，标签宽度与布局全局保持一致。
---

# `Form`

> 返回目录：[index.md](../index.md)

## 用途

承载一组录入控件，提供布局、校验、错误展示与提交聚合，解决散装输入框的同步与校验问题。视觉上是标签与控件按网格对齐的区域。

## 何时使用 / 何时不用

- 用：新增/编辑表单，需要校验与统一提交。
- 用：查询条件区，配合 `layout="inline"`。
- 不用：单个搜索框，直接用 `Input` 加事件更轻。
- 不用：只做只读展示，改用 `Descriptions`。

## 关键 API

| 属性 / 事件 / 插槽   | 说明与取值                           | 默认值或注意事项         |
| -------------------- | ------------------------------------ | ------------------------ |
| `model`              | 表单数据对象                         | 必须传，否则无法双向绑定 |
| `rules`              | 校验规则对象                         | 键为字段路径             |
| `layout`             | `horizontal` / `vertical` / `inline` | 查询区用 `inline`        |
| `@finish`            | 校验通过后提交                       | 不要用 `@submit` 自己拦  |
| `@finishFailed`      | 校验失败回调                         | 用于滚动到错误项         |
| `scrollToFirstError` | 失败时滚动到首个错误                 | 长表单建议开启           |

## 使用规范

1. 按需引入 `import { Form } from 'ant-design-vue'`，或入口全量注册，二选一。
2. `:model` 必须与 `a-form-item` 的 `name` 路径严格对应，否则值不会写回。
3. 提交用 `@finish`，按钮写 `html-type="submit"`，不要自己写 `@click` 再校验。
4. 校验规则就近写在项内 `rules`，只有跨字段规则才放表单级。
5. 提交期间用按钮 `:loading` 或 `:disabled` 锁住表单，避免重复提交。
6. 编辑回填要在数据就绪后赋值，过早赋值会被后续重置覆盖。

## 反例

```vue
<!-- 错误：没绑 model，name 写了也无法写回；按钮又手写校验 -->
<a-form ref="formRef">
  <a-form-item name="email"><a-input v-model:value="email" /></a-form-item>
  <a-button @click="formRef.validate()">提交</a-button>
</a-form>
```

## 示例

```vue
<script setup lang="ts">
import { reactive, ref } from 'vue'
import { Form } from 'ant-design-vue'

const formRef = ref()
const model = reactive({ email: '' })
const rules = { email: [{ required: true, message: '请输入邮箱', trigger: 'blur' }] }

// 校验通过才会进入 @finish
const onFinish = async (values: any) => {
  await fetch('/api/user', { method: 'POST', body: JSON.stringify(values) })
  formRef.value.resetFields()
}
</script>

<template>
  <a-form ref="formRef" :model="model" :rules="rules" layout="vertical" @finish="onFinish">
    <a-form-item label="邮箱" name="email"><a-input v-model:value="model.email" /></a-form-item>
    <a-button type="primary" html-type="submit">提交</a-button>
  </a-form>
</template>
```
