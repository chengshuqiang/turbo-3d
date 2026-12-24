---
skill: ant-design-charts
title: Graph
category: 关系图（@ant-design/graphs）
names: [Graph]
summary: 通用关系图，用 nodes 与 edges 描述实体及关联，支持多种布局
---

# `Graph`

> 返回目录：[index.md](../index.md)

## 用途

`Graph` 是 `@ant-design/graphs` 里的通用关系图组件：`data` 传 `{ nodes, edges }`，布局算法（力导向、环形、网格等）自动决定节点位置，节点与边的样式通过配置项和节点字段映射控制。它适合没有固定方向、也没有严格层级的关系表达，例如依赖网络、社群结构、服务调用拓扑。

## 何时使用 / 何时不用

- 用：实体之间是网状关系，方向不构成主线（依赖、关联、相似）。
- 用：需要节点着色、边粗细、交互（框选、高亮相邻）等自由表达。
- 用：布局可以自动计算，不需要人工指定每个节点坐标。
- 不用：有严格上下游方向的流程，改用 `FlowGraph`。
- 不用：严格的上下级层级，改用 `OrganizationGraph` / `IndentedTree`。
- 不用：节点数量上千且必须全量展示，先做聚合或分社区展示。

## 关键配置

| 配置项             | 说明与取值                 | 默认值或注意事项                                       |
| ------------------ | -------------------------- | ------------------------------------------------------ |
| `data`             | `{ nodes, edges }`         | 节点需唯一 `id`；边只引用 id                           |
| `layout`           | 布局类型与参数             | 默认布局随版本不同；力导向适合无向关系，以安装版本为准 |
| `node` / `nodeCfg` | 节点尺寸、颜色、字段映射   | 2.x 与 1.x 命名不同，以安装版本为准                    |
| `edge` / `edgeCfg` | 边样式、箭头、标签         | 边太多时降透明度，否则画面糊成一片                     |
| `behaviors`        | 缩放、拖拽、拖动画布、高亮 | 移动端限制缩放手势，避免与页面滚动冲突                 |
| `autoFit`          | 容器自适应                 | 容器需固定宽高                                         |

## 使用规范

1. 节点 `id` 唯一；用数字主键时先转成字符串，避免跨数据源冲突。
2. 边只写 `source` / `target` 引用，不要内联整份节点对象，否则同一节点会出现多份。
3. 节点数超过 300 先做社区检测或按度数筛选，力导向布局的计算量随边数平方增长。
4. 不要手动改组件内部生成的 DOM/SVG 节点样式，升级即失效；所有样式走 `node` / `edge` 配置。
5. 边密度要控制：平均每个节点超过 8 条边时，降低边透明度或按权重过滤。
6. 关系图不表达数值大小，节点的位置没有量级语义，不要把"位置"当结论写进报告。
7. 容器给固定宽高（如 640×480），`autoFit` 依赖父容器尺寸，否则画布为 0。

## 反例

错误：边内联完整节点对象，图里重复出现同一节点。

```tsx
// 错误：应该只引用 id
const data = { nodes: [{ id: 'a' }], edges: [{ source: { id: 'a', label: 'A' }, target: 'b' }] }
```

错误：用手改 DOM 调整节点样式，升级后全部失效。

```tsx
// 错误：侵入内部结构
document.querySelectorAll('.g6-node rect').forEach((el) => (el.style.fill = 'red'))
```

## 示例

```tsx
import { useMemo } from 'react'
import { Graph } from '@ant-design/graphs'

export default ({ links }: { links: any[] }) => {
  const data = useMemo(() => {
    const nodeMap = new Map<string, any>()
    const edges: any[] = []
    links.forEach((l) => {
      nodeMap.set(String(l.source), { id: String(l.source), label: l.source })
      nodeMap.set(String(l.target), { id: String(l.target), label: l.target })
      edges.push({ source: String(l.source), target: String(l.target) })
    })
    // 同一节点只保留一份，边仅做引用
    return { nodes: Array.from(nodeMap.values()), edges }
  }, [links])

  return (
    <div style={{ width: 640, height: 480 }}>
      <Graph data={data} autoFit />
    </div>
  )
}
```
