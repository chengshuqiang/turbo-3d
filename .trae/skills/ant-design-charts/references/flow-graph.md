---
skill: ant-design-charts
title: FlowGraph
category: 关系图（@ant-design/graphs）
names: [FlowGraph]
summary: 流程图，按上下游方向自动分层布局，用于流程编排与审批链路
---

# `FlowGraph`

> 返回目录：[index.md](../index.md)

## 用途

`FlowGraph` 把有方向的节点关系画成自上而下（或自左向右）的分层流程，组件内部使用有向分层布局：上游节点在上层，下游节点在下层，边带箭头。它适合审批链路、任务编排、数据加工链路这类"每一步都有明确先后"的结构。数据是 `{ nodes, edges }`，边的方向即流程方向。

## 何时使用 / 何时不用

- 用：审批流、编排流、ETL 依赖等有明确上下游的链路。
- 用：需要自动分层排布，不想手工指定每个节点的坐标。
- 用：节点需要按状态染色（进行中、已完成、失败）。
- 不用：数据存在环（双向或循环依赖），分层布局会叠压，改用 `Graph`。
- 不用：表达因果关系分类，改用 `FishboneDiagram`。
- 不用：只是上下级组织关系，改用 `OrganizationGraph`。

## 关键配置

| 配置项             | 说明与取值           | 默认值或注意事项                       |
| ------------------ | -------------------- | -------------------------------------- |
| `data`             | `{ nodes, edges }`   | 边方向即流程方向，`source` → `target`  |
| `node` / `nodeCfg` | 节点样式与状态色映射 | 键名随 graphs 版本不同，以安装版本为准 |
| `edge` / `edgeCfg` | 边样式、箭头、标签   | 箭头建议保留，去掉方向后语义丢失       |
| 布局方向           | 纵向 / 横向排列      | 参数名随版本变化，以安装版本为准       |
| `behaviors`        | 缩放、拖动画布       | 节点多时需要拖动画布浏览               |
| `autoFit`          | 容器自适应           | 容器需固定宽高                         |

## 使用规范

1. 数据必须是有向无环图：先做一次拓扑检查，存在环时布局会重叠甚至报错。
2. 每个节点的 `id` 唯一，边的 `source` / `target` 引用 id，不要内联节点对象。
3. 分支合并（多条边指向同一节点）是合法且有意义的，布局会自动对齐层级。
4. 节点数超过 50 个时先做分组折叠或分页，全量渲染会让缩放与拖拽变得难用。
5. 状态色固定映射（成功=绿、进行中=蓝、失败=红），不要用随机或按数据顺序的色板。
6. 容器建议竖向空间充足（≥ 480px），分层布局是纵向展开的。
7. 边标签（条件、耗时）默认不显示，需要时显式开启并限制长度，否则会互相遮挡。

## 反例

错误：数据里有环，布局叠压成一团。

```tsx
// 错误：A→B→C→A 构成循环
const data = {
  nodes: [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
  edges: [
    { source: 'a', target: 'b' },
    { source: 'b', target: 'c' },
    { source: 'c', target: 'a' },
  ],
}
```

错误：边内联完整节点，流程图中出现重复节点。

```tsx
// 错误：应该只引用 id
const data = { nodes: [{ id: 'a' }], edges: [{ source: { id: 'a' }, target: { id: 'b' } }] }
```

## 示例

```tsx
import { useMemo } from 'react'
import { FlowGraph } from '@ant-design/graphs'

export default ({ steps }: { steps: any[] }) => {
  const data = useMemo(
    () => ({
      nodes: steps.map((s) => ({ id: String(s.id), label: s.name, status: s.status })),
      // 只保留 id 引用，方向即流程方向
      edges: steps.flatMap((s) =>
        (s.next || []).map((nextId: number) => ({ source: String(s.id), target: String(nextId) })),
      ),
    }),
    [steps],
  )

  return (
    <div style={{ width: '100%', height: 560 }}>
      <FlowGraph data={data} autoFit />
    </div>
  )
}
```
