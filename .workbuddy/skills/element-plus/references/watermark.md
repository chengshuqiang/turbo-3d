---
skill: element-plus
title: Watermark
category: 数据展示
names: [Watermark]
summary: 内容区水印，用 content 与 font 配置样式，包裹敏感内容且不遮挡交互
---

# `Watermark`

> Element Plus（element-plus）· 分类：数据展示 · [返回目录](../index.md)

## 用途

在指定区域上覆盖一层重复的倾斜文字或图案水印（如「内部资料 张三 2026-12-22」），用于敏感信息溯源与防截图外传。它只是视觉层，不替代权限控制。

## 何时使用 / 何时不用

- 用：含用户隐私、财务数据的详情页。
- 用：内部系统截图外传风险高，需要带身份信息的水印。
- 用：需要斜向密铺的文字或 logo 图案（`image`）。
- 不用：把水印当权限控制手段，它可被截图裁掉或 CSS 隐藏，真正的隔离靠权限。
- 不用：整站都需要水印时在布局根节点包一次，不要每个页面重复包裹。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                                                        | 默认值或注意事项                |
| ------------------ | ----------------------------------------------------------------- | ------------------------------- |
| `content`          | 水印文字，支持多行                                                | 常拼上姓名 / 工号 / 日期        |
| `font`             | 字体配置 `{ color, fontSize, fontWeight, fontFamily, fontStyle }` | 颜色需足够淡，避免压住正文      |
| `width` / `height` | 单个水印块尺寸                                                    | 默认 `120` / `64`，决定密度     |
| `rotate`           | 旋转角度                                                          | 默认 `-22`                      |
| `gap`              | 水印间距 `[x, y]`                                                 | 默认 `[100, 100]`，过密影响阅读 |
| `image`            | 用图片作为水印                                                    | 与 `content` 二选一             |
| `z-index`          | 水印层级                                                          | 默认 `9`，必须低于弹层          |
| `#default`         | 被包裹的内容                                                      | 内容必须放在插槽内，否则不覆盖  |

## 使用规范

1. 被水印覆盖的内容必须放进默认插槽，放在组件外则完全不会被覆盖。
2. `z-index` 保持较低（默认 9 即可），高于它会把按钮、输入框压住导致点不到。
3. 水印颜色要用低透明度（如 `rgba(0,0,0,0.06)`），保证正文可读性优先。
4. 水印文字包含可追溯信息（姓名 + 工号 + 时间），只写「机密」无法定位泄露来源。
5. 不要给水印层加 `pointer-events` 之外的交互，它应是不可点击的纯视觉层。
6. 同一页面只包一次，嵌套多层 `Watermark` 会导致图案叠加变糊、性能下降。

## 反例

```vue
<!-- 错误：内容写在水印组件外面，水印只覆盖了空容器；且 z-index 设得过高挡住按钮 -->
<el-watermark content="内部资料" :z-index="3000" />
<div class="detail">敏感内容</div>
```

## 示例

```vue
<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ userName: string; userId: string }>()

// 带可追溯信息的水印文案
const content = computed(
  () => `${props.userName} ${props.userId} ${new Date().toLocaleDateString()}`,
)
const font = { color: 'rgba(0, 0, 0, 0.08)', fontSize: 14 }
</script>

<template>
  <!-- 敏感内容必须放进插槽，水印层级保持较低 -->
  <el-watermark :content="content" :font="font" :rotate="-22" :gap="[120, 120]" :z-index="9">
    <div class="detail">
      <h3>客户档案</h3>
      <p>手机号：138****0000</p>
    </div>
  </el-watermark>
</template>
```
