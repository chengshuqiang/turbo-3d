---
skill: ant-design-vue
title: Form.useForm()
category: 组合式 API / Hooks
names: [Form.useForm()]
summary: 在 script 中操作表单的入口，创建后调用 validateFields 与 resetFields，不要与模板 ref 混用。
---

# `Form.useForm()`

> 返回目录：[index.md](../index.md)

## 用途

在 `<script setup>` 中获取表单实例，用于主动校验、重置、赋值与滚动定位，解决模板 `ref` 在组合式函数里难以传递的问题。不渲染任何内容。

## 何时使用 / 何时不用

- 用：提交前需要 `await form.validateFields()` 做自定义流程。
- 用：弹窗或抽屉关闭后需要 `resetFields()` 复位。
- 不用：普通提交，按钮写 `html-type="submit"` 交给 `@finish` 即可。
- 不用：跨组件访问表单，改用 `defineExpose` 暴露实例。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                    | 默认值或注意事项            |
| ------------------ | ----------------------------- | --------------------------- |
| `Form.useForm()`   | 返回 `[form]`，只用第一个元素 | 在 `setup` 顶层调用         |
| `validateFields()` | 校验全部或指定字段            | 失败会 reject，需 try/catch |
| `resetFields()`    | 重置并清除校验                | 传字段名可只重置部分        |
| `setFieldsValue()` | 局部赋值                      | 不触发校验                  |
| `scrollToField()`  | 滚动并聚焦字段                | 长表单定位错误时使用        |
| `getFieldsValue()` | 读取当前值                    | 参数控制是否含未注册字段    |

## 使用规范

1. 按需引入 `import { Form } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 模板写 `:form="form"` 即可，不要再绑 `ref`，两套实例会互相覆盖。
3. 必须在 `setup` 顶层调用，放进 `onMounted` 或事件里会拿到无效实例。
4. `validateFields()` 失败会抛异常，必须 `try/catch` 并处理定位。

## 反例

```vue
<script setup lang="ts">
// 错误：同时使用模板 ref 与 useForm 两套实例，操作的不是同一个表单
const [form] = Form.useForm()
const formRef = ref()
</script>
```

## 示例

```vue
<script setup lang="ts">
import { reactive } from 'vue'
import { Form, message } from 'ant-design-vue'

// setup 顶层创建，模板只需 :form="form"
const [form] = Form.useForm()
const model = reactive({ name: '' })

const submit = async () => {
  try {
    await form.validateFields()
    message.success('校验通过')
  } catch {
    // 校验失败时定位到错误项
    form.scrollToField('name')
  }
}
</script>

<template>
  <a-form :form="form" :model="model">
    <a-form-item label="名称" name="name" :rules="[{ required: true, message: '请输入名称' }]">
      <a-input v-model:value="model.name" />
    </a-form-item>
    <a-button type="primary" @click="submit">提交</a-button>
  </a-form>
</template>
```
