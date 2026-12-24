---
skill: vueuse
title: usePointerLock
category: Sensors 传感器 / 输入
names: [usePointerLock, usePointerSwipe, useSwipe]
summary: 锁定指针以获得无限移动量，或识别触摸与指针的滑动方向与距离
---

# `usePointerLock` / `usePointerSwipe` / `useSwipe`

> VueUse（vueuse）· 分类：Sensors 传感器 / 输入
> 返回目录：[index.md](../index.md)

## 用途

`usePointerLock` 调用 Pointer Lock API 把光标锁定在元素上，输出的是相对移动量，用于 3D 场景、第一人称视角、画布拖拽。`usePointerSwipe` / `useSwipe` 识别滑动方向与距离，用于左右切换标签页、上滑加载更多、下滑刷新。

## 何时使用 / 何时不用

- 用：全屏 3D 场景需要鼠标持续转头。
- 用：画布/白板需要按住拖动而不是跟随光标位置。
- 用：移动端需要判断"左滑/右滑/上滑"。
- 不用：普通拖拽（面板、滑块），用 `useDraggable` 或原生指针事件。
- 不用：需要惯性滚动与复杂手势组合，用专门手势库。
- 不用：只需要判断滚动方向，监听 `scroll` 即可。

## 签名与返回值

```ts
const { isSupported, lock, unlock, element } = usePointerLock(target?)
const { isSwiping, direction, distanceX, distanceY } = usePointerSwipe(target, options?)
const { isSwiping, direction, coordsX, coordsY } = useSwipe(target, options?)
```

| 参数 / 选项                                       | 类型              | 说明与默认值                                 |
| ------------------------------------------------- | ----------------- | -------------------------------------------- |
| `target`                                          | `MaybeElementRef` | 锁定/滑动监听的目标元素                      |
| `options.threshold`                               | `number`          | 判定为滑动的最小距离，默认 `0`（建议 30~50） |
| `options.onSwipe` / `onSwipeStart` / `onSwipeEnd` | 回调              | 滑动过程与起止钩子，可直接拿到方向           |
| `options.passive`                                 | `boolean`         | 默认 `true`；需要阻止默认行为时设为 `false`  |

`usePointerLock` 返回 `isSupported` / `element` 与 `lock()` / `unlock()`；`usePointerSwipe` / `useSwipe` 返回 `isSwiping`、`direction`（`'left' | 'right' | 'up' | 'down' | 'none'`）与距离/坐标。事件监听随组件卸载自动解绑。

## 使用规范

1. Pointer Lock 必须由用户手势触发，且在 `iframe` 中需要 `allow="pointer-lock"`，否则静默失败。
2. 锁定后按 Esc 会退出，必须监听 `pointerlockchange` 复位自己的状态，不能只看 `lock()` 是否 resolve。
3. 锁定期间读到的坐标是相对移动量而非屏幕坐标，别混用 `useMouse` 的 `x` / `y`。
4. 滑动判定必须设 `threshold`，否则轻微抖动会被识别为滑动并误触发切页。
5. 移动端滑动与页面滚动冲突：需要独占手势时用 `passive: false` 并 `preventDefault()`，但要评估对可访问性的影响。
6. 滑动切页在动画未结束时重复触发会跳多页，用 `isSwiping` 或动画锁做防抖。
7. SSR 安全：两者都依赖 `window` 指针事件，服务端 `isSupported` 为 `false`，不要据此隐藏功能入口。
8. `useSwipe` 与 `usePointerSwipe` 二选一即可同时使用会产生两份监听并重复触发回调。

## 反例

```ts
// 错误：不设阈值，轻微移动就触发切页
useSwipe(el, { onSwipe: () => nextPage() })

// 错误：锁定后按 Esc 退出，界面仍以为处于锁定态
await lock()
state.value = 'locked' // 缺少 pointerlockchange 监听
```

## 示例

```vue
<script setup lang="ts">
import { usePointerLock, useSwipe } from '@vueuse/core'
import { computed, onMounted, ref, useTemplateRef } from 'vue'

const stageEl = useTemplateRef<HTMLDivElement>('stage')
const { isSupported, lock, unlock, element } = usePointerLock(stageEl)

// 用户按 Esc 会退出锁定，需要监听事件同步状态
const locking = ref(false)
onMounted(() => {
  document.addEventListener('pointerlockchange', () => {
    locking.value = document.pointerLockElement === element.value
  })
})

const rotateY = ref(0)
// 锁定后按相对移动量旋转
function onMove(e: MouseEvent) {
  if (!locking.value) return
  rotateY.value += e.movementX * 0.2
}

// 滑动切页：设置阈值避免误触
const page = ref(1)
const swipeEl = useTemplateRef<HTMLDivElement>('swipe')
const { isSwiping, direction } = useSwipe(swipeEl, {
  threshold: 50,
  onSwipeEnd: (_, dir) => {
    if (dir === 'left') page.value += 1
    if (dir === 'right') page.value = Math.max(1, page.value - 1)
  },
})

async function enterStage() {
  const ok = await lock()
  locking.value = Boolean(ok)
}
</script>

<template>
  <div ref="swipe" class="swipe-area">
    <p>{{ isSwiping ? direction : `第 ${page} 页` }}</p>
  </div>

  <div
    ref="stage"
    class="stage"
    :style="{ transform: `rotateY(${rotateY}deg)` }"
    @mousemove="onMove"
  >
    <button v-if="isSupported" @click="enterStage">进入 3D 视角</button>
    <button v-if="locking" @click="unlock()">退出</button>
  </div>
</template>
```
