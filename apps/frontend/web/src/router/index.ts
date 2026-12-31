import { createRouter, createWebHistory } from 'vue-router'
import { startRouteLoading, stopRouteLoading } from '@/composables/use-route-loading'
import {
  ROUTE_NAME_EDITOR,
  ROUTE_NAME_HOME,
  ROUTE_NAME_LIBRARY,
  ROUTE_NAME_VIEWER,
  ROUTE_PATH_EDITOR,
  ROUTE_PATH_HOME,
  ROUTE_PATH_LIBRARY,
  ROUTE_PATH_VIEWER,
} from '@/router/constant'

/**
 * 应用路由：
 * - `/` 首页「我的场景」，只展示自己创建的项目；
 * - `/editor/:id?` 编辑自己的工作区，缺省 id 表示未保存的新场景；
 * - `/view/:id` 他人公开场景的只读查看页；
 * - `/library` 资源库，展示所有用户公开的场景。
 *
 * 页面组件按需加载，避免多个页面同时进入首屏 bundle。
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
    {
      path: ROUTE_PATH_LIBRARY,
      name: ROUTE_NAME_LIBRARY,
      component: () => import('@/pages/library/index.vue'),
    },
    { path: '/:pathMatch(.*)*', redirect: ROUTE_PATH_HOME },
  ],
})

// 路由懒加载期间显示全屏 loading：组件加载发生在导航确认过程中，守卫可覆盖该区间。
router.beforeEach(() => {
  startRouteLoading()
})

router.afterEach(() => {
  stopRouteLoading()
})

router.onError(() => {
  stopRouteLoading()
})
