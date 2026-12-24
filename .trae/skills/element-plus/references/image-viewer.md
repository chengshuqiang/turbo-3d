---
skill: element-plus
title: ImageViewer
category: 数据展示
names: [ImageViewer]
summary: 独立的图片大图预览组件，传 url-list 并按需控制显隐，用于无 el-image 场景的图片查看
---

# `ImageViewer`

> Element Plus（element-plus）· 分类：数据展示 · [返回目录](../index.md)

## 用途

以全屏遮罩形式查看大图，支持缩放、旋转、切换上一张 / 下一张。它是 `Image` 组件内置预览能力被单独抽出的形态，用于图片不是通过 `el-image` 渲染的场景：表格里的缩略图列、附件列表、富文本里的图片、自定义卡片封面。

## 何时使用 / 何时不用

- 用：列表 / 表格里点击任意缩略图，按当前索引打开大图并支持左右切换。
- 用：附件、凭证类图片需要放大查看细节。
- 用：图片由后端直接给 URL 数组，没有用 `el-image` 渲染。
- 不用：单张图片要预览，直接用 `Image` 的 `:preview-src-list`。
- 不用：需要下载、批量操作、图片信息面板，用 `Dialog` + 自定义布局。
- 不用：图标、头像等小图，直接渲染即可。

## 关键 API

| 属性 / 事件           | 说明与取值                  | 默认值或注意事项                                           |
| --------------------- | --------------------------- | ---------------------------------------------------------- |
| `url-list`            | `string[]` 图片地址数组     | 必填；数组为空时不要渲染组件                               |
| `initial-index`       | 初始显示第几张（从 0 开始） | 点击缩略图时传该图在数组中的下标                           |
| `z-index`             | 遮罩层级                    | 与页面弹层叠加时按需提高                                   |
| `infinite`            | 是否循环切换                | 默认 `false`，首尾不循环更符合预期                         |
| `hide-on-click-modal` | 点击遮罩是否关闭            | 默认 `false`；详情核对场景建议保持 `false`                 |
| `teleported`          | 是否挂到 `body`             | 表格 / 弹窗内使用时设为 `true`，避免被父级 `overflow` 裁切 |
| `@close`              | 关闭回调                    | 必须在这里把控制显隐的变量置 `false`                       |

## 使用规范

1. 显隐由业务状态控制（`v-if` 或 `v-show` 配合组件自身关闭事件），`@close` 里必须复位，否则遮罩再点其他图不刷新。
2. 点击缩略图时同时传 `url-list` 与 `initial-index`，只传地址会导致每次都从第一张开始。
3. 组件内嵌在表格或 `Dialog` 中时加 `teleported`，否则会被父容器 `overflow: hidden` 裁掉。
4. 图片地址必须是浏览器可直接访问的完整 URL 或带签名的临时地址；若是后端二进制流，先用 `URL.createObjectURL` 生成并在关闭后 `revokeObjectURL`，避免内存泄漏。
5. 按需引入模式下要显式 `import { ElImageViewer } from 'element-plus'` 并注册，全量引入可直接用 `<el-image-viewer>`。
6. 大图列表不要一次性把全部原图 URL 塞进去，先展示缩略图，打开时再换取原图地址，降低首屏流量。
7. 关闭后要恢复焦点到触发元素，键盘用户才不至于丢失位置；`Esc` 关闭能力由组件自身提供。

## 反例

```vue
<template>
  <!-- 错误：只传 url-list 不传 initial-index，永远从第一张开始 -->
  <el-image-viewer v-if="visible" :url-list="urls" @close="visible = false" />

  <!-- 错误：没有 @close 复位，遮罩关闭后 visible 仍为 true，下次点图无法重开 -->
  <el-image-viewer v-if="visible" :url-list="urls" />
</template>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

interface Attachment {
  id: string
  name: string
  url: string
}

const attachments = ref<Attachment[]>([])
const urls = ref<string[]>([])
const initialIndex = ref(0)
const visible = ref(false)

function openPreview(list: Attachment[], index: number) {
  urls.value = list.map((item) => item.url) // 每次按当前行数据重建
  initialIndex.value = index
  visible.value = true
}
</script>

<template>
  <div class="thumb-list">
    <img
      v-for="(item, index) in attachments"
      :key="item.id"
      :src="item.url"
      :alt="item.name"
      class="thumb"
      @click="openPreview(attachments, index)"
    />
  </div>

  <!-- teleported 避免被容器裁切；关闭时复位状态 -->
  <el-image-viewer
    v-if="visible"
    :url-list="urls"
    :initial-index="initialIndex"
    teleported
    @close="visible = false"
  />
</template>

<style scoped>
.thumb-list {
  display: flex;
  gap: 8px;
}
.thumb {
  width: 64px;
  height: 64px;
  object-fit: cover;
  border-radius: 4px;
  cursor: zoom-in;
}
</style>
```
