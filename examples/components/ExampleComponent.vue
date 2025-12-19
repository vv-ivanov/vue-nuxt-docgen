<script setup lang="ts">
/**
 * @displayName ExampleButton
 * @description This is an example button component used to demonstrate the documentation generator.
 */
interface Props {
  /**
   * The text to display inside the button
   * @default 'Click me'
   */
  label?: string

  /**
   * The size of the button
   * @values 'small', 'medium', 'large'
   */
  size?: 'small' | 'medium' | 'large'
}

withDefaults(defineProps<Props>(), {
  label: 'Click me',
  size: 'medium'
})

/**
 * Emitted when the button is clicked
 */
const emit = defineEmits<{
  (e: 'click', event: MouseEvent): void
}>()
</script>

<template>
  <button @click="emit('click', $event)">
    <!-- @slot Optional icon slot -->
    <slot name="icon"></slot>
    {{ label }}
  </button>
</template>
