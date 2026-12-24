---
skill: element-plus
title: Dialog
category: 反馈
names: [Dialog]
summary: 居中模态弹窗，v-model 控制显隐，重置与请求必须放 @closed 而非 @close
---

# `Dialog`

> Element Plus（element-plus）· 分类：反馈 · [返回目录](../index.md)

## 用途

在页面之上打开一个带遮罩的模态窗口，承载确认信息、表单编辑、局部详情。打开时焦点进入弹窗、背景不可交互，适合必须打断用户当前任务才能完成的动作。

## 何时使用 / 何时不用

- 用：新建/编辑表单（字段 5~15 个），弹窗内完成提交。
- 用：需要用户明确确认的高风险操作说明。
- 用：查看局部详情而不跳转页面，保留列表上下文。
- 不用：侧滑大表单或需要长时间编辑的内容，改用 `Drawer`。
- 不用：只是告知结果，用 `ElMessage`；需要用户二选一，用 `ElMessageBox.confirm`。

## 关键 API

| 属性 / 事件 / 插槽     | 说明与取值               | 默认值或注意事项                             |
| ---------------------- | ------------------------ | -------------------------------------------- |
| `v-model`              | 控制显隐                 | 必写；`before-close` 可拦截关闭              |
| `title`                | 标题文案                 | 也可用 `#header` 完全自定义                  |
| `width`                | 宽度，如 `520px` / `40%` | 默认 `50%`；窄屏需配合 `fullscreen` 或自适应 |
| `close-on-click-modal` | 点击遮罩是否关闭         | 默认 `true`；表单弹窗必须设 `false`          |
| `destroy-on-close`     | 关闭后销毁内容           | 默认 `false`，开启后每次打开重新挂载表单     |
| `before-close`         | 关闭前拦截 `(done)`      | 有未保存内容时在此确认，需手动调 `done()`    |
| `@closed`              | 动画结束、完全关闭后触发 | 重置表单、清空数据的唯一正确时机             |
| `#footer`              | 底部按钮区               | 主按钮放右侧，取消在左                       |

## 使用规范

1. `v-model` 必须是响应式布尔值；禁止用 `ref` 里再套 `.value` 的手写 toggle 造成状态双份。
2. 含表单的弹窗必须加 `destroy-on-close`，并在 `@closed` 里 `resetFields()` 与清空校验。
3. 重置、清空、发请求都放在 `@closed`；`@close` 在动画开始时触发，此时数据仍在渲染会被看到闪烁。
4. 表单弹窗设 `:close-on-click-modal="false"`，避免点击遮罩误关丢失输入。
5. 打开时用 `@open` 或 `nextTick` 聚焦首个输入框，`@opened` 之后再聚焦才拿得到 DOM。
6. 同一页面多个弹窗时用独立 `ref` 与独立 `visible`，禁止复用同一个弹窗实例切换内容，容易出现上次残留。

## 反例

```vue
<!-- 错误：表单弹窗允许点遮罩关闭，且在 @close 里重置（动画期间数据已清空，会闪） -->
<el-dialog v-model="visible" title="编辑" @close="formRef?.resetFields()">
  <el-form ref="formRef" :model="form">...</el-form>
</el-dialog>
```

## 示例

```vue
<script setup lang="ts">
import { nextTick, reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import { ElMessage } from 'element-plus'

const visible = ref(false)
const formRef = ref<FormInstance>()
const form = reactive({ name: '' })
const rules: FormRules = { name: [{ required: true, message: '请输入名称', trigger: 'blur' }] }

async function open() {
  visible.value = true
  await nextTick() // 等内容挂载后聚焦
  formRef.value?.clearValidate()
}

async function submit() {
  try {
    await formRef.value?.validate()
  } catch {
    return // 校验失败是 reject
  }
  ElMessage.success('已保存')
  visible.value = false
}

// 动画结束后再重置，避免关闭过程闪烁
function onClosed() {
  formRef.value?.resetFields()
}
</script>

<template>
  <el-button type="primary" @click="open">编辑</el-button>

  <el-dialog
    v-model="visible"
    title="编辑用户"
    width="520px"
    :close-on-click-modal="false"
    destroy-on-close
    @closed="onClosed"
  >
    <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
      <el-form-item label="名称" prop="name">
        <el-input v-model="form.name" clearable />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" @click="submit">保存</el-button>
    </template>
  </el-dialog>
</template>
```
