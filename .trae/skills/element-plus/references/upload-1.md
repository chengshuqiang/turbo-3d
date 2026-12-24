---
skill: element-plus
title: Upload
category: 组件实例方法
names: [Upload]
summary: 上传实例方法：手动模式 auto-upload=false 后调 submit，abort 取消，clearFiles 只清前端
---

# `Upload`

> Element Plus（element-plus）· 分类：组件实例方法 · [返回目录](../index.md)

## 用途

在手动上传模式下控制上传时机（选完文件后点「保存」才真正上传），并在需要时取消进行中的上传、清空文件列表。这些动作必须通过 `UploadInstance` 完成，无法只靠 `props`。

## 何时使用 / 何时不用

- 用：表单里先选附件，提交时统一上传（`:auto-upload="false"` + `submit()`）。
- 用：用户取消某个正在上传的大文件（`abort()`）。
- 用：切换业务对象时需要清空已选文件（`clearFiles()`）。
- 用：需要在选择文件后手动加入列表（`handleStart(file)`）。
- 不用：选完即传的简单场景，保持 `auto-upload` 默认 `true` 即可。
- 不用：删除服务器上已上传的文件，`clearFiles()` 不负责删远端，需要业务自己调接口。

## 关键 API

| 属性 / 事件 / 插槽     | 说明与取值               | 默认值或注意事项                  |
| ---------------------- | ------------------------ | --------------------------------- |
| `submit()`             | 手动开始上传列表中的文件 | 仅在 `auto-upload=false` 时有意义 |
| `abort(file?)`         | 取消上传（可指定文件）   | 已完成的文件无法取消              |
| `clearFiles(status?)`  | 清空文件列表             | 只清前端列表，不删服务器文件      |
| `handleStart(file)`    | 手动把文件加入列表       | 需要绕过默认选择流程时使用        |
| `handleRemove(file)`   | 手动移除某个文件         | 会触发 `remove` 相关逻辑          |
| `:auto-upload="false"` | 关闭自动上传             | 手动模式的前提                    |
| `v-model:file-list`    | 受控文件列表             | 清空后要同步业务侧状态            |

## 使用规范

1. 手动模式必须同时设 `:auto-upload="false"`，否则选完文件立即上传，`submit()` 变成多余动作。
2. `clearFiles()` 只清前端列表，切换业务对象时还要清理业务侧保存的文件 ID，否则提交会带上旧附件。
3. `abort()` 只能取消进行中的上传，对已成功的文件无效；取消后要从 `file-list` 中移除该项。
4. `submit()` 会一次性上传列表中所有待上传文件，调用前应先做 `before-upload` 校验与数量限制。
5. 提交表单顺序是先 `submit()` 上传、等 `@success` 拿到返回、再提交业务数据，不要并发提交。
6. 模板引用标 `ref<UploadInstance>()`，避免方法名拼错无提示。

## 反例

```vue
<!-- 错误：以为 clearFiles 会删除服务器文件，切换对象后旧附件仍留在后端 -->
<script setup lang="ts">
function switchOrder() {
  uploadRef.value?.clearFiles() // 仅清前端
}
</script>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import type { UploadInstance, UploadUserFile } from 'element-plus'

const uploadRef = ref<UploadInstance>()
const fileList = ref<UploadUserFile[]>([])
const savedIds = ref<string[]>([])

// 手动上传：选文件时不发请求，提交时统一上传
async function submitForm() {
  if (!fileList.value.length) return
  uploadRef.value?.submit() // 触发 http-request
}

function onSuccess(response: { id: string }) {
  savedIds.value.push(response.id) // 保存服务端返回的标识
}

// 切换业务对象：清前端列表 + 清业务标识
function reset() {
  uploadRef.value?.clearFiles()
  savedIds.value = []
}

function cancel(file: UploadUserFile) {
  uploadRef.value?.abort(file)
}
</script>

<template>
  <el-upload
    ref="uploadRef"
    v-model:file-list="fileList"
    :auto-upload="false"
    :limit="5"
    multiple
    @success="onSuccess"
  >
    <el-button>选择附件</el-button>
    <template #tip><div>最多 5 个文件，保存时统一上传</div></template>
  </el-upload>
  <el-button type="primary" @click="submitForm">保存</el-button>
  <el-button @click="reset">重置</el-button>
</template>
```
