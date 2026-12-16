import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router';
import CanvasPage from '@/components/pages/CanvasPage.vue';
import LandingPage from '@/components/pages/LandingPage.vue';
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
    component: LandingPage,
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
