---
skill: ant-design-charts
title: Network
category: 关系类图表
names: [Network]
summary: 关系网络图，用节点与连线展示社群结构，需控制节点数与边密度
---

# `Network`

> 返回目录：[index.md](../index.md)

## 用途

（本页对应 `@ant-design/plots` 的关系网络图。）组件按力导向或类似布局把节点排布在平面上，连线表示关系，节点大小与颜色可映射属性。它适合看"整体结构"：哪些节点是枢纽、图是否分成若干社群。与 graphs 包的关系图相比，它更偏统计展示，交互与布局定制能力弱。

## 何时使用 / 何时不用

- 用：展示中等规模（几十到一两百节点）的关系网络与社群结构。
- 用：需要看中心节点、孤立节点、连通分量这类结构特征。
- 用：关系图只需阅读，不需要折叠、下钻、拖拽编辑。
- 不用：组织架构（改用 `OrganizationGraph`）、审批流（改用 `FlowGraph`）。
- 不用：需要节点折叠、拖拽编辑、布局切换等交互，改用 `@ant-design/graphs`。
- 不用：节点上千，力导向计算会明显卡顿，先做聚合或分社区展示。

## 关键配置

| 配置项               | 说明与取值                  | 默认值或注意事项                       |
| -------------------- | --------------------------- | -------------------------------------- |
| `data`               | `{ nodes, edges }` 或边列表 | 节点需唯一 `id`，边引用 id             |
| `layout`             | 布局类型与力参数            | 力导向参数影响可读性，以安装版本为准   |
| `node` / `nodeStyle` | 节点大小、颜色映射          | 大小映射需要上限，避免枢纽节点吃满画布 |
| `edge` / `edgeStyle` | 连线样式与透明度            | 边多时降低透明度，否则中间糊成一片     |
| `colorField`         | 2.x 节点着色字段            | 1.x 用 `seriesField`，不要混写         |
| `autoFit`            | 容器自适应                  | 容器需固定宽高                         |

## 使用规范

1. 节点数与边数要一起控制：平均度数超过 8 时，先按权重过滤弱边。
2. 节点大小映射必须设上下限，否则个别枢纽节点会盖住整片区域。
3. 边的透明度建议 0.2~0.4，高亮交互（如有）再把相邻边提亮。
4. 力导向布局每次运行结果可能不同，需要固定随机种子或保存布局快照，方便截图对比。
5. 不要把网络图当组织架构图（位置没有上下级语义），也不要当流程图（边没有方向语义）。
6. 2.x 用 `colorField`，1.x 用 `seriesField`；升级时这类分组键是最常见的失效点。
7. 节点标签在节点多时会重叠，标签只显示 Top N 枢纽节点，其余用 tooltip。

## 反例

错误：用网络图代替组织架构，读者以为位置代表层级。

```tsx
// 错误：组织架构应使用 OrganizationGraph
const data = {
  nodes: employees.map((e) => ({ id: e.id })),
  edges: employees.map((e) => ({ source: e.managerId, target: e.id })),
}
```

## 示例

```tsx
import { useMemo } from 'react'
import { Network } from '@ant-design/plots'

export default ({ links }: { links: any[] }) => {
  const data = useMemo(() => {
    const nodeMap = new Map<string, any>()
    links.forEach((l) => {
      nodeMap.set(String(l.source), { id: String(l.source) })
      nodeMap.set(String(l.target), { id: String(l.target) })
    })
    return { nodes: Array.from(nodeMap.values()), edges: links }
  }, [links])

  const config = useMemo(
    () => ({
      data,
      // 边多时降低透明度，避免糊成一片
      edge: { style: { strokeOpacity: 0.3 } },
      node: { style: { size: 6 } },
      autoFit: true,
    }),
    [data],
  )

  return (
    <div style={{ width: 640, height: 480 }}>
      <Network {...config} />
    </div>
  )
}
```
