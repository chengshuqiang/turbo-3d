---
skill: element-plus
title: CollapseTransition
category: 基础 / 布局 / 配置
names: [CollapseTransition]
summary: 高度折叠动画包装组件，子元素必须用 v-show 或 v-if 控制显隐，不能用于宽度与透明度动画
---

# `CollapseTransition`

> Element Plus（element-plus）· 分类：基础 / 布局 / 配置 · [返回目录](../index.md)

## 用途

给「展开 / 收起」提供高度过渡动画：把需要折叠的内容包在 `el-collapse-transition` 里，内部元素用 `v-show` 切换，组件会在进入与离开时自动计算元素高度并做 `height` 过渡。用于自定义手风琴、条件区块、可展开的详情面板。

## 何时使用 / 何时不用

- 用：自定义折叠区块，且不想引入完整的 `Collapse` 组件。
- 用：表格行内展开的自定义内容区。
- 用：侧边筛选条的「更多条件」展开。
- 不用：需要多项互斥展开、需要标题栏与箭头，用 `Collapse` / `CollapseItem`。
- 不用：宽度、透明度、位移过渡，用 `Transition` 或 CSS `transition`。
- 不用：弹窗、抽屉的进出场，用 `Dialog` / `Drawer` 自带的过渡。

## 关键 API

| 项           | 说明                         | 默认值或注意事项                                      |
| ------------ | ---------------------------- | ----------------------------------------------------- |
| 默认插槽     | 唯一的折叠内容节点           | 只接受一个根节点，多个节点需自己包一层 `div`          |
| 内部显隐指令 | `v-show` 或 `v-if`           | 用 `v-show` 保留状态；需要每次重建用 `v-if`           |
| 过渡时长     | 由组件内部的过渡时长变量控制 | 需要改时长时用主题 CSS 变量覆盖，不要直接改组件内部类 |

## 使用规范

1. 折叠内容必须有确定高度来源：父容器不能是 `height: 0` 或 `display: none`，否则过渡起止高度都是 0，看不到动画。
2. 优先用 `v-show`：`v-if` 每次都会销毁内部组件，表单内容会丢输入、图表要重新初始化。
3. 一个 `CollapseTransition` 只包一个根节点，多个同级节点会包一层 `div` 再放进去。
4. 折叠内容里如果有图片、图表等异步撑高的元素，动画结束再初始化，否则高度按初始值计算导致跳动。
5. 不要在折叠内容上同时写 `overflow: hidden` 与固定 `height`，会与组件设置的临时高度冲突。
6. 需要「默认展开」时把 `v-show` 的初始值设为 `true`，不要用 CSS 类名控制首帧显隐。
7. 列表里逐个使用会增加过渡计算量，超过 20 个可折叠项时改用分页或虚拟滚动。

## 反例

```vue
<template>
  <!-- 错误：内部用 v-if，每次展开都销毁重建，输入内容丢失 -->
  <el-collapse-transition>
    <div v-if="open"><el-input v-model="keyword" /></div>
  </el-collapse-transition>

  <!-- 错误：包了两个根节点，第二个节点的动画无效 -->
  <el-collapse-transition>
    <div v-show="open">A</div>
    <div v-show="open">B</div>
  </el-collapse-transition>
</template>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

const open = ref(false)
const keyword = ref('')
</script>

<template>
  <div class="filter">
    <div class="filter__row">
      <el-input v-model="keyword" placeholder="关键词" clearable />
      <el-button link type="primary" @click="open = !open">
        {{ open ? '收起更多条件' : '展开更多条件' }}
      </el-button>
    </div>

    <!-- 只包一个根节点，用 v-show 保留内部状态 -->
    <el-collapse-transition>
      <div v-show="open" class="filter__more">
        <el-select placeholder="负责人" clearable />
        <el-date-picker type="daterange" start-placeholder="开始" end-placeholder="结束" />
      </div>
    </el-collapse-transition>
  </div>
</template>

<style scoped>
.filter__more {
  display: flex;
  gap: 12px;
  padding-top: 12px;
}
</style>
```
