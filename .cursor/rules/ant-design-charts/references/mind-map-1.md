---
skill: ant-design-charts
title: MindMap
category: 关系类图表
names: [MindMap]
summary: plots 版思维导图，静态展示多级主题层级，体积比 graphs 版更小
---

# `MindMap`

> 返回目录：[index.md](../index.md)

## 用途

（本页对应 `@ant-design/plots` 的静态版思维导图。）组件把树结构画成左右分布的节点与连线，自动布局、只做展示，不提供节点拖拽编辑。它适合"把层级讲清楚"的场景：方案结构、知识分类、功能拆解。相比 graphs 版，它把交互与 G6 依赖省掉，适合只需要看结构的页面。

## 何时使用 / 何时不用

- 用：静态展示 2~4 层的话题结构，用户只需要阅读。
- 用：体积敏感的项目，不想为一张结构图引入 graphs 包。
- 用：需要与统计图同页，统一从 plots 导入。
- 不用：需要折叠展开、拖拽编辑、动态增删节点，改用 `@ant-design/graphs` 的 `MindMap`。
- 不用：表达有向流程，改用 `FlowGraph`。
- 不用：层级超过 5 层，改用 `IndentedTree` 更易读。

## 关键配置

| 配置项       | 说明与取值            | 默认值或注意事项                                      |
| ------------ | --------------------- | ----------------------------------------------------- |
| `data`       | 树结构（含 children） | 根节点唯一，节点名用 `name` / `label`，以安装版本为准 |
| `colorField` | 2.x 分组着色字段      | 1.x 用 `seriesField`，不要混写                        |
| 一级分支数   | 由数据结构决定        | 建议 4~8 个，过多会互相压盖                           |
| `label`      | 节点文本配置          | 长文本会溢出节点框，需要截断                          |
| `legend`     | 图例                  | 节点已带文本时图例通常冗余                            |
| `autoFit`    | 容器自适应            | 容器需固定宽高                                        |

## 使用规范

1. plots 版与 graphs 版的 `MindMap` 同名，不要在同一文件同时导入，容易用错版本导致没有交互。
2. 只做展示时选本组件；一旦需求出现"点击展开"，就要换成 graphs 版，不要自己写 DOM 事件。
3. 根节点必须唯一，多根会被布局当成多棵树并排，视觉上失去中心。
4. 节点文本控制在 12 个字内，超长文本截断并在 title 属性里给全文。
5. 层级控制在 5 层内；更深的结构横向空间不够，改用 `IndentedTree`。
6. 容器宽高都要充足（建议 ≥ 600×400），自动布局在窄容器里会把分支挤成竖排。
7. 与统计图同页时统一 `theme`，否则两张图的字色与背景会明显不一致。

## 反例

错误：需要折叠交互却用了 plots 版，用户点了没反应。

```tsx
// 错误：plots 版是静态图，没有折叠能力
import { MindMap } from '@ant-design/plots'
```

错误：根节点不唯一，画面出现两棵互不相连的树。

```tsx
// 错误：多个根节点
const data = [
  { name: 'A', children: [] },
  { name: 'B', children: [] },
]
```

## 示例

```tsx
import { useMemo } from 'react'
import { MindMap } from '@ant-design/plots'

export default ({ outline }: { outline: any }) => {
  // 静态展示：数据是嵌套 children 结构，根节点唯一
  const data = useMemo(
    () => ({
      name: '前端图表规范',
      children: outline.map((group: any) => ({
        name: group.name,
        children: (group.items || []).map((item: any) => ({ name: item })),
      })),
    }),
    [outline],
  )

  const config = useMemo(() => ({ data, legend: false, autoFit: true }), [data])

  return (
    <div style={{ width: 640, height: 480 }}>
      <MindMap {...config} />
    </div>
  )
}
```
