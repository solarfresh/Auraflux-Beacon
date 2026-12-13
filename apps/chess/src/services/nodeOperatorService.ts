import { apiService } from '@/api/apiService'
import { InvalidNodeSelectionError, NodeOperatorNotSupportedError } from '@/errors/nodeOperator'
import type { ConceptualNode } from '@/interfaces/canvases'
import { ActionType } from '@/interfaces/nodeOperator'
import type { ID } from '@auraflux/design-system/interfaces/core'
import { ActionDefinition } from '@auraflux/design-system/interfaces/navs'
import { useCanvasStore } from '@/stores/canvas'
import { useToastStore } from '@auraflux/shared-core/stores/toast'

export function computeAvailableNodeActions(
  node: ConceptualNode,
  canvasId: ID
): ActionDefinition[] {
  if (!node || typeof node !== 'object') {
    throw new InvalidNodeSelectionError('Invalid node selection: node must be a valid object')
  }

  if (!node.type) {
    throw new InvalidNodeSelectionError('Invalid node selection: missing type')
  }

  const isActive = node.status === 'ACTIVE';

  const triggerAction = async (actionType: ActionType) => {
    const canvasStore = useCanvasStore()
    if (canvasStore.isNodeExecuting(node.id)) return
    canvasStore.markNodeExecuting(node.id)
    try {
      const response = await apiService.canvases.triggerNodeOperator(canvasId, node.id, {
        nodeId: node.id,
        actionType
      })
      if (response.data?.sessionId) {
        canvasStore.trackActionSession(response.data.sessionId, node.id)
      } else {
        canvasStore.clearNodeExecuting(node.id)
      }
      return response.data
    } catch (error) {
      canvasStore.clearNodeExecuting(node.id)
      useToastStore().danger('Execution failed. Please try again.')
      console.error('Failed to trigger operator:', error)
      throw error
    }
  }

  let actions: ActionDefinition[] = [];

  switch (node.type) {
    case 'FOCUS':
    case 'CONCEPT':
      actions = [
        { id: 'ConceptExplore', label: 'Explore', iconName: 'MagnifyingGlass', onClick: () => triggerAction('ConceptExplore') },
        { id: 'ConceptProbe', label: 'Probe', iconName: 'MagnifyingGlass', onClick: () => triggerAction('ConceptProbe') },
      ]
      break
    case 'INSIGHT':
    case 'EVENT':
      actions = [
        // { id: 'LogicCritiqueAgent', label: 'Logic Critique', iconName: 'LightBulb', onClick: () => triggerAction('LogicCritiqueAgent') },
        // { id: 'BoundaryAgent', label: 'Boundary Check', iconName: 'ShieldExclamation', onClick: () => triggerAction('BoundaryAgent') },
        // { id: 'HypothesisAnalysisAgent', label: 'Hypothesis Analysis', iconName: 'DocumentText', onClick: () => triggerAction('HypothesisAnalysisAgent') },
        // { id: 'DecompositionAgent', label: 'Decomposition', iconName: 'Sparkles', onClick: () => triggerAction('DecompositionAgent') }
      ]
      break
    case 'QUERY':
      actions = [
        { id: 'QueryExplore', label: 'Explore Forward', iconName: 'Cube', onClick: () => triggerAction('QueryExplore') },
        { id: 'QueryProbe', label: 'Probe', iconName: 'MagnifyingGlass', onClick: () => triggerAction('QueryProbe') },
      ]
      break
    case 'ENTITY':
      actions = [
        // { id: 'BoundaryAgent', label: 'Boundary Check', iconName: 'ShieldExclamation', onClick: () => triggerAction('BoundaryAgent') },
        // { id: 'HypothesisAnalysisAgent', label: 'Hypothesis Analysis', iconName: 'DocumentText', onClick: () => triggerAction('HypothesisAnalysisAgent') },
        // { id: 'DecompositionAgent', label: 'Decomposition', iconName: 'Sparkles', onClick: () => triggerAction('DecompositionAgent') }
      ]
      break
    case 'RESOURCE':
    case 'OUTCOME':
      actions = []
      break
    default:
      throw new NodeOperatorNotSupportedError(`Node operator not supported for type: ${node.type}`)
  }

  return actions.map(action => ({
    ...action,
    disabled: !isActive || useCanvasStore().isNodeExecuting(node.id)
  }));
}
