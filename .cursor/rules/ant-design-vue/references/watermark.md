---
skill: ant-design-vue
title: Watermark
category: 通用 General
names: [Watermark]
summary: 给敏感页面加水印，用 content 配 font 与 gap，需包裹整个内容区并防止用户轻易删除节点。
---

# `Watermark`

> 返回目录：[index.md](../index.md)

## 用途

在页面或区块上平铺半透明文字或图片水印，用于标识数据归属、防止截图外泄，解决敏感信息溯源问题。视觉上是覆盖在内容之上的重复斜向文字。

## 何时使用 / 何时不用

- 用：内部数据看板、客户信息详情页。
- 用：需要显示操作人姓名与工号便于溯源。
- 用：导出预览区域添加标识。
- 不用：公开页面，水印只会干扰阅读。
- 不用：把水印当权限控制手段，它只是威慑，不能替代鉴权。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                        | 默认值或注意事项           |
| ------------------ | --------------------------------- | -------------------------- |
| `content`          | 水印文字，字符串或数组            | 多行用数组                 |
| `font`             | 字体配置，如 `fontSize` / `color` | 颜色需足够淡不遮内容       |
| `gap`              | 水印间距 `[x, y]`                 | 太密会影响可读性           |
| `rotate`           | 旋转角度                          | 默认倾斜，需要水平时设 0   |
| `image`            | 图片水印地址                      | 与文字水印可同时使用       |
| `zIndex`           | 层级                              | 需低于弹窗层级             |
| `#default`         | 被覆盖的内容                      | 必须包住整个需要保护的区域 |

## 使用规范

1. 按需引入 `import { Watermark } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 必须包裹整个内容区，只包局部分区会导致滚动后水印错位。
3. 水印文案含敏感信息（姓名、手机号）时同样要注意日志与上报脱敏。
4. `zIndex` 要低于 `Modal`、`Drawer` 的层级，否则弹窗被水印盖住。
5. 水印颜色透明度建议在 0.06~0.12 之间，过深影响内容阅读。
6. 该组件通过 MutationObserver 防止删除，但不要把它当作安全机制。
7. 打印与导出场景需单独处理，浏览器打印可能不包含水印层。

## 反例

```vue
<!-- 错误：只包裹了一个局部 div，且 zIndex 高于弹窗层级 -->
<a-watermark content="内部资料" :z-index="3000">
  <div>部分内容</div>
</a-watermark>
```

## 示例

```vue
<script setup lang="ts">
import { Watermark } from 'ant-design-vue'

const user = { name: '张三', no: 'A1001' }
// 水印文案带操作人信息，便于截图溯源
const content = [`${user.name} ${user.no}`, '内部资料 禁止外传']
</script>

<template>
  <a-watermark
    :content="content"
    :font="{ fontSize: 14, color: 'rgba(0,0,0,0.08)' }"
    :gap="[120, 120]"
    :rotate="-22"
    style="height: 100%"
  >
    <div style="min-height: 400px">受保护的页面内容</div>
  </a-watermark>
</template>
```
