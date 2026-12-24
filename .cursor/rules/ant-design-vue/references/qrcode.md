---
skill: ant-design-vue
title: QRCode
category: 数据展示 Data Display
names: [QRCode]
summary: 生成分享链接二维码，value 传内容、size 控尺寸，前景与背景需保持足够对比度保证可扫。
---

# `QRCode`

> 返回目录：[index.md](../index.md)

## 用途

把链接或短文本编码为二维码供扫码使用，解决移动端快速跳转与线下分享的问题。视觉上是方形码图，中心可嵌图标。

## 何时使用 / 何时不用

- 用：扫码打开分享链接、活动页。
- 用：移动端下载 App 的引导。
- 不用：内容很长（超长 URL 带大量参数），码会过于密集，建议改用短链。
- 不用：站内跳转，直接用链接或按钮。

## 关键 API

| 属性 / 事件 / 插槽  | 说明与取值                       | 默认值或注意事项     |
| ------------------- | -------------------------------- | -------------------- |
| `value`             | 编码内容                         | 必填，内容越长越密集 |
| `size`              | 尺寸像素                         | 常用 120~200         |
| `color` / `bgColor` | 前景色 / 背景色                  | 对比度不足会扫不出   |
| `bordered`          | 布尔，显示外边框                 | 白底页面建议开启     |
| `icon`              | 中心嵌入图片地址                 | 会降低容错率，慎用   |
| `status`            | `active` / `expired` / `loading` | 过期态需提供刷新入口 |

## 使用规范

1. 按需引入 `import { QRCode } from 'ant-design-vue'`，或入口全量注册，二选一。
2. `value` 变更即重新生成，带随机参数的链接要去重，避免频繁重绘。
3. 深色主题下必须显式设 `bg-color="#fff"`，否则对比度不足无法识别。
4. 嵌入 `icon` 时调高容错级别，图标尺寸不超过码面 1/5。
5. 过期场景显示 `status="expired"` 并提供刷新，刷新事件名以安装版本为准。
6. 外层容器留白边，打印尺寸不小于 120px，过小影响识别率。

## 反例

```vue
<!-- 错误：深色背景上没设背景色，且嵌入大图标导致扫码失败 -->
<div style="background: #000">
  <a-qrcode :value="url" :icon="logo" :size="80" />
</div>
```

## 示例

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
import { QRCode } from 'ant-design-vue'

const url = ref('https://example.com/share/abc')
const expired = ref(false)
// 透明白底会导致深色背景下无法识别
const status = computed(() => (expired.value ? 'expired' : 'active'))
</script>

<template>
  <a-qrcode :value="url" :size="160" :status="status" color="#000" bg-color="#fff" bordered />
</template>
```
