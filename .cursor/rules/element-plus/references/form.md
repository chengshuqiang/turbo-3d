---
skill: element-plus
title: Form
category: 表单（Form）
names: [Form, FormItem]
summary: 表单容器与表单项，model、prop、v-model 三者字段名必须完全一致才能校验
---

# `Form` / `FormItem`

> Element Plus（element-plus）· 分类：表单（Form） · [返回目录](../index.md)

## 用途

把一组输入控件组织成可统一布局、统一校验的表单。`Form` 提供 `model` 数据源与 `rules` 校验规则，`FormItem` 负责标签、必填星号、错误提示与布局。它是后台录入类页面的基础骨架。

## 何时使用 / 何时不用

- 用：新增 / 编辑表单，需要必填、格式、长度等校验与错误提示。
- 用：需要统一 `label-width`、`label-position`、`size` 的成组字段。
- 用：需要「整体校验通过才提交」「单字段校验」「重置」等能力。
- 不用：只有 1~2 个输入且无需校验，直接放 `Input` 或 `Select` 即可。
- 不用：查询条件区不需要校验时用 `inline` 模式，或直接用 `Space` 布局。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                          | 默认值或注意事项                        |
| ------------------ | ----------------------------------- | --------------------------------------- |
| `model`            | 表单数据对象                        | 必填；只接对象，不能传 `ref` 里的原始值 |
| `rules`            | 校验规则对象                        | 键名必须与 `FormItem` 的 `prop` 一致    |
| `label-width`      | 标签宽度，如 `96px`                 | 统一设置，避免逐项写                    |
| `inline`           | 行内表单                            | 默认 `false`，用于查询条件区            |
| `disabled`         | 整体禁用                            | 只读详情页可用它一次性禁用全部控件      |
| `scroll-to-error`  | 校验失败滚动到首个错误              | 默认 `false`，长表单建议开启            |
| `@validate`        | 校验回调 `(prop, isValid, message)` | 单个字段校验完成时触发                  |
| `FormItem` `prop`  | 字段路径                            | 必须与 `model` 字段同名，嵌套写 `a.b`   |

## 使用规范

1. `Form.model`、`FormItem.prop`、控件 `v-model` 三者字段名必须完全一致，`prop` 写错时校验恒通过。
2. 模板引用必须标注 `ref<FormInstance>()`，禁止 `ref<any>`，否则实例方法没有类型提示。
3. `validate()` 失败是 reject，必须 `try/catch`，`catch` 里静默 `return`，不要继续提交。
4. 动态必填（如「其他」才填说明）用 `rules` 里的 `validator` 按条件判断，禁止靠 `v-if` 删表单项绕过校验。
5. 重置用 `resetFields()`，它只重置绑定了 `prop` 的字段；未绑 `prop` 的自定义控件要手动清空。
6. 嵌套对象字段用 `'user.name'` 形式的 `prop`，数组用 `'items.0.name'`，不要拆成多个平级 `model`。

## 反例

```vue
<!-- 错误：prop 写成 nickname，与字段 name 不一致，校验永远通过 -->
<el-form :model="form" :rules="rules">
  <el-form-item label="昵称" prop="nickname">
    <el-input v-model="form.name" />
  </el-form-item>
</el-form>
```

## 示例

```vue
<script setup lang="ts">
import { reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import { ElMessage } from 'element-plus'

const formRef = ref<FormInstance>()
const form = reactive({ name: '', email: '', remark: '' })

const rules: FormRules = {
  name: [{ required: true, message: '请输入名称', trigger: 'blur' }],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '邮箱格式不正确', trigger: ['blur', 'change'] },
  ],
}

async function submit() {
  try {
    await formRef.value?.validate()
  } catch {
    return // 校验失败是 reject
  }
  await api.save({ ...form })
  ElMessage.success('已保存')
}
</script>

<template>
  <el-form ref="formRef" :model="form" :rules="rules" label-width="96px" scroll-to-error>
    <el-form-item label="名称" prop="name">
      <el-input v-model="form.name" clearable />
    </el-form-item>
    <el-form-item label="邮箱" prop="email">
      <el-input v-model="form.email" clearable />
    </el-form-item>
    <el-form-item label="备注" prop="remark">
      <el-input v-model="form.remark" type="textarea" :rows="3" />
    </el-form-item>
    <el-form-item>
      <el-button type="primary" @click="submit">保存</el-button>
      <el-button @click="formRef?.resetFields()">重置</el-button>
    </el-form-item>
  </el-form>
</template>
```
