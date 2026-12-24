---
skill: element-plus
title: Form
category: 组件实例方法
names: [Form]
summary: 表单实例方法：validate 返回 Promise，validateField 局部校验，resetFields 重置已绑 prop 字段
---

# `Form`

> Element Plus（element-plus）· 分类：组件实例方法 · [返回目录](../index.md)

## 用途

通过组件实例操作整个表单：触发全量 / 局部校验、重置字段、清除错误提示、滚动定位到出错字段。这些方法只能在拿到 `FormInstance` 后调用，是实现「提交前校验」「分步校验」「错误定位」的基础。

## 何时使用 / 何时不用

- 用：提交前 `await validate()`，失败则中止请求。
- 用：分步表单只校验当前步字段（`validateField(['a','b'])`）。
- 用：弹窗关闭后重置（`resetFields()`）或只清错误（`clearValidate()`）。
- 用：长表单校验失败后定位（`scrollToField(prop)`）。
- 不用：单个字段的实时校验，交给 `FormItem` 的 `rules` + `trigger`。
- 不用：需要脱离 `Form` 手动校验，说明表单结构设计有问题，应先补齐 `model` 与 `prop`。

## 关键 API

| 属性 / 事件 / 插槽                | 说明与取值                 | 默认值或注意事项                   |
| --------------------------------- | -------------------------- | ---------------------------------- |
| `validate(callback?)`             | 校验全部字段，返回 Promise | 失败是 reject，必须 `try/catch`    |
| `validateField(props, callback?)` | 校验指定字段               | 参数为 `prop` 字符串或数组         |
| `resetFields(props?)`             | 重置字段值与校验状态       | 只重置绑定了 `prop` 的字段         |
| `clearValidate(props?)`           | 只清除校验提示             | 不改变字段值，适合「重新编辑」     |
| `scrollToField(prop)`             | 滚动到指定字段             | 常配合 `validate` 失败后的首个错误 |
| `fields`                          | 当前注册的字段集合         | 结构随版本可能变化，不宜依赖       |

## 使用规范

1. 模板引用必须标注 `ref<FormInstance>()`，否则实例方法没有类型提示。
2. `validate()` 失败是 reject，必须 `try/catch` 并 `return`，不能捕获后继续提交。
3. `validateField` 只校验传入字段，适合分步表单；不要用它替代整体校验。
4. `resetFields()` 依赖 `prop` 绑定：自定义控件未绑 `prop` 时不会被清空，需要手动重置。
5. 弹窗场景的重置要放在 `@closed`，`@close` 时动画未结束，重置会出现内容闪空。
6. `scrollToField` 需要表单在可滚动容器内才有意义，容器必须有 `overflow` 与固定高度。

## 反例

```vue
<!-- 错误：resetFields 期望清空全部字段，但其中两项没绑定 prop，重置后仍是旧值 -->
<el-form ref="formRef" :model="form">
  <el-form-item label="名称" prop="name"><el-input v-model="form.name" /></el-form-item>
  <el-form-item label="备注"><el-input v-model="form.remark" /></el-form-item>
</el-form>
```

## 示例

```vue
<script setup lang="ts">
import { reactive, ref } from 'vue'
import type { FormInstance } from 'element-plus'

const formRef = ref<FormInstance>()
const form = reactive({ name: '', email: '', remark: '' })
const step = ref(0)

// 分步校验：只校验当前步的字段
async function nextStep() {
  try {
    await formRef.value?.validateField(['name', 'email'])
    step.value += 1
  } catch {
    formRef.value?.scrollToField('name') // 定位到首个错误
  }
}

// 提交：全量校验
async function submit() {
  try {
    await formRef.value?.validate()
  } catch {
    return // 失败直接返回
  }
  await api.save({ ...form })
}

// 只清除错误提示，保留用户输入
function reedit() {
  formRef.value?.clearValidate()
}
</script>

<template>
  <el-form ref="formRef" :model="form" label-width="80px">
    <el-form-item label="名称" prop="name"><el-input v-model="form.name" /></el-form-item>
    <el-form-item label="邮箱" prop="email"><el-input v-model="form.email" /></el-form-item>
    <el-form-item label="备注" prop="remark"><el-input v-model="form.remark" /></el-form-item>
    <el-button type="primary" @click="step === 0 ? nextStep() : submit()">下一步</el-button>
  </el-form>
</template>
```
