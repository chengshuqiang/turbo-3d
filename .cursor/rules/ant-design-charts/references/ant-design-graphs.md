---
skill: ant-design-charts
title: @ant-design/graphs
category: 包选择
names: [@ant-design/graphs]
summary: 关系、流程、组织架构类可视化专用包，数据是 nodes 加 edges 结构
---

# `@ant-design/graphs`

> 返回目录：[index.md](../index.md)

## 用途

`@ant-design/graphs` 基于 G6 封装，提供 `Graph`、`FlowGraph`、`OrganizationGraph`、`IndentedTree`、`RadialTreeGraph`、`FishboneDiagram`、`MindMap` 等关系型可视化组件。数据形态固定为 `{ nodes: [...], edges: [...] }`：节点描述实体，边描述实体之间的关系，布局由组件内置的布局算法计算，不需要手工算坐标。

## 何时使用 / 何时不用

- 用：实体之间的关系网络（人脉、依赖、调用链）。
- 用：有明确上下游方向的流程与审批链路，用 `FlowGraph`。
- 用：组织架构、上下级汇报树，用 `OrganizationGraph`。
- 用：需要交互折叠、展开、拖拽的关系展示，用 `MindMap` 等交互组件。
- 不用：普通趋势、对比、占比，这些留在 `@ant-design/plots`，装 graphs 只会增体积。
- 不用：需要按数值精确排序比较的数据，关系图的布局位置不带数量语义。
- 不用：节点规模上千且必须全量展示，先考虑聚合或分层下钻。

## 关键配置

| 配置项             | 说明与取值                 | 默认值或注意事项                                          |
| ------------------ | -------------------------- | --------------------------------------------------------- |
| `data`             | `{ nodes, edges }`         | 节点必须有唯一 `id`；边用 `source` / `target` 指向节点 id |
| `node` / `nodeCfg` | 节点样式与字段映射         | 2.x 与 1.x 命名不同，以安装版本为准                       |
| `edge` / `edgeCfg` | 边的样式、箭头、标签       | 边标签默认不显示，需要显式开启                            |
| `layout`           | 布局类型与参数             | 默认布局随组件而定，`FlowGraph` 自带方向布局              |
| `behaviors`        | 缩放、拖拽、拖动画布等交互 | 移动端要限制缩放行为，避免与页面滚动冲突                  |
| `autoFit`          | 容器自适应                 | 父容器必须有确定高度，否则画布为 0                        |

## 使用规范

1. 节点 `id` 必须全局唯一且是字符串，用数据库自增数字做 `id` 时注意跨表冲突。
2. 边只写 `source` / `target` 引用，不要内联整份节点对象，否则同一节点会出现多份副本。
3. 不要用 plots 的 `Network` 顶替需要折叠、下钻、拖拽的流程图需求，两者能力层级不同。
4. 关系图对容器尺寸敏感：给外层固定宽高（如 640×480），`autoFit` 才有效果。
5. 节点数超过数百时先做聚类或按层级筛选，全量渲染会让布局计算与拖拽都变得不可用。
6. 自定义节点内容时走组件提供的节点渲染配置，不要手动改内部 DOM 节点样式，升级即失效。
7. 关系图与统计图不要在同一个 config 对象里共用，`data` 结构完全不同，容易得到空画布。

## 反例

错误：边内联完整节点对象，图里出现重复节点。

```tsx
// 错误：edges 里带完整节点，而不是 id 引用
const data = {
  nodes: [{ id: 'a', label: 'A' }],
  edges: [{ source: { id: 'a' }, target: { id: 'b' } }],
}
```

错误：容器没有高度，关系图渲染成一条空白。

```tsx
// 错误：外层由内容撑高，G6 画布拿不到高度
<div>
  <Graph data={data} autoFit />
</div>
```

## 示例

```tsx
import { useMemo } from 'react'
import { Graph } from '@ant-design/graphs'

export default ({ raw }: { raw: any[] }) => {
  const data = useMemo(
    () => ({
      // 节点只保留展示需要的字段，id 必须唯一
      nodes: raw.map((item) => ({ id: String(item.id), label: item.name })),
      // 边只做 id 引用
      edges: raw.flatMap((item) =>
        (item.deps || []).map((dep: string) => ({ source: String(item.id), target: dep })),
      ),
    }),
    [raw],
  )

  return (
    <div style={{ width: 640, height: 480 }}>
      <Graph data={data} autoFit />
    </div>
  )
}
```
