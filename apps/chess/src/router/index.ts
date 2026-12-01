import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router';
import ChessPage from '../components/pages/ChessPage.vue';
import ProjectPage from '@/components/pages/ProjectPage.vue';

export const routes: Array<RouteRecordRaw> = [
  {
    path: '/projects/',
    name: 'ProjectPage',
    component: ProjectPage,
    children: [
      {
        path: ':projectId/canvases/:canvasId/',
        name: 'ChessPage',
        component: ChessPage,
      },
    ]
  },
  {
    path: '/',
    name: 'home',
    component: ChessPage,
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
