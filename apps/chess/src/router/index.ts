import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router';
import CanvasPage from '@/components/pages/CanvasPage.vue';
import ProjectPage from '@/components/pages/ProjectPage.vue';
import RepositoryPage from '@/components/pages/RepositoryPage.vue';

export const routes: Array<RouteRecordRaw> = [
  {
    path: '/projects/',
    name: 'ProjectPage',
    component: ProjectPage,
  },
  {
    path: '/projects/:projectId/canvases/:canvasId/',
    name: 'CanvasPage',
    component: CanvasPage,
  },
  {
    path: '/projects/:projectId/repositories/:repositoryId/',
    name: 'RepositoryPage',
    component: RepositoryPage,
    props: route => ({ fileId: route.query.fileId })
  },
  {
    path: '/',
    name: 'home',
    component: ProjectPage,
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
