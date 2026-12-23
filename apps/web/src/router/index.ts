import { createRouter, createWebHistory } from 'vue-router'
import {
  ROUTE_NAME_EDITOR,
  ROUTE_NAME_HOME,
  ROUTE_NAME_VIEWER,
  ROUTE_PATH_EDITOR,
  ROUTE_PATH_HOME,
  ROUTE_PATH_VIEWER,
} from '@/router/constant'

/**
 * 应用路由：
 * - `/` 首页场景画廊，展示「公开的 + 自己的」场景；
 * - `/editor/:id?` 编辑自己的工作区，缺省 id 表示未保存的新场景；
 * - `/view/:id` 他人公开场景的只读查看页。
 *
 * 页面组件按需加载，避免三个页面同时进入首屏 bundle。
 */
export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: ROUTE_PATH_HOME,
      name: ROUTE_NAME_HOME,
      component: () => import('@/pages/home/index.vue'),
    },
    {
      path: `${ROUTE_PATH_EDITOR}/:id?`,
      name: ROUTE_NAME_EDITOR,
      component: () => import('@/pages/workspace/index.vue'),
    },
    {
      path: `${ROUTE_PATH_VIEWER}/:id`,
      name: ROUTE_NAME_VIEWER,
      component: () => import('@/pages/viewer/index.vue'),
    },
    { path: '/:pathMatch(.*)*', redirect: ROUTE_PATH_HOME },
  ],
})
