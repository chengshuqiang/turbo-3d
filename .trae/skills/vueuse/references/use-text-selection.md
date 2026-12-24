---
skill: vueuse
title: useTextSelection
category: Browser 浏览器
names: [useTextSelection, useObjectUrl, useFileDialog]
summary: 获取用户选中的文本，管理本地文件预览地址，并调用文件选择对话框
---

# `useTextSelection` / `useObjectUrl` / `useFileDialog`

> VueUse（vueuse）· 分类：Browser 浏览器
> 返回目录：[index.md](../index.md)

## 用途

`useTextSelection` 返回当前选区文本、矩形与起止位置（划词工具条、翻译气泡）；`useObjectUrl` 把 `File` / `Blob` 转成可预览的临时 URL 并在变化或卸载时自动 `revokeObjectURL`；`useFileDialog` 以编程方式打开文件选择对话框并拿到 `FileList`。

## 何时使用 / 何时不用

- 用：划词后需要在选区旁浮出"复制/翻译"按钮。
- 用：图片、音视频本地预览，避免手写 `createObjectURL` 忘释放。
- 用：自定义上传按钮（用 `<div>` 当触发器）需要打开文件选择器。
- 不用：只是普通上传，`<input type="file">` 直接写即可。
- 不用：需要拖拽上传，用 `useDropZone`。
- 不用：需要读取选中内容所在的 DOM 结构，直接用 `window.getSelection()` 更灵活。

## 签名与返回值

```ts
const { text, rects, ranges } = useTextSelection()
const objectUrl = useObjectUrl(source)
const { files, open, reset } = useFileDialog(options?)
```

| 参数 / 选项        | 类型                             | 说明与默认值                                      |
| ------------------ | -------------------------------- | ------------------------------------------------- |
| `source`           | `MaybeRef<File \| Blob \| null>` | `useObjectUrl` 的来源，变化时自动重建并释放旧 URL |
| `options.accept`   | `string`                         | 文件类型过滤，如 `'image/*'`                      |
| `options.multiple` | `boolean`                        | 是否多选，默认 `false`                            |
| `options.reset`    | `boolean`                        | 关闭后是否清空上次选择，默认 `true`               |

`useTextSelection` 返回 `text` / `rects` / `ranges`；`useObjectUrl` 返回 `Ref<string | undefined>`；`useFileDialog` 返回 `files`（`Ref<FileList | null>`）、`open()` / `reset()`。

## 使用规范

1. `useTextSelection` 只在选区发生变化时更新，点击空白处清空选区后 `text` 变为空串，浮层要随之隐藏。
2. 浮层定位用 `rects[0]` 的 `top` / `left` 并叠加 `scrollY`，否则页面滚动后位置偏移。
3. `text` 是纯文本，不含内部换行格式；需要保留下结构的选区用 `ranges`。
4. `useObjectUrl` 必须在挂载后使用，且**不要**自己再调用 `URL.revokeObjectURL`，否则会二次释放。
5. `objectUrl` 为 `undefined` 时要给占位，`<img src="">` 会触发对当前页面的额外请求。
6. 大文件不要用 objectURL 直接塞进 `canvas` 处理，先校验尺寸与类型，避免内存峰值。
7. `useFileDialog` 的 `files` 是 `FileList`，不是数组，遍历或 `map` 前需 `Array.from`。
8. SSR 安全：三者都依赖 `window` / `document`，只在客户端调用；`useFileDialog` 必须由用户手势触发 `open()`。

## 反例

```ts
// 错误：手动释放 useObjectUrl 生成的 URL，后续再访问会失效
const url = useObjectUrl(file);
URL.revokeObjectURL(url.value!);

// 错误：fileList 当数组直接用
const { files } = useFileDialog();
files.value.map(...); // FileList 没有 map
```

## 示例

```vue
<script setup lang="ts">
import { useFileDialog, useObjectUrl, useTextSelection } from '@vueuse/core'
import { computed, ref } from 'vue'

// 划词浮层：按选区矩形定位
const { text, rects } = useTextSelection()
const toolbarStyle = computed(() => {
  const rect = rects.value[0]
  if (!rect || !text.value.trim()) return { display: 'none' }
  return {
    display: 'block',
    left: `${rect.left}px`,
    top: `${rect.top + window.scrollY - 40}px`, // 叠加滚动偏移
  }
})

// 本地预览：URL 由 composable 自动释放
const file = ref<File | null>(null)
const previewUrl = useObjectUrl(file)

const { files, open } = useFileDialog({ accept: 'image/*', multiple: false })
function onPick() {
  const picked = files.value ? Array.from(files.value)[0] : null
  if (picked) file.value = picked
}
</script>

<template>
  <article>
    选中任意文字试试。
    <div class="toolbar" :style="toolbarStyle">已选：{{ text }}</div>
  </article>

  <button @click="open()">选择图片</button>
  <button @click="onPick">确认所选文件</button>
  <img v-if="previewUrl" :src="previewUrl" alt="预览" />
  <div v-else class="placeholder">暂无预览</div>
</template>
```
