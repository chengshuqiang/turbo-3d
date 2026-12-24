---
skill: ant-design-vue
title: Modal
category: 反馈 Feedback
names: [Modal]
summary: 模态框用 v-model:open 受控，提交期间 confirm-loading 防重复，关闭时销毁内容以复位表单。
---

# `Modal`

> 返回目录：[index.md](../index.md)

## 用途

在页面之上叠加一层需要用户处理的内容（确认、表单、说明），阻止用户继续操作背后页面。视觉上是居中卡片加半透明遮罩。

## 何时使用 / 何时不用

- 用：破坏性操作的二次确认。
- 用：需要填写少量信息的弹窗表单。
- 不用：表单字段多或内容长，改用 `Drawer`。
- 不用：只是操作结果反馈，改用 `message` 或 `notification`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                  | 默认值或注意事项               |
| ------------------ | --------------------------- | ------------------------------ |
| `open`             | 是否显示，配 `v-model:open` | 旧 `visible` 不要再用          |
| `@ok` / `@cancel`  | 确定 / 取消回调             | 不会自动关闭，需手动置 `false` |
| `confirmLoading`   | 确定按钮加载态              | 提交期间必须开启               |
| `destroyOnClose`   | 关闭时销毁内容              | 表单弹窗建议开启               |
| `maskClosable`     | 点遮罩是否关闭              | 表单弹窗建议 `false`           |
| `#footer`          | 自定义底部按钮              | 需要非标按钮时使用             |

## 使用规范

1. 按需引入 `import { Modal } from 'ant-design-vue'`，或入口全量注册，二选一。
2. `@ok` 里不会自动关闭，成功后必须手动把 `open` 置为 `false`。
3. 提交期间开启 `:confirm-loading`，否则网络慢时会被连续点击多次。
4. 表单弹窗加 `destroy-on-close` 并在关闭时复位数据，防止脏值串场。

## 反例

```vue
<!-- 错误：@ok 里不关闭也不加 loading，网络慢会被提交多次 -->
<a-modal v-model:open="open" title="提交" @ok="save">
  <a-input v-model:value="form.name" />
</a-modal>
```

## 示例

```vue
<script setup lang="ts">
import { reactive, ref } from 'vue'
import { Modal, message } from 'ant-design-vue'

const open = ref(false)
const loading = ref(false)
const form = reactive({ name: '' })

const onOk = async () => {
  loading.value = true
  try {
    await new Promise((r) => setTimeout(r, 500))
    message.success('保存成功')
    open.value = false
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <a-button type="primary" @click="open = true">编辑</a-button>
  <a-modal
    v-model:open="open"
    title="编辑名称"
    :confirm-loading="loading"
    :mask-closable="false"
    destroy-on-close
    @ok="onOk"
  >
    <a-input v-model:value="form.name" placeholder="名称" />
  </a-modal>
</template>
```
