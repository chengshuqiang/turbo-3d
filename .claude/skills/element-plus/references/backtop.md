---
skill: element-plus
title: Backtop
category: 导航
names: [Backtop]
summary: 长页面右下角回到顶部按钮，按滚动阈值自动出现，可指定滚动容器
---

# `Backtop`

> Element Plus（element-plus）· 分类：导航 · [返回目录](../index.md)

## 用途

页面滚动超过一定距离后，在右下角浮出一个圆形按钮，点击平滑回到顶部。解决长列表、长文档读到末尾后要手动长距离上滚的痛点，无需用户寻找导航。

## 何时使用 / 何时不用

- 用：内容高度超过 3 屏的列表页、文章详情页、帮助文档。
- 用：内部滚动容器（弹层内长内容）需要独立回顶，配 `target` 使用。
- 用：需要调整出现位置时用 `:right` / `:bottom`，避开右下角固定客服按钮。
- 不用：页面不足一屏，按钮永不出现反而增加 DOM。
- 不用：需要跳到页面内多个位置，改用 `Anchor`；需要跳到指定分页，用 `Pagination`。

## 关键 API

| 属性 / 事件 / 插槽  | 说明与取值       | 默认值或注意事项                            |
| ------------------- | ---------------- | ------------------------------------------- |
| `visibility-height` | 出现阈值（px）   | 默认 `200`，按首屏高度调整                  |
| `target`            | 滚动容器选择器   | 默认 window；内部滚动区必须传，否则点击无效 |
| `right`             | 距右侧距离（px） | 默认 `40`                                   |
| `bottom`            | 距底部距离（px） | 默认 `40`                                   |
| `@click`            | 点击按钮时触发   | 需要埋点或关闭引导时使用                    |
| `#default`          | 自定义按钮内容   | 覆盖默认样式后需自行保证可点击区域 ≥ 40px   |

## 使用规范

1. 滚动容器不是 window 时必须传 `target`，且选择器要能命中真实滚动元素（有 `overflow` 与固定高度）。
2. `visibility-height` 应小于首屏高度，否则用户已滚很远才出现，失去意义。
3. 底部有其他固定元素（客服、AI 助手）时用 `:bottom` 错开，禁止重叠遮挡。
4. 自定义插槽内容必须保留可点击区域与 `aria-label`，纯图标按钮不能只有图形。
5. 每个页面最多一个，多个 Backtop 会互相覆盖且视觉混乱。
6. 不做路由级滚动恢复，那是 `scrollBehavior` 的职责，两者不要混用。

## 反例

```vue
<!-- 错误：内容在内部滚动容器里，却没传 target，点击毫无反应 -->
<div class="scroll-box" style="height: 400px; overflow: auto">
  <div style="height: 3000px">长内容</div>
  <el-backtop :visibility-height="100" />
</div>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

const list = ref(Array.from({ length: 200 }, (_, i) => `第 ${i + 1} 条记录`))
</script>

<template>
  <div class="page">
    <ul class="list">
      <li v-for="item in list" :key="item">{{ item }}</li>
    </ul>

    <!-- 阈值 300px，避开右下角客服按钮 -->
    <el-backtop :visibility-height="300" :right="32" :bottom="96" aria-label="回到顶部" />
  </div>
</template>
```
