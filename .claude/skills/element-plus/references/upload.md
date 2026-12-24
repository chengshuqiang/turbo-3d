---
skill: element-plus
title: Upload
category: 表单（Form）
names: [Upload]
summary: 文件上传组件，用 http-request 接管请求、before-upload 校验类型与大小
---

# `Upload`

> Element Plus（element-plus）· 分类：表单（Form） · [返回目录](../index.md)

## 用途

提供点击或拖拽选择文件并上传的能力，展示上传进度、文件列表与删除操作，支持多选、限制数量、图片卡片预览。默认自带 `action` 直传，但业务里通常用 `http-request` 接管以统一加 token、处理返回结构。

## 何时使用 / 何时不用

- 用：附件、图片、导入文件的业务上传。
- 用：需要上传前校验大小与类型（`before-upload`）。
- 用：需要手动提交（先选文件，点保存才上传），用 `:auto-upload="false"`。
- 不用：只需要展示已有文件，用 `Image` 或 `Link`。
- 不用：上传的是超大数据或需要断点续传，自行封装分片上传库。

## 关键 API

| 属性 / 事件 / 插槽   | 说明与取值                    | 默认值或注意事项                                           |
| -------------------- | ----------------------------- | ---------------------------------------------------------- |
| `http-request`       | 自定义上传函数 `(options)`    | 接管后可统一加鉴权头；必须调用 `options.onSuccess/onError` |
| `before-upload`      | 上传前校验，返回 `false` 阻止 | 必须同时校验大小与 `MIME` 类型                             |
| `auto-upload`        | 选择后是否立即上传            | 默认 `true`；手动模式需调 `submit()`                       |
| `action`             | 默认上传地址                  | 不接管 `http-request` 时必填，否则静默失败                 |
| `v-model:file-list`  | 已选 / 已上传文件列表         | 受控，删除时要同步更新                                     |
| `limit`              | 最大文件数                    | 默认不限，超限触发 `@exceed`                               |
| `accept`             | 选择框类型过滤                | 只是前端提示，必须配合后端校验                             |
| `list-type` + `drag` | 列表样式与拖拽上传            | `picture-card` 适合图片，`drag` 适合大文件                 |

## 使用规范

1. 生产环境必须用 `http-request` 接管，或至少显式配置 `action`；指向未配置地址会静默失败且无提示。
2. `before-upload` 必须返回 `false` 阻止非法文件，并且同时校验大小与真实类型（不能只看扩展名）。
3. 使用 `http-request` 时必须调用 `onSuccess` / `onError`，否则进度与状态永远停在 `uploading`。
4. `limit` 超限要在 `@exceed` 里给出提示，并提示用户先删除已有文件。
5. `v-model:file-list` 是受控的，删除文件时既要移除列表项也要同步后端，避免「界面删了但仍提交」。
6. 上传成功后保留服务端返回的 `url` / `id` 到 `file.response`，表单提交只传这些标识，不要传 `File` 对象。

## 反例

```vue
<!-- 错误：自定义上传后没有调用 onSuccess，进度条永远卡在 uploading -->
<script setup lang="ts">
async function httpRequest({ file }: UploadRequestOptions) {
  const formData = new FormData()
  formData.append('file', file)
  await api.upload(formData) // 没有 onSuccess / onError，状态不会结束
}
</script>
<el-upload :http-request="httpRequest" />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import type { UploadFile, UploadRawFile, UploadRequestOptions } from 'element-plus'
import { ElMessage } from 'element-plus'

const fileList = ref<UploadFile[]>([])
const MAX_SIZE = 5 * 1024 * 1024

function beforeUpload(file: UploadRawFile) {
  if (file.size > MAX_SIZE) {
    ElMessage.error('单个文件不能超过 5MB')
    return false // 阻止上传
  }
  if (!['image/png', 'image/jpeg'].includes(file.type)) {
    ElMessage.error('仅支持 PNG / JPG')
    return false
  }
  return true
}

// 接管上传，统一加鉴权并回调结果
async function httpRequest(options: UploadRequestOptions) {
  const formData = new FormData()
  formData.append('file', options.file)
  try {
    const res = await api.upload(formData)
    options.onSuccess(res) // 必须回调，否则状态不结束
  } catch (error) {
    options.onError(error as Error)
    ElMessage.error('上传失败，请重试')
  }
}
</script>

<template>
  <el-upload
    v-model:file-list="fileList"
    :http-request="httpRequest"
    :before-upload="beforeUpload"
    :limit="3"
    accept="image/png,image/jpeg"
    list-type="picture-card"
    @exceed="ElMessage.warning('最多上传 3 个文件')"
  >
    <template #tip>
      <div class="tip">支持 PNG / JPG，单个不超过 5MB，最多 3 个</div>
    </template>
  </el-upload>
</template>
```
