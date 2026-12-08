import { useCanvasStore } from '@/stores/canvas';
import { getCurrentInstance, onMounted, onUnmounted } from 'vue';

export function useCanvasKeyboardShortcuts() {
  const canvasStore = useCanvasStore();

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Delete' || event.key === 'Backspace') {
      const target = event.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      if (canvasStore.selectedNodeId) {
        canvasStore.deleteNode(canvasStore.selectedNodeId);
      } else if (canvasStore.selectedEdgeId) {
        canvasStore.deleteEdge(canvasStore.selectedEdgeId);
      }
    }
  };

  if (getCurrentInstance()) {
    onMounted(() => {
      window.addEventListener('keydown', handleKeyDown);
    });

    onUnmounted(() => {
      window.removeEventListener('keydown', handleKeyDown);
    });
  } else {
    window.addEventListener('keydown', handleKeyDown);
  }
}
