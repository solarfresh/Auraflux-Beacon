<template>
  <textarea
    ref="textareaRef"
    :id="id"
    :value="modelValue"
    :rows="rows"
    :placeholder="placeholder"
    :disabled="disabled"
    :class="[
      // Base Form Control Styles
      'block w-full transition duration-150 ease-in-out outline-none border',

      // Shape & Size
      roundedStyles,
      sizeStyles.control,

      // Surface Mapping (Dynamic Intent/Surface resolution)
      surfaceStyle.bg,
      surfaceStyle.text,
      surfaceStyle.border,
      surfaceStyle.hover,

      // Dynamic Interactive Focus Ring
      surfaceStyle.focus,

      // Textarea Resize Control (auto-grow owns the height instead)
      autoGrow ? 'overflow-hidden resize-none' : resizeClasses,

      // Disabled State Override
      disabled ? 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed pointer-events-none' : ''
    ]"
    @input="handleInput"
  ></textarea>
</template>

<script setup lang="ts">
/**
 * Textarea Atom
 * Multi-line text input component integrated with Attention/Intent/Surface architecture.
 * Aligned with VInput.vue for design system consistency.
 */
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import type {
  RoundedToken,
  ComponentSizeToken,
  AttentionToken,
  IntentToken,
  SurfaceToken
} from '@auraflux/design-system/interfaces/theme';
import {
  SHARED_ROUNDED_CLASSES,
  SHARED_COMPONENT_SIZE_CLASSES
} from '@auraflux/design-system/constants/theme';
import { resolveSurfaceStyle } from '@auraflux/design-system/utils/theme';

export interface VTextareaProps {
  /** HTML textarea id for label association */
  id?: string;
  modelValue?: string;
  placeholder?: string;
  /** Number of visible text lines */
  rows?: number | string;
  /** Visual priority hierarchy token */
  attention?: AttentionToken;
  /** Explicit semantic intent token (e.g. 'danger' for error state) */
  intent?: IntentToken;
  /** Explicit surface container model token */
  surface?: SurfaceToken;
  size?: ComponentSizeToken;
  rounded?: RoundedToken;
  disabled?: boolean;
  /** Controls textarea resizability */
  resize?: 'none' | 'vertical' | 'horizontal' | 'both';
  /**
   * Grow height with content instead of scrolling internally, so a
   * surrounding panel is the only scroll layer. Manual resize is
   * disabled while auto-growing; `rows` remains the initial height.
   */
  autoGrow?: boolean;
}

const props = withDefaults(defineProps<VTextareaProps>(), {
  id: undefined,
  modelValue: '',
  rows: 3,
  attention: 'secondary',
  size: 'md',
  rounded: 'md',
  disabled: false,
  resize: 'vertical',
  autoGrow: false,
});

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
}>();

const textareaRef = ref<HTMLTextAreaElement | null>(null);

const adjustHeight = () => {
  const el = textareaRef.value;
  if (!props.autoGrow || !el) return;
  // Reset first so shrinking content shrinks the textarea too.
  el.style.height = 'auto';
  el.style.height = `${el.scrollHeight}px`;
};

const handleInput = (event: Event) => {
  emit('update:modelValue', (event.target as HTMLTextAreaElement).value);
  adjustHeight();
};

onMounted(adjustHeight);
watch(() => props.modelValue, () => nextTick(adjustHeight));

const roundedStyles = computed(() => {
  return SHARED_ROUNDED_CLASSES[props.rounded] || SHARED_ROUNDED_CLASSES.md;
});

const sizeStyles = computed(() => {
  return SHARED_COMPONENT_SIZE_CLASSES[props.size] || SHARED_COMPONENT_SIZE_CLASSES.md;
});

const surfaceStyle = computed(() => {
  return resolveSurfaceStyle(props.attention, props.intent, props.surface);
});

const resizeClasses = computed(() => {
  const map: Record<string, string> = {
    none: 'resize-none',
    vertical: 'resize-y',
    horizontal: 'resize-x',
    both: 'resize',
  };
  return map[props.resize] || 'resize-y';
});
</script>