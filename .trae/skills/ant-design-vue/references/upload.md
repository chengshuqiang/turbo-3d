---
skill: ant-design-vue
title: Upload
category: 数据录入 Data Entry
names: [Upload]
summary: 文件上传用 before-upload 校验类型与大小，custom-request 接管上传，file-list 受控更新进度状态。
---

# `Upload`

> 返回目录：[index.md](../index.md)

## 用途

选择并上传文件，展示进度与结果，解决附件、头像、批量导入等文件处理问题。视觉上是按钮或拖拽区加文件列表。

## 何时使用 / 何时不用

- 用：头像、附件、导入文件的选取与上传。
- 用：需要展示上传进度与失败重试。
- 不用：只需选择本地文件不涉及上传，用原生 `input[type=file]`。
- 不用：图片浏览与预览，改用 `Image`。

## 关键 API

| 属性 / 事件 / 插槽    | 说明与取值                      | 默认值或注意事项          |
| --------------------- | ------------------------------- | ------------------------- |
| `fileList`            | 文件列表，配 `v-model:fileList` | 受控，需在 `@change` 回写 |
| `action`              | 上传地址                        | 与 `customRequest` 二选一 |
| `customRequest`       | 自定义上传函数                  | 需要鉴权头或签名时使用    |
| `beforeUpload`        | 校验，返回 `false` 阻止上传     | 类型与大小在此校验        |
| `@change`             | 状态变化（上传中/完成/失败）    | 同步 `fileList` 用        |
| `maxCount` / `accept` | 最大数量 / 接受类型             | `accept` 仅为前端提示     |

## 使用规范

1. 按需引入 `import { Upload } from 'ant-design-vue'`，或入口全量注册，二选一。
2. `before-upload` 校验类型与大小并返回 `false`，服务端仍需二次校验。
3. 用 `custom-request` 时必须调用 `onSuccess` / `onError`，否则状态停在上传中。
4. `file-list` 受控后要在 `@change` 中整体回写，只追加不替换会导致进度不动。

## 反例

```vue
<!-- 错误：custom-request 没有回调，进度永远卡在上传中 -->
<a-upload :custom-request="(o) => fetch('/api/upload', { method: 'POST', body: o.file })" />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Upload, message } from 'ant-design-vue'

const fileList = ref<any[]>([])
// 前端先校验类型与大小
const beforeUpload = (file: File) => {
  const ok = ['image/png', 'image/jpeg'].includes(file.type) && file.size / 1024 / 1024 < 2
  if (!ok) message.error('仅支持 2MB 内的 PNG/JPG')
  return ok
}
// 自定义上传必须回调，否则状态不结束
const customRequest = async (opt: any) => {
  try {
    const fd = new FormData()
    fd.append('file', opt.file)
    const res = await fetch('/api/upload', { method: 'POST', body: fd })
    opt.onSuccess(await res.json())
  } catch (e) {
    opt.onError(e)
  }
}
</script>

<template>
  <a-upload
    v-model:fileList="fileList"
    :before-upload="beforeUpload"
    :custom-request="customRequest"
    :max-count="3"
    accept="image/png,image/jpeg"
    list-type="picture"
  >
    <a-button>选择图片</a-button>
  </a-upload>
</template>
```
