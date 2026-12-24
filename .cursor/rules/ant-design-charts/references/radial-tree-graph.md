---
skill: ant-design-charts
title: RadialTreeGraph
category: 关系图（@ant-design/graphs）
names: [RadialTreeGraph]
summary: 放射状树图，根在中心向外发散，适合节点较多的浅层层级结构
---

# `RadialTreeGraph`

> 返回目录：[index.md](../index.md)

## 用途

放射状树图把树形结构的根节点放在圆心，子节点沿半径向外分层发散，同一层的节点共享一个同心圆。它在有限画布内同时容纳较多节点，适合层级不深、叶子较多的结构，例如分类体系、技能树、菜单结构。

## 何时使用 / 何时不用

- 用：层级 2~4 层、叶子节点较多（几十个），放射布局能均匀铺开。
- 用：需要强调"从中心向外"的层级关系，视觉上比自上而下的树更紧凑。
- 用：一屏展示完整结构，节点文本较短。
- 不用：层级深且节点多，外圈会挤成一圈文字，改用 `IndentedTree`。
- 不用：多对多关系，改用 `Graph`。
- 不用：有明确先后顺序的流程，改用 `FlowGraph`。

## 关键配置

| 配置项             | 说明与取值                       | 默认值或注意事项                             |
| ------------------ | -------------------------------- | -------------------------------------------- |
| `data`             | 树结构或 `{ nodes, edges }`      | 根节点唯一，`id` 唯一                        |
| `layout`           | 放射布局参数（层间距、角度范围） | 层间距过小会让相邻层文字相撞，以安装版本为准 |
| `node` / `nodeCfg` | 节点文本、尺寸                   | 键名随 graphs 版本不同，以安装版本为准       |
| `edge` / `edgeCfg` | 连线样式                         | 建议细线弱色，避免占视觉重心                 |
| `behaviors`        | 缩放、拖拽、折叠                 | 外层节点多时需要缩放浏览                     |
| `autoFit`          | 容器自适应                       | 必须给固定宽高，放射布局依赖画布尺寸         |

## 使用规范

1. 层级控制 4 层以内：第 5 层起半径过大，文字会跑到画布外。
2. 叶子节点数量多时缩短标签（≤ 6 字），否则外圈文字互相压盖。
3. 根节点唯一；多根时放射布局会把根都放在中心，节点重叠。
4. 要按扇区给颜色（`colorField`）区分一级分支，颜色数量与一级分支数一致。
5. 容器最好接近正方形，宽扁容器会让放射结构变成椭圆，层间距不均。
6. 需要交互折叠时用 `behaviors`，折叠后布局重算，注意保存展开状态。
7. 节点数超过 200 建议先切换为 `IndentedTree`，放射布局再密就没法阅读。

## 反例

错误：层级过深，最外层节点跑到画布外。

```tsx
// 错误：6 层结构用放射布局
const data = deepTree // 6 层嵌套
```

错误：叶子标签用完整长句，外圈糊成一片。

```tsx
// 错误：标签过长，节点互相压盖
const data = { nodes: leaves.map((l) => ({ id: l.id, label: l.description })) }
```

## 示例

```tsx
import { useMemo } from 'react'
import { RadialTreeGraph } from '@ant-design/graphs'

export default ({ tree }: { tree: any }) => {
  const data = useMemo(() => {
    const nodes: any[] = []
    const edges: any[] = []
    const walk = (node: any, parent?: string, depth = 0) => {
      const id = String(node.id)
      // 标签截断，避免外圈文字压盖
      nodes.push({ id, label: String(node.name).slice(0, 6), depth })
      if (parent) edges.push({ source: parent, target: id })
      ;(node.children || []).forEach((child: any) => walk(child, id, depth + 1))
    }
    walk(tree)
    return { nodes, edges }
  }, [tree])

  return (
    <div style={{ width: 560, height: 560 }}>
      <RadialTreeGraph data={data} autoFit />
    </div>
  )
}
```
