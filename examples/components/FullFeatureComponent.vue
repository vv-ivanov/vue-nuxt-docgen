<script setup lang="ts">
/**
 * @displayName FullFeatureComponent
 * @description
 * This component demonstrates all capabilities of the documentation generator.
 * It includes typed props, events, slots, and public methods.
 * Used for testing the documentation parser.
 * 
 * @example
 * <FullFeatureComponent
 *   title="Title"
 *   :active="true"
 *   @update="handleUpdate"
 * >
 *   <template #icon>ICON</template>
 * </FullFeatureComponent>
 */

/**
 * Interface for component props.
 * Used in defineProps.
 */
interface IFullFeatureProps {
  /**
   * Main title of the component.
   * Required field.
   */
  title: string;

  /**
   * Additional description.
   * Can be empty.
   */
  description?: string;

  /**
   * Active flag.
   * Affects visual display.
   * @default false
   */
  isActive?: boolean;

  /**
   * Number of items.
   * Must be greater than zero.
   * @default 10
   */
  count?: number;

  /**
   * Display type.
   * 'list' or 'grid'.
   * @default 'list'
   */
  mode?: 'list' | 'grid';
}

/**
 * Interface for component events.
 * Used in defineEmits.
 */
interface IFullFeatureEmits {
  /**
   * Event when an item is clicked.
   * Returns item ID.
   */
  (e: 'click', id: number): void;

  /**
   * Event when value changes.
   * Returns new value.
   */
  (e: 'update:modelValue', value: string): void;
  
  /**
   * Close event.
   */
  (e: 'close'): void;
}

const props = withDefaults(defineProps<IFullFeatureProps>(), {
  isActive: false,
  count: 10,
  mode: 'list'
});

const emit = defineEmits<IFullFeatureEmits>();

/**
 * Internal click handler method.
 * Should not be in public API unless exported,
 * but appears in Logic section.
 * 
 * @param {number} id Identifier
 */
const handleClick = (id: number) => {
  console.log('Clicked', id);
  emit('click', id);
};
</script>

<template>
  <div class="full-feature" :class="{ active: isActive }">
    <div class="header">
      <!-- @slot Icon slot before title -->
      <slot name="icon"></slot>
      <h1>{{ title }}</h1>
    </div>
    
    <p v-if="description">{{ description }}</p>
    
    <div class="content" :class="mode">
      <div 
        v-for="i in count" 
        :key="i"
        class="item"
        @click="handleClick(i)"
      >
        Item {{ i }}
      </div>
    </div>

    <!-- @slot Footer content slot -->
    <slot name="footer"></slot>
  </div>
</template>
